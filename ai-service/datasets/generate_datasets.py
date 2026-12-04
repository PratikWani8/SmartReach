"""
Repeatable demonstration dataset generator for SmartReach AI training.
Generates:
  - agri_market_demand.csv: Regional agricultural market demand observations.
  - produce_spoilage.csv: Post-harvest perishable produce spoilage observations.
Note: These are clearly labeled demonstration datasets modeled on seasonal
agricultural supply-chain dynamics for training and evaluation when live
historical warehouse feeds are unavailable.
"""
from pathlib import Path
import numpy as np
import pandas as pd

DATASET_DIR = Path(__file__).resolve().parent


def generate_demand_dataset(seed: int = 42, n_rows: int = 1800) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    categories = ["Vegetables", "Fruits", "Herbs", "Grains", "Pulses", "Dairy"]
    cities = ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad", "Kolhapur"]
    city_base = {
        "Mumbai": 1350,
        "Pune": 980,
        "Nagpur": 820,
        "Nashik": 580,
        "Aurangabad": 640,
        "Kolhapur": 520,
    }
    cat_mult = {
        "Vegetables": 1.15,
        "Fruits": 0.95,
        "Herbs": 0.65,
        "Grains": 1.25,
        "Pulses": 0.85,
        "Dairy": 1.05,
    }
    seasons = ["Winter", "Summer", "Monsoon", "Autumn"]

    rows = []
    for _ in range(n_rows):
        cat = rng.choice(categories)
        city = rng.choice(cities)
        month = int(rng.integers(1, 13))
        day_of_week = int(rng.integers(0, 7))
        season = (
            "Winter"
            if month in (12, 1, 2)
            else "Summer"
            if month in (3, 4, 5)
            else "Monsoon"
            if month in (6, 7, 8, 9)
            else "Autumn"
        )
        avg_price = float(np.round(rng.uniform(18, 85), 2))
        temp_c = float(np.round(rng.normal(27 if season != "Summer" else 35, 4), 1))
        rainfall_mm = float(np.round(rng.exponential(18 if season == "Monsoon" else 2), 1))
        lag_demand = float(
            np.round(city_base[city] * cat_mult[cat] * rng.uniform(0.75, 1.25), 1)
        )

        weekend_boost = 1.14 if day_of_week in (4, 5, 6) else 1.0
        seasonal_boost = 1.12 if season in ("Winter", "Autumn") else 0.94
        price_effect = max(0.75, 1.18 - (avg_price / 180.0))
        weather_penalty = 0.92 if rainfall_mm > 25 else 1.0

        demand_kg = (
            lag_demand * weekend_boost * seasonal_boost * price_effect * weather_penalty
            + rng.normal(0, 45)
        )
        demand_kg = float(np.round(max(120.0, demand_kg), 1))

        rows.append(
            {
                "category": cat,
                "city": city,
                "season": season,
                "month": month,
                "day_of_week": day_of_week,
                "avg_price_per_kg": avg_price,
                "temp_c": temp_c,
                "rainfall_mm": rainfall_mm,
                "lag_demand_kg": lag_demand,
                "demand_kg": demand_kg,
            }
        )

    df = pd.DataFrame(rows)
    df.to_csv(DATASET_DIR / "agri_market_demand.csv", index=False)
    return df


def generate_spoilage_dataset(seed: int = 42, n_rows: int = 1600) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    categories = ["Vegetables", "Fruits", "Herbs", "Dairy", "Grains", "Pulses"]
    storage_modes = ["Ambient", "Cool Dry", "Refrigerated", "Cold Chain"]
    storage_factor = {
        "Ambient": 1.38,
        "Cool Dry": 1.0,
        "Refrigerated": 0.62,
        "Cold Chain": 0.45,
    }
    base_shelf = {
        "Vegetables": 7.0,
        "Fruits": 9.0,
        "Herbs": 4.0,
        "Dairy": 5.0,
        "Grains": 60.0,
        "Pulses": 90.0,
    }

    rows = []
    for _ in range(n_rows):
        cat = rng.choice(categories)
        storage = rng.choice(storage_modes)
        shelf_life = float(np.round(base_shelf[cat] * rng.uniform(0.8, 1.3), 1))
        days_elapsed = float(np.round(rng.uniform(0.1, shelf_life * 1.15), 2))
        transit_hours = float(np.round(rng.uniform(1.0, 36.0), 1))
        ambient_temp = float(np.round(rng.uniform(16.0, 40.0), 1))
        humidity = float(np.round(rng.uniform(35.0, 92.0), 1))

        age_ratio = days_elapsed / max(1.0, shelf_life)
        temp_stress = max(0.0, (ambient_temp - 22.0) / 25.0)
        humidity_stress = max(0.0, (humidity - 70.0) / 40.0)
        transit_stress = transit_hours / 48.0

        raw_risk = (
            (age_ratio * 58.0 + temp_stress * 16.0 + humidity_stress * 10.0 + transit_stress * 14.0)
            * storage_factor[storage]
            + rng.normal(0, 3.0)
        )
        risk_pct = float(np.round(np.clip(raw_risk, 2.0, 99.0), 2))

        rows.append(
            {
                "category": cat,
                "storage_condition": storage,
                "estimated_shelf_life_days": shelf_life,
                "days_since_harvest": days_elapsed,
                "transit_duration_hours": transit_hours,
                "ambient_temp_c": ambient_temp,
                "humidity_percent": humidity,
                "spoilage_risk_percent": risk_pct,
            }
        )

    df = pd.DataFrame(rows)
    df.to_csv(DATASET_DIR / "produce_spoilage.csv", index=False)
    return df


if __name__ == "__main__":
    d1 = generate_demand_dataset()
    d2 = generate_spoilage_dataset()
    print(f"Generated agri_market_demand.csv ({len(d1)} rows) and produce_spoilage.csv ({len(d2)} rows)")
