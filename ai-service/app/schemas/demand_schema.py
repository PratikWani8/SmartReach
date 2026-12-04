from typing import List, Optional
from pydantic import BaseModel, Field


class HistoricalRecord(BaseModel):
    city: str
    market_name: str
    historical_volume_kg: float
    average_price_per_kg: float


class DemandForecastRequest(BaseModel):
    product_name: str = Field(..., min_length=2)
    category: str = "Vegetables"
    forecast_period_days: int = Field(7, ge=1, le=90)
    markets: List[str] = Field(default_factory=lambda: ["Mumbai", "Pune", "Nagpur", "Nashik"])
    month: int = Field(11, ge=1, le=12)
    day_of_week: int = Field(2, ge=0, le=6)
    season: str = "Winter"
    historical_records: Optional[List[HistoricalRecord]] = None


class MarketDemandItem(BaseModel):
    market_name: str
    city: str
    predicted_demand_kg: float
    current_supply_kg: float
    trend: str
    confidence_score: float
    estimated_price_per_kg: float


class FactorImpact(BaseModel):
    factor: str
    impact: str


class DemandForecastResponse(BaseModel):
    product_name: str
    category: str
    forecast_period_days: int
    market_forecasts: List[MarketDemandItem]
    top_market: str
    recommendation: str
    important_factors: List[FactorImpact]
    model_version: str
    is_baseline_estimate: bool
    evaluation_metrics: dict
