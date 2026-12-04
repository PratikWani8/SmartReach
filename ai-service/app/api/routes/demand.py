from fastapi import APIRouter
from app.schemas.demand_schema import DemandForecastRequest, DemandForecastResponse
from app.services.forecasting_service import predict_market_demand

router = APIRouter(prefix="/api/demand", tags=["Demand Forecasting"])


@router.post("/forecast", response_model=DemandForecastResponse)
def forecast_demand(payload: DemandForecastRequest):
    return predict_market_demand(payload)
