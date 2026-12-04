<div align="center">
  <h1>SmartReach - Intelligent Logistics</h1>

  <img src="frontend/public/smartreach_logo.png" alt="SmartReach – Intelligent Logistics" width="260" />

  <p><strong>AI-Powered Agricultural & Perishable-Goods Supply Chain Optimization Platform</strong></p>
  <p><em>"Making essential goods more affordable, efficient, and accessible through intelligent supply chains."</em></p>

  <p>
    <img src="https://img.shields.io/badge/React-18-7B9268?style=flat-square&logo=react&logoColor=white" alt="React 18" />
    <img src="https://img.shields.io/badge/TypeScript-5-344332?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Node.js-Express-7B9268?style=flat-square&logo=node.js&logoColor=white" alt="Node.js Express" />
    <img src="https://img.shields.io/badge/MongoDB-Replica%20Set-344332?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/FastAPI-Python%203.12+-7B9268?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/OR--Tools-CVRPTW-344332?style=flat-square" alt="OR-Tools" />
  </p>
</div>

---

## Overview

**SmartReach** is a full-stack supply chain and logistics intelligence platform engineered for agricultural and perishable-goods distribution. It connects **Farmers**, **Retailers / Buyers**, **Transporters**, and **Logistics Administrators** in a single coordinated ecosystem—combining machine-learning demand forecasting, software-based spoilage risk estimation, net-revenue market matching, OR-Tools multi-stop route optimization, collaborative load sharing, and QR batch traceability without requiring IoT hardware.

---

## Key Capabilities

| Module | Description |
| :--- | :--- |
| **AI Demand Forecasting** | Trained `XGBRegressor` pipeline (`smartreach-demand-xgb-v1.0`) predicting regional market demand, trends (`rising` / `stable` / `declining`), and confidence metrics across wholesale hubs. |
| **Market Matching Engine** | Ranks candidate buyer markets by **estimated net revenue** (gross value minus freight expense), demand absorption, and perishability feasibility rather than distance alone. |
| **Software Spoilage Monitor** | Trained `GradientBoostingRegressor` pipeline (`smartreach-spoilage-gb-v1.0`) estimating spoilage risk %, remaining shelf life, and freshness classification (`Fresh`, `Moderate`, `High Risk`, `Critical`) from harvest age, storage mode, transit hours, and weather. Explicitly labeled as a software estimate—zero physical sensors required. |
| **OR-Tools Route Optimization** | Google OR-Tools CVRPTW solver (`ortools-cvrptw-v1.0`) sequencing multi-stop pickups and drop-offs with vehicle capacity utilization, time windows, perishable priority weighting, and interactive OpenStreetMap/Leaflet maps. |
| **Collaborative Transportation** | Pools compatible shipments along shared corridors (verifying proximity, storage mode compatibility, capacity, and freshness deadlines) and splits freight expenses proportionally by cargo weight. |
| **Digital Shipment Tracking** | Milestone-driven status lifecycle (`Pending` → `Confirmed` → `Assigned` → `Picked Up` → `In Transit` → `Arriving Soon` → `Delivered`), chronological `ShipmentEvent` logs, optional explicit-permission browser GPS sharing, and real-time Socket.IO broadcasts. |
| **QR Batch Traceability** | Generates unique non-guessable public batch identifiers (`SRB-*`) and scannable QR codes linking to a privacy-safe public traceability page (`/traceability/:publicId`). |
| **Role-Aware AI Assistant** | Queries authenticated MongoDB records (inventory, orders, forecasts, spoilage risks, shared loads) with optional OpenAI-compatible LLM support and a deterministic database-grounded fallback. |
| **Analytics & Alerting** | Real-time in-app notifications (low stock, expiry warnings, high spoilage risk, orders, shipments, shared loads) and Recharts dashboards backed by live MongoDB aggregations. |

---

## System Architecture

```text
React + Vite + TypeScript (frontend/)
          │
          ▼  REST (/api/v1) + Socket.IO
Node.js + Express Gateway (backend/)
     ├──► MongoDB (Replica Set, 19 collections + transactions)
     ├──► Python FastAPI ML & OR-Tools Service (ai-service/)
     └──► OpenStreetMap / OSRM / Open-Meteo Weather API
```

### Architectural Guarantees
- **Gateway Isolation:** The React frontend never communicates directly with the Python AI service. All AI and optimization requests are authenticated, validated via Zod, and routed through the Express backend.
- **Transactional Consistency:** Order placement, confirmation, rejection, cancellation, and delivery confirmation run inside MongoDB multi-document sessions (`mongoose.startSession()`) to prevent overselling or inventory drift.
- **Security:** JWT access + refresh token rotation, `bcryptjs` password hashing, role-based authorization (`farmer`, `retailer`, `transporter`, `admin`), Helmet security headers, CORS scoping, rate limiting, and audit logging.

---

## User Roles & Portals

- **Farmer:** Manage produce listings & inventory history, receive low-stock/expiry alerts, run AI demand forecasts & spoilage assessments, inspect market matching recommendations, accept/reject orders, request transport, and join/create shared freight corridors.
- **Retailer / Buyer:** Browse and filter available produce, compare suppliers and storage conditions, place orders, track live shipments on Leaflet maps, confirm delivery, and verify produce batches via QR codes.
- **Transporter:** Register and manage fleet vehicles, accept available freight assignments or combined shared loads, optimize multi-stop routes with OR-Tools, update delivery milestones, and optionally share browser GPS coordinates.
- **Administrator:** Approve or suspend stakeholder accounts, monitor platform-wide inventory, orders, and shipments, inspect AI analytics, and review audit logs.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Recharts, React-Leaflet, Leaflet, Framer Motion, React Hook Form, Zod, Lucide React, Socket.IO Client, `qrcode.react`
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.IO, JSON Web Tokens, bcryptjs, Zod, Helmet, CORS, Express Rate Limit, Axios, QRCode
- **AI / Optimization:** Python 3.12+, FastAPI, Uvicorn, Pydantic, Scikit-learn, XGBoost, Pandas, NumPy, Google OR-Tools, Joblib
- **External Open Services:** OpenStreetMap, OSRM Public Routing API, Open-Meteo Weather API

