from fastapi import APIRouter
from app.schemas.spoilage_schema import SpoilagePredictRequest, SpoilagePredictResponse
from app.services.spoilage_service import predict_spoilage

router = APIRouter(prefix="/api/spoilage", tags=["Spoilage Prediction"])


@router.post("/predict", response_model=SpoilagePredictResponse)
def spoilage_predict(payload: SpoilagePredictRequest):
    return predict_spoilage(payload)
