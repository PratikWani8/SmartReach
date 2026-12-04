from typing import List
from pydantic import BaseModel, Field


class SpoilagePredictRequest(BaseModel):
    product_name: str = Field(..., min_length=1)
    category: str = "Vegetables"
    days_since_harvest: float = Field(..., ge=0)
    estimated_shelf_life_days: float = Field(..., gt=0)
    storage_condition: str = "Cool Dry"
    transit_duration_hours: float = Field(6.0, ge=0)
    ambient_temp_c: float = 28.0
    humidity_percent: float = 62.0


class SpoilagePredictResponse(BaseModel):
    product_name: str
    spoilage_risk_percent: float
    remaining_shelf_life_days: float
    freshness_category: str
    risk_factors: List[str]
    recommended_action: str
    is_estimate_only: bool
    disclaimer: str
    model_version: str
    evaluation_metrics: dict