---

## Repository Structure

```text
SmartReach/
├── frontend/                  # React + Vite + TypeScript web client
│   ├── public/                # Static assets (smartreach_logo.png)
│   └── src/
│       ├── components/        # Common UI, layouts, maps, AI assistant drawer
│       ├── pages/             # Public, Farmer, Retailer, Transporter, Admin views
│       ├── services/          # Axios API gateway & Socket.IO clients
│       ├── stores/            # Zustand auth & UI stores
│       ├── styles/            # Global Tailwind CSS styles
│       ├── test/              # Vitest + React Testing Library suite
│       └── types/             # TypeScript domain interfaces
├── backend/                   # Node.js + Express API gateway & Socket.IO server
│   ├── src/
│   │   ├── config/            # Environment & MongoDB replica-set configuration
│   │   ├── controllers/       # Thin HTTP route handlers
│   │   ├── middleware/        # Auth, RBAC, Zod validation, error handling
│   │   ├── models/            # 19 Mongoose schemas
│   │   ├── routes/            # Versioned /api/v1 router
│   │   ├── services/          # Business logic, transactions, FastAPI gateway
│   │   ├── sockets/           # Authenticated Socket.IO room emitters
│   │   ├── utils/             # JWT, geo, API responses, demo database seeder
│   │   └── validators/        # Zod request schemas
│   └── tests/                 # Supertest + MongoMemoryReplSet E2E tests
├── ai-service/                # Independent FastAPI ML & OR-Tools microservice
│   ├── app/
│   │   ├── api/routes/        # Demand, spoilage, market match & route endpoints
│   │   ├── models/            # XGBoost & GradientBoosting training/loading
│   │   ├── schemas/           # Pydantic request/response contracts
│   │   ├── services/          # Inference, ranking & OR-Tools CVRPTW solver
│   │   └── utils/             # Regression evaluation metrics (MAE, RMSE, R²)
│   ├── datasets/              # Reproducible dataset generator & CSV datasets
│   ├── trained_models/        # Serialized .joblib models & evaluation metadata
│   └── tests/                 # Pytest endpoint & solver test suite
├── docs/                      # Architecture, Database ERD, API & Deployment docs
├── .env.example               # Environment variable template
├── docker-compose.yml         # 4-container orchestration (MongoDB, AI, API, Web)
└── package.json               # Root monorepo convenience scripts
```

---

## Quick Start

### Option 1: Docker Compose (Recommended)

1. Copy `.env.example` to `.env` and set strong random values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
2. Build and start all four services (MongoDB Replica Set, FastAPI AI Service, Express Backend, Nginx Frontend):
   ```bash
   docker compose up --build -d
   ```
3. *(Optional)* Seed initial demonstration records:
   ```bash
   docker compose exec backend npm run seed
   ```
4. Open **`http://localhost:5173`** in your browser.

---

### Option 2: Local Development

#### 1. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
> **Tip:** If you do not have an external MongoDB replica set running, set `USE_IN_MEMORY_DB=true` in `.env`. The backend will start an in-memory MongoDB replica set (supporting transactions) and auto-seed demonstration records on boot.

#### 2. Start Python FastAPI AI Service (`:8000`)
```bash
cd ai-service
python -m venv .venv
# Windows PowerShell: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python datasets/generate_datasets.py
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

#### 3. Start Express Backend (`:5000`)
```bash
cd backend
npm install
npm run seed   # Only needed when using an external MongoDB instance
npm run dev
```

#### 4. Start React Frontend (`:5173`)
```bash
cd frontend
npm install
npm run dev
```

---

## Seeded Demonstration Accounts

When seeded (`npm run seed` or `USE_IN_MEMORY_DB=true`), you can sign in immediately with password **`SmartReach@2026`**:

| Role | Email | Portal Route |
| :--- | :--- | :--- |
| **Farmer** | `farmer@smartreach.org` | `/dashboard/farmer` |
| **Retailer** | `retailer@smartreach.org` | `/dashboard/retailer` |
| **Transporter** | `transporter@smartreach.org` | `/dashboard/transporter` |
| **Admin** | `admin@smartreach.org` | `/dashboard/admin` |

---

## Testing & Verification

Run each layer's test suite and production build check:

```bash
# 1. AI Service (Pytest — model training, inference, validation, OR-Tools VRP)
ai-service/.venv/Scripts/python -m pytest -c ai-service/pytest.ini ai-service/tests -v

# 2. Backend (Vitest + Supertest + MongoMemoryReplSet E2E)
npm --prefix backend test

# 3. Frontend (Vitest + React Testing Library)
npm --prefix frontend test

# 4. Frontend TypeScript & Production Build
npm --prefix frontend run build
```

---

## Documentation

- [**System Architecture**](docs/architecture.md) — Service communication flow and architectural guarantees
- [**Database Design**](docs/database.md) — Mermaid ERD and summary of all 19 MongoDB collections
- [**REST API Reference**](docs/api.md) — Complete `/api/v1` endpoint specification
- [**Deployment Guide**](docs/deployment.md) — Docker Compose setup and production security checklist
