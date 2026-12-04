# SmartReach REST API Reference (`/api/v1`)

All endpoints (except `/health`, `/auth/*`, and `/batches/:publicId/traceability`) require `Authorization: Bearer <accessToken>`.

## Authentication & Users
- `POST /api/v1/auth/register` — Register `farmer`, `retailer`, or `transporter` with role profile.
- `POST /api/v1/auth/login` — Authenticate and issue JWT access + refresh tokens.
- `POST /api/v1/auth/refresh` — Rotate refresh token and issue new access token.
- `POST /api/v1/auth/logout` — Revoke active refresh token.
- `GET /api/v1/auth/me` — Fetch current user and role profile.
- `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` — Tokenized password recovery.
- `GET /api/v1/users/profile` & `PATCH /api/v1/users/profile` — Manage profile & notification preferences.
- `GET /api/v1/users` & `PATCH /api/v1/users/:id/status` — Admin user listing and approval/suspension.

## Products, Inventory & Orders
- `POST /api/v1/products`, `GET /api/v1/products`, `GET /api/v1/products/:id`, `PATCH /api/v1/products/:id`, `DELETE /api/v1/products/:id`
- `GET /api/v1/inventory`, `PATCH /api/v1/inventory/:id`, `GET /api/v1/inventory/alerts`
- `POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/:id`, `PATCH /api/v1/orders/:id/status`

## AI Intelligence (Express → FastAPI)
- `POST /api/v1/ai/demand-forecast` & `GET /api/v1/ai/demand-forecast`
- `GET /api/v1/ai/market-recommendations`
- `POST /api/v1/ai/spoilage-prediction` & `GET /api/v1/ai/spoilage-predictions`

## Logistics, Shared Loads & Shipments
- `POST /api/v1/logistics/vehicles`, `GET /api/v1/logistics/vehicles`
- `POST /api/v1/logistics/optimize-route`, `GET /api/v1/logistics/routes`, `GET /api/v1/logistics/routes/:id`
- `POST /api/v1/logistics/shared-loads`, `GET /api/v1/logistics/shared-loads`, `POST /api/v1/logistics/shared-loads/:id/join`, `PATCH /api/v1/logistics/shared-loads/:id/status`
- `POST /api/v1/shipments`, `GET /api/v1/shipments`, `GET /api/v1/shipments/:id`, `PATCH /api/v1/shipments/:id/status`, `GET /api/v1/shipments/:id/events`

## Traceability, Notifications, Analytics & Assistant
- `POST /api/v1/batches`, `GET /api/v1/batches`, `GET /api/v1/batches/:publicId/traceability` (Public)
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`
- `GET /api/v1/analytics/farmer`, `GET /api/v1/analytics/transporter`, `GET /api/v1/analytics/admin`
- `POST /api/v1/assistant/chat`, `GET /api/v1/assistant/history`
