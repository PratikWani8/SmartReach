# SmartReach Deployment Guide

## Docker Compose Deployment (Recommended)
1. Copy `.env.example` to `.env` and replace `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` with strong 64-character random values.
2. Start the full 4-container stack (MongoDB Replica Set, FastAPI AI Service, Express Backend, Nginx Frontend):
   ```bash
   docker compose up --build -d
   ```
3. Seed initial demonstration data (optional):
   ```bash
   docker compose exec backend npm run seed
   ```
4. Access the application at `http://localhost:5173`.

## Security Checklist
- Ensure `NODE_ENV=production` in production environments.
- Never commit `.env` files with live credentials.
- Configure `CLIENT_URL` to your exact HTTPS frontend origin for CORS and Socket.IO.
- Keep `AI_SERVICE_URL` on an internal private network so FastAPI is never exposed directly to browsers.
