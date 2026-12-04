FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python datasets/generate_datasets.py && python -c "from app.models.demand_model import train_and_save_demand_model; from app.models.spoilage_model import train_and_save_spoilage_model; train_and_save_demand_model(); train_and_save_spoilage_model()"
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
