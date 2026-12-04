import json
from pathlib import Path
from typing import Dict, Any, Tuple
import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from app.utils.evaluation import evaluate_regression
from datasets.generate_datasets import generate_spoilage_dataset

BASE_DIR = Path(__file__).resolve().parents[2]
MODEL_PATH = BASE_DIR / "trained_models" / "spoilage_model.joblib"
META_PATH = BASE_DIR / "trained_models" / "spoilage_metadata.json"
DATA_PATH = BASE_DIR / "datasets" / "produce_spoilage.csv"
MODEL_VERSION = "smartreach-spoilage-gb-v1.0"

CATEGORICAL_COLS = ["category", "storage_condition"]
NUMERIC_COLS = [
    "estimated_shelf_life_days",
    "days_since_harvest",
    "transit_duration_hours",
    "ambient_temp_c",
    "humidity_percent",
]


def train_and_save_spoilage_model() -> Tuple[Pipeline, Dict[str, Any]]:
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    if DATA_PATH.exists():
        df = pd.read_csv(DATA_PATH)
    else:
        df = generate_spoilage_dataset()

    X = df[CATEGORICAL_COLS + NUMERIC_COLS]
    y = df["spoilage_risk_percent"].values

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
                GradientBoostingRegressor(
                    n_estimators=120,
                    max_depth=4,
                    learning_rate=0.07,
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
        "dataset": "datasets/produce_spoilage.csv (demonstration post-harvest dataset)",
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "metrics": metrics,
    }

    joblib.dump(pipeline, MODEL_PATH)
    META_PATH.write_text(json.dumps(meta, indent=2))
    return pipeline, meta


def load_spoilage_model() -> Tuple[Pipeline, Dict[str, Any]]:
    if MODEL_PATH.exists() and META_PATH.exists():
        pipeline = joblib.load(MODEL_PATH)
        meta = json.loads(META_PATH.read_text())
        return pipeline, meta
    return train_and_save_spoilage_model()
