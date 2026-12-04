from app.schemas.optimization_schema import MarketMatchRequest


def rank_markets(req: MarketMatchRequest) -> dict:
    recommendations = []

    for m in req.markets:
        sellable_qty = min(req.available_quantity_kg, m.predicted_demand_kg)
        gross_revenue = round(sellable_qty * m.estimated_price_per_kg, 2)

        # Estimated transport expense: base dispatch + per-km freight scaled by weight factor
        weight_factor = max(1.0, req.available_quantity_kg / 500.0)
        transport_cost = round(35.0 + m.distance_km * 1.45 * min(2.2, weight_factor), 2)
        net_revenue = round(gross_revenue - transport_cost, 2)

        demand_coverage_ratio = min(1.0, m.predicted_demand_kg / max(1.0, req.available_quantity_kg))
        delivery_days = m.estimated_delivery_hours / 24.0
        freshness_feasible = delivery_days < req.remaining_shelf_life_days * 0.75

        freshness_score = 1.0 if freshness_feasible else 0.35
        # Composite suitability score combining net revenue, demand absorption, and freshness feasibility
        suitability_score = round(
            (net_revenue / max(1.0, req.available_quantity_kg)) * 1.4
            + demand_coverage_ratio * 25.0
            + freshness_score * 20.0,
            2,
        )

        reasoning = (
            f"Absorbs {sellable_qty:,.0f} kg at ~{m.estimated_price_per_kg}/kg "
            f"(Est. transport {transport_cost:,.0f}; delivery {m.estimated_delivery_hours} hrs). "
            + (
                "Feasible within remaining shelf-life window."
                if freshness_feasible
                else "Warning: tight freshness deadline for transit duration."
            )
        )

        recommendations.append(
            {
                "market_name": m.market_name,
                "city": m.city,
                "distance_km": m.distance_km,
                "predicted_demand_kg": m.predicted_demand_kg,
                "sellable_quantity_kg": sellable_qty,
                "estimated_price_per_kg": m.estimated_price_per_kg,
                "estimated_gross_revenue": gross_revenue,
                "estimated_transport_cost": transport_cost,
                "estimated_net_revenue": net_revenue,
                "estimated_delivery_hours": m.estimated_delivery_hours,
                "delivery_feasible": freshness_feasible,
                "suitability_score": suitability_score,
                "reasoning": reasoning,
            }
        )

    recommendations.sort(key=lambda r: (r["delivery_feasible"], r["estimated_net_revenue"]), reverse=True)

    return {
        "product_name": req.product_name,
        "available_quantity_kg": req.available_quantity_kg,
        "remaining_shelf_life_days": req.remaining_shelf_life_days,
        "best_market": recommendations[0]["market_name"] if recommendations else None,
        "recommendations": recommendations,
        "note": "Rankings optimize estimated net revenue and perishability feasibility, not distance alone.",
    }
