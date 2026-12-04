from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.api.routes import demand, spoilage, optimization
from app.models.demand_model import load_demand_model
from app.models.spoilage_model import load_spoilage_model


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_demand_model()
    load_spoilage_model()
    yield


app = FastAPI(
    title="SmartReach AI & Optimization Service",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(demand.router)
app.include_router(spoilage.router)
app.include_router(optimization.router)


@app.get("/health")
def health_check():
    _, demand_meta = load_demand_model()
    _, spoilage_meta = load_spoilage_model()
    return {
        "status": "healthy",
        "service": "smartreach-ai-service",
        "models": {
            "demand": demand_meta["model_version"],
            "spoilage": spoilage_meta["model_version"],
        },
    }
