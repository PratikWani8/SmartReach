import pandas as pd
from app.models.demand_model import load_demand_model
from app.schemas.demand_schema import (
    DemandForecastRequest,
    DemandForecastResponse,
    MarketDemandItem,
    FactorImpact,
)

DEFAULT_CITY_BASELINES = {
    "Mumbai": ("Mumbai Vashi APMC", 1350.0, 35.0),
    "Pune": ("Pune Market Yard", 980.0, 31.0),
    "Nagpur": ("Nagpur Kalamna Hub", 820.0, 29.0),
    "Nashik": ("Nashik Regional Mandi", 580.0, 25.0),
    "Aurangabad": ("Aurangabad Krishi Hub", 640.0, 27.0),
    "Kolhapur": ("Kolhapur Agri Mandi", 520.0, 26.0),
}


def predict_market_demand(req: DemandForecastRequest) -> DemandForecastResponse:
    model, meta = load_demand_model()

    hist_by_city = {}
    if req.historical_records:
        for r in req.historical_records:
            hist_by_city[r.city.lower()] = r

    is_baseline_estimate = len(hist_by_city) == 0
    rows = []
    market_meta = []

    for city in req.markets:
        hist = hist_by_city.get(city.lower())
        default_name, default_vol, default_price = DEFAULT_CITY_BASELINES.get(
            city, (f"{city} Central Market", 600.0, 28.0)
        )
        lag_demand = hist.historical_volume_kg if hist else default_vol
        avg_price = hist.average_price_per_kg if hist else default_price
        market_name = hist.market_name if hist else default_name

        rows.append(
            {
                "category": req.category,
                "city": city,
                "season": req.season,
                "month": req.month,
                "day_of_week": req.day_of_week,
                "avg_price_per_kg": avg_price,
                "temp_c": 27.5 if req.season != "Summer" else 34.0,
                "rainfall_mm": 12.0 if req.season == "Monsoon" else 1.5,
                "lag_demand_kg": lag_demand,
            }
        )
        market_meta.append((market_name, city, lag_demand, avg_price))

    df = pd.DataFrame(rows)
    preds = model.predict(df)

    horizon_scale = max(0.5, req.forecast_period_days / 7.0)
    r2 = float(meta["metrics"].get("r2", 0.82))
    confidence = round(min(0.95, max(0.65, r2)), 2)

    forecasts = []
    for idx, (market_name, city, lag_demand, avg_price) in enumerate(market_meta):
        predicted_kg = round(max(100.0, float(preds[idx]) * horizon_scale), 1)
        baseline_scaled = lag_demand * horizon_scale
        ratio = predicted_kg / max(1.0, baseline_scaled)
        trend = "rising" if ratio >= 1.04 else ("declining" if ratio <= 0.94 else "stable")

        forecasts.append(
            MarketDemandItem(
                market_name=market_name,
                city=city,
                predicted_demand_kg=predicted_kg,
                current_supply_kg=round(baseline_scaled * 0.72, 1),
                trend=trend,
                confidence_score=confidence,
                estimated_price_per_kg=round(avg_price, 2),
            )
        )

    forecasts.sort(key=lambda m: m.predicted_demand_kg, reverse=True)
    top = forecasts[0]

    qualifier = (
        "Baseline regional demonstration estimate (limited historical records for this crop)."
        if is_baseline_estimate
        else "Trained XGBoost forecast incorporating stored regional market history."
    )
    recommendation = (
        f"{top.market_name} ({top.city}) has the highest predicted demand at "
        f"{top.predicted_demand_kg:,.0f} kg over {req.forecast_period_days} days. {qualifier}"
    )

    factors = [
        FactorImpact(factor="Historical Hub Volume", impact="Primary demand baseline driver"),
        FactorImpact(factor=f"Season ({req.season}, Month {req.month})", impact="Seasonal consumption adjustment"),
        FactorImpact(factor="Market Price Elasticity", impact="Adjusts volume sensitivity across hubs"),
    ]

    return DemandForecastResponse(
        product_name=req.product_name,
        category=req.category,
        forecast_period_days=req.forecast_period_days,
        market_forecasts=forecasts,
        top_market=top.city,
        recommendation=recommendation,
        important_factors=factors,
        model_version=meta["model_version"],
        is_baseline_estimate=is_baseline_estimate,
        evaluation_metrics=meta["metrics"],
    )
