# SmartReach System Architecture

## Communication Flow
1. **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Recharts, React-Leaflet, Socket.IO Client.
2. **Backend Gateway (`backend/`)**: Node.js, Express, Mongoose, JWT (access + refresh tokens), bcryptjs, Zod validation, Helmet, Rate Limiting, Socket.IO.
3. **AI & Optimization Microservice (`ai-service/`)**: Python FastAPI, Scikit-learn, XGBoost, Pandas, NumPy, Google OR-Tools.

## Key Architectural Guarantees
- **Single API Gateway:** Frontend communicates exclusively with `/api/v1/*` on Express. Express validates JWTs, enforces RBAC (`farmer`, `retailer`, `transporter`, `admin`), forwards AI/VRP payloads to FastAPI, persists results in MongoDB, and emits real-time Socket.IO events.
- **Transactional Integrity:** Order placement, confirmation, rejection, cancellation, and delivery confirmation run inside MongoDB multi-document sessions (`mongoose.startSession()`) to prevent overselling or inventory drift.
- **AI & Data Transparency:**
  - Demand forecasting uses a trained `XGBRegressor` pipeline (`trained_models/demand_model.joblib`) built on `datasets/agri_market_demand.csv`.
  - Spoilage risk uses a trained `GradientBoostingRegressor` pipeline (`trained_models/spoilage_model.joblib`) built on `datasets/produce_spoilage.csv`, always surfaced with an explicit software-estimate disclaimer.
  - Route optimization uses Google OR-Tools (`pywrapcp.RoutingModel`) with time windows, vehicle capacity, and perishable priority weighting.
