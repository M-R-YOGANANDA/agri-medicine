# Backend Integration Guide

Existing services:
- **Express Gateway:** `http://<host>:3001/api/...`
- **FastAPI Backend:** `http://<host>:8000/internal/...`
- **MongoDB:** `mongodb://localhost:27017/agri_management`

AgriBot sends requests exclusively to the Express API Gateway URL configured via `BuildConfig.BASE_URL`.
See [../backend-integration/README.md](../backend-integration/README.md) and [../backend-integration/api-contract.md](../backend-integration/api-contract.md) for mounting the `/api/mobile/*` routes without breaking existing web portal routes.
