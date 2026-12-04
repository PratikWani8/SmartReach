# Tests for the AI service endpoints and model training.
from fastapi.testclient import TestClient
from app.main import app
from app.models.demand_model import train_and_save_demand_model
from app.models.spoilage_model import train_and_save_spoilage_model

client = TestClient(app)

def test_health_and_model_training():
    _, d_meta = train_and_save_demand_model()
    _, s_meta = train_and_save_spoilage_model()
    assert d_meta["metrics"]["r2"] > 0.65
    assert s_meta["metrics"]["r2"] > 0.75

    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_demand_forecast_endpoint():
    res = client.post(
        "/api/demand/forecast",
        json={
            "product_name": "Tomatoes",
            "category": "Vegetables",
            "forecast_period_days": 7,
            "markets": ["Mumbai", "Pune", "Nashik"],
            "month": 11,
            "season": "Winter",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["market_forecasts"]) == 3
    assert body["top_market"] in ["Mumbai", "Pune", "Nashik"]
    assert body["model_version"].startswith("smartreach-demand")


def test_spoilage_prediction_validation_and_inference():
    bad = client.post(
        "/api/spoilage/predict",
        json={"product_name": "Tomatoes", "days_since_harvest": -1, "estimated_shelf_life_days": 7},
    )
    assert bad.status_code == 422

    res = client.post(
        "/api/spoilage/predict",
        json={
            "product_name": "Tomatoes",
            "category": "Vegetables",
            "days_since_harvest": 5.5,
            "estimated_shelf_life_days": 7,
            "storage_condition": "Ambient",
            "transit_duration_hours": 14,
            "ambient_temp_c": 33,
            "humidity_percent": 75,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["is_estimate_only"] is True
    assert body["freshness_category"] in ["Fresh", "Moderate", "High Risk", "Critical"]
    assert 0 <= body["spoilage_risk_percent"] <= 100


def test_market_matching_and_ortools_route_optimization():
    match_res = client.post(
        "/api/market/recommend",
        json={
            "product_name": "Tomatoes",
            "available_quantity_kg": 500,
            "remaining_shelf_life_days": 4,
            "markets": [
                {
                    "market_name": "Mumbai Vashi APMC",
                    "city": "Mumbai",
                    "distance_km": 168,
                    "estimated_price_per_kg": 35,
                    "predicted_demand_kg": 1400,
                    "estimated_delivery_hours": 4.0,
                },
                {
                    "market_name": "Nashik Mandi",
                    "city": "Nashik",
                    "distance_km": 15,
                    "estimated_price_per_kg": 22,
                    "predicted_demand_kg": 450,
                    "estimated_delivery_hours": 0.5,
                },
            ],
        },
    )
    assert match_res.status_code == 200
    assert match_res.json()["best_market"] == "Mumbai Vashi APMC"

    route_res = client.post(
        "/api/optimization/route",
        json={
            "depot": {"lat": 19.9975, "lng": 73.7898, "label": "Nashik Depot"},
            "vehicle_capacity_kg": 2000,
            "cost_per_km": 1.5,
            "stops": [
                {
                    "id": "s1",
                    "label": "Pickup Nashik Farm",
                    "stop_type": "pickup",
                    "lat": 19.95,
                    "lng": 73.82,
                    "demand_kg": 600,
                    "priority": "urgent",
                    "max_time_min": 600,
                },
                {
                    "id": "s2",
                    "label": "Deliver Pune Hub",
                    "stop_type": "delivery",
                    "lat": 18.5204,
                    "lng": 73.8567,
                    "demand_kg": 0,
                    "priority": "normal",
                    "max_time_min": 900,
                },
            ],
        },
    )
    assert route_res.status_code == 200
    route_data = route_res.json()
    assert len(route_data["ordered_stops"]) == 3
    assert route_data["total_distance_km"] > 0
    assert route_data["capacity_utilization_percent"] == 30.0