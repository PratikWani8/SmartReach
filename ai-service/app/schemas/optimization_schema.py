from typing import List, Optional
from pydantic import BaseModel, Field


class CandidateMarket(BaseModel):
    market_name: str
    city: str
    distance_km: float = Field(..., gt=0)
    estimated_price_per_kg: float = Field(..., gt=0)
    predicted_demand_kg: float = Field(..., gt=0)
    estimated_delivery_hours: float = Field(..., gt=0)


class MarketMatchRequest(BaseModel):
    product_name: str
    available_quantity_kg: float = Field(..., gt=0)
    remaining_shelf_life_days: float = Field(..., gt=0)
    markets: List[CandidateMarket] = Field(..., min_length=1)


class DepotLocation(BaseModel):
    lat: float
    lng: float
    label: str = "Depot"


class RouteStopInput(BaseModel):
    id: str
    label: str
    stop_type: str = "delivery"
    lat: float
    lng: float
    demand_kg: float = Field(0, ge=0)
    priority: str = "normal"
    max_time_min: int = Field(1440, gt=0)


class RouteOptimizeRequest(BaseModel):
    depot: DepotLocation
    vehicle_capacity_kg: float = Field(..., gt=0)
    cost_per_km: float = Field(1.45, gt=0)
    stops: List[RouteStopInput] = Field(..., min_length=1)


class OrderedStopOutput(BaseModel):
    label: str
    stop_type: str
    lat: float
    lng: float
    demand_kg: float
    priority: str
    estimated_arrival_min: int


class RouteOptimizeResponse(BaseModel):
    ordered_stops: List[OrderedStopOutput]
    total_distance_km: float
    estimated_duration_min: int
    capacity_utilization_percent: float
    estimated_cost: float
    distance_source: str
    solver_version: str
