import pandas as pd
from app.models.spoilage_model import load_spoilage_model
from app.schemas.spoilage_schema import SpoilagePredictRequest, SpoilagePredictResponse


def predict_spoilage(req: SpoilagePredictRequest) -> SpoilagePredictResponse:
    model, meta = load_spoilage_model()

    df = pd.DataFrame(
        [
            {
                "category": req.category,
                "storage_condition": req.storage_condition,
                "estimated_shelf_life_days": req.estimated_shelf_life_days,
                "days_since_harvest": req.days_since_harvest,
                "transit_duration_hours": req.transit_duration_hours,
                "ambient_temp_c": req.ambient_temp_c,
                "humidity_percent": req.humidity_percent,
            }
        ]
    )

    raw_pred = float(model.predict(df)[0])
    risk_pct = round(min(99.0, max(2.0, raw_pred)), 1)

    storage_bonus = {
        "Cold Chain": 1.25,
        "Refrigerated": 1.15,
        "Cool Dry": 1.0,
        "Ambient": 0.8,
    }.get(req.storage_condition, 1.0)

    effective_shelf = req.estimated_shelf_life_days * storage_bonus
    transit_days = req.transit_duration_hours / 24.0
    remaining_days = round(max(0.0, effective_shelf - req.days_since_harvest - transit_days * 0.6), 1)

    if risk_pct >= 80 or remaining_days <= 0.8:
        freshness_category = "Critical"
        action = "Immediate priority dispatch or local discount sale required to prevent total loss."
    elif risk_pct >= 55 or remaining_days <= 2.0:
        freshness_category = "High Risk"
        action = "Prioritize urgent dispatch in refrigerated transport and avoid route detours."
    elif risk_pct >= 30:
        freshness_category = "Moderate"
        action = "Prioritize dispatch within 24-48 hours and avoid unnecessary transportation delays."
    else:
        freshness_category = "Fresh"
        action = "Condition is stable; eligible for standard or shared multi-stop transport."

    risk_factors = [
        f"{round(req.days_since_harvest, 1)} days elapsed out of {req.estimated_shelf_life_days} days baseline shelf life",
        f"User-reported storage mode: {req.storage_condition}",
    ]
    if req.transit_duration_hours >= 10:
        risk_factors.append(f"Extended transit exposure ({req.transit_duration_hours} hrs)")
    if req.ambient_temp_c >= 30 and req.storage_condition in ("Ambient", "Cool Dry"):
        risk_factors.append(f"Elevated ambient temperature ({req.ambient_temp_c}°C)")

    return SpoilagePredictResponse(
        product_name=req.product_name,
        spoilage_risk_percent=risk_pct,
        remaining_shelf_life_days=remaining_days,
        freshness_category=freshness_category,
        risk_factors=risk_factors,
        recommended_action=action,
        is_estimate_only=True,
        disclaimer=(
            "Software-based risk estimate derived from harvest age, crop shelf-life profile, "
            "storage condition, and weather data. Not a physical sensor measurement."
        ),
        model_version=meta["model_version"],
        evaluation_metrics=meta["metrics"],
    )
