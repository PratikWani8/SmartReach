import json
from pathlib import Path
from typing import Dict, Any, Tuple
import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBRegressor

from app.utils.evaluation import evaluate_regression
from datasets.generate_datasets import generate_demand_dataset

BASE_DIR = Path(__file__).resolve().parents[2]
MODEL_PATH = BASE_DIR / "trained_models" / "demand_model.joblib"
META_PATH = BASE_DIR / "trained_models" / "demand_metadata.json"
DATA_PATH = BASE_DIR / "datasets" / "agri_market_demand.csv"
MODEL_VERSION = "smartreach-demand-xgb-v1.0"

CATEGORICAL_COLS = ["category", "city", "season"]
NUMERIC_COLS = ["month", "day_of_week", "avg_price_per_kg", "temp_c", "rainfall_mm", "lag_demand_kg"]


def train_and_save_demand_model() -> Tuple[Pipeline, Dict[str, Any]]:
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    if DATA_PATH.exists():
        df = pd.read_csv(DATA_PATH)
    else:
        df = generate_demand_dataset()

    X = df[CATEGORICAL_COLS + NUMERIC_COLS]
    y = df["demand_kg"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_COLS),
            ("num", StandardScaler(), NUMERIC_COLS),
        ]
    )

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            (
                "regressor",
                XGBRegressor(
                    n_estimators=120,
                    max_depth=5,
                    learning_rate=0.08,
                    subsample=0.9,
                    random_state=42,
                ),
            ),
        ]
    )

    pipeline.fit(X_train, y_train)
    preds = pipeline.predict(X_test)
    metrics = evaluate_regression(y_test, preds)

    meta = {
        "model_version": MODEL_VERSION,
        "dataset": "datasets/agri_market_demand.csv (demonstration seasonal supply dataset)",
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "metrics": metrics,
    }

    joblib.dump(pipeline, MODEL_PATH)
    META_PATH.write_text(json.dumps(meta, indent=2))
    return pipeline, meta


def load_demand_model() -> Tuple[Pipeline, Dict[str, Any]]:
    if MODEL_PATH.exists() and META_PATH.exists():
        pipeline = joblib.load(MODEL_PATH)
        meta = json.loads(META_PATH.read_text())
        return pipeline, meta
    return train_and_save_demand_model()
