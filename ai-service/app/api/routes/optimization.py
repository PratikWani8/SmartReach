from fastapi import APIRouter
from app.schemas.optimization_schema import (
    MarketMatchRequest,
    RouteOptimizeRequest,
    RouteOptimizeResponse,
)
from app.services.market_matching_service import rank_markets
from app.services.optimization_service import optimize_vehicle_route

router = APIRouter(tags=["Market Matching & Route Optimization"])


@router.post("/api/market/recommend")
def market_recommend(payload: MarketMatchRequest):
    return rank_markets(payload)


@router.post("/api/optimization/route", response_model=RouteOptimizeResponse)
def optimize_route(payload: RouteOptimizeRequest):
    return optimize_vehicle_route(payload)
