import math
from typing import List
from ortools.constraint_solver import routing_enums_pb2, pywrapcp
from app.schemas.optimization_schema import (
    RouteOptimizeRequest,
    RouteOptimizeResponse,
    OrderedStopOutput,
)

SOLVER_VERSION = "ortools-cvrptw-v1.0"


def haversine_road_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    straight = 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(straight * 1.25, 2)


def optimize_vehicle_route(req: RouteOptimizeRequest) -> RouteOptimizeResponse:
    nodes = [
        {
            "label": req.depot.label,
            "stop_type": "depot",
            "lat": req.depot.lat,
            "lng": req.depot.lng,
            "demand_kg": 0.0,
            "priority": "normal",
            "max_time_min": 2880,
        }
    ]
    for s in req.stops:
        nodes.append(
            {
                "label": s.label,
                "stop_type": s.stop_type,
                "lat": s.lat,
                "lng": s.lng,
                "demand_kg": s.demand_kg,
                "priority": s.priority,
                "max_time_min": s.max_time_min,
            }
        )

    n = len(nodes)
    # Integer distance matrix in tenths of km (100m units) for OR-Tools
    dist_matrix: List[List[int]] = []
    time_matrix: List[List[int]] = []
    for i in range(n):
        d_row = []
        t_row = []
        for j in range(n):
            if i == j:
                d_row.append(0)
                t_row.append(0)
            else:
                km = haversine_road_km(
                    nodes[i]["lat"], nodes[i]["lng"], nodes[j]["lat"], nodes[j]["lng"]
                )
                # Prioritize urgent perishable stops by giving them slight routing preference
                priority_weight = 0.85 if nodes[j]["priority"] == "urgent" else 1.0
                d_row.append(max(1, int(round(km * 10 * priority_weight))))
                # ~45 km/h average regional speed + 15 min handling per stop
                t_row.append(max(5, int(round((km / 45.0) * 60)) + 15))
        dist_matrix.append(d_row)
        time_matrix.append(t_row)

    manager = pywrapcp.RoutingIndexManager(n, 1, 0)
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return dist_matrix[from_node][to_node]

    transit_cb_idx = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_cb_idx)

    # Time dimension
    def time_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return time_matrix[from_node][to_node]

    time_cb_idx = routing.RegisterTransitCallback(time_callback)
    routing.AddDimension(time_cb_idx, 60, 4320, True, "Time")
    time_dimension = routing.GetDimensionOrDie("Time")
    for idx, node in enumerate(nodes):
        if idx == 0:
            continue
        index = manager.NodeToIndex(idx)
        time_dimension.CumulVar(index).SetRange(0, max(120, int(node["max_time_min"])))

    search_params = pywrapcp.DefaultRoutingSearchParameters()
    search_params.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_params.time_limit.seconds = 3

    solution = routing.SolveWithParameters(search_params)

    ordered_indices = []
    if solution:
        index = routing.Start(0)
        while not routing.IsEnd(index):
            ordered_indices.append(manager.IndexToNode(index))
            index = solution.Value(routing.NextVar(index))
    else:
        # Deterministic urgency-first fallback if tight time window is infeasible
        ordered_indices = [0] + sorted(
            range(1, n),
            key=lambda idx: (0 if nodes[idx]["priority"] == "urgent" else 1, nodes[idx]["max_time_min"]),
        )

    ordered_stops: List[OrderedStopOutput] = []
    total_km = 0.0
    total_min = 0
    total_pickup_kg = 0.0

    for pos, node_idx in enumerate(ordered_indices):
        node = nodes[node_idx]
        if pos > 0:
            prev = nodes[ordered_indices[pos - 1]]
            seg_km = haversine_road_km(prev["lat"], prev["lng"], node["lat"], node["lng"])
            total_km += seg_km
            total_min += max(10, int(round((seg_km / 45.0) * 60)) + 15)
        if node["stop_type"] == "pickup":
            total_pickup_kg += node["demand_kg"]

        ordered_stops.append(
            OrderedStopOutput(
                label=node["label"],
                stop_type=node["stop_type"],
                lat=node["lat"],
                lng=node["lng"],
                demand_kg=node["demand_kg"],
                priority=node["priority"],
                estimated_arrival_min=total_min,
            )
        )

    total_km = round(total_km, 1)
    utilization = round(min(100.0, (total_pickup_kg / max(1.0, req.vehicle_capacity_kg)) * 100.0), 1)
    est_cost = round(25.0 + total_km * req.cost_per_km, 2)

    return RouteOptimizeResponse(
        ordered_stops=ordered_stops,
        total_distance_km=total_km,
        estimated_duration_min=total_min,
        capacity_utilization_percent=utilization,
        estimated_cost=est_cost,
        distance_source="Haversine Road-Factor Estimate (1.25x)",
        solver_version=SOLVER_VERSION,
    )
