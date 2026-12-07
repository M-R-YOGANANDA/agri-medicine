# System Architecture: Smart Pesticide and Fertilizer Management System

## 1. High-Level Architecture Overview

The system is designed with a strict, secure 3-tier decoupled architecture:

```
[ Web Browser / Mobile ]
         │
         │  HTTPS / JSON (Port 5173 / Port 80)
         ▼
[ Tier 1: React + Vite + TypeScript Frontend ]
   • Tailwind CSS Design System (Agricultural Palette: Emerald & Sage)
   • 5 Dedicated Role Portals: Farmer, Lab, Admin, Staff, Shopkeeper
   • Public Traceability Marketplace with Verification Badges
   • Leaflet Interactive Field GIS Mapping
   • Lucide Icons & Responsive Charts
         │
         │  REST / Bearer Auth (Port 3001)
         ▼
[ Tier 2: Express.js API Gateway ]
   • Gateway-level JWT Validation & Public Routing
   • Rate Limiting & Request Throttling
   • Correlation IDs (`X-Correlation-ID`)
   • Security Headers (Helmet, CORS)
   • Authorized Upstream Proxying with Internal Secret
         │
         │  FastAPI Internal Proxy (Port 8000)
         ▼
[ Tier 3: Python FastAPI Domain Service & Business Logic ]
   • Strict Agricultural Rule Enforcement & Calculations
   • Active Cultivated Area Validation (Prevents Gross Area Dosage Fabrications)
   • CIB&RC Label Rate Lookups & Strict Excess Checks
   • Pre-Harvest Interval (PHI) Verification & Harvest Blocking
   • Immutable Audit Logging (`audit_logs`)
   • OpenWeatherMap Live Guidance & Safe Fallbacks
         │
         ▼
[ Tier 4: Database Storage Engine ]
   • Primary: MongoDB (Port 27017, 29 Schematized Collections)
   • Standalone Engine: AsyncFileDatabase (Automated Fallback to `backend/data/*.json`)
```

---

## 2. Tier Responsibilities

### Tier 1: Frontend (React 18 + Vite + TypeScript)
- **Role Isolation:** Each user role has distinct landing and workspace routes:
  - `/login/farmer` &rarr; `/farmer/*`
  - `/login/lab_personnel` &rarr; `/lab/*`
  - `/login/admin` &rarr; `/admin/*`
  - `/login/agricultural_staff` &rarr; `/staff/*`
  - `/login/shopkeeper` &rarr; `/shopkeeper/*`
  - `/marketplace` &rarr; Public buyer traceability portal.
- **Client API Gateway Communication:** React never communicates directly with FastAPI. All API calls target `http://localhost:3001/api/*`.
- **Token Interception:** Axios interceptor automatically attaches the Bearer JWT access token and refreshes transparently upon receiving HTTP 401.

### Tier 2: Express API Gateway (`gateway/`)
- Acts as the single entry door for web traffic.
- Validates token presence and headers before forwarding.
- Enforces per-IP and per-user rate limiting to prevent denial-of-service.
- Generates or forwards correlation IDs across microservice hops for distributed tracing.
- Appends `x-internal-secret` so FastAPI knows requests originated from the trusted gateway.

### Tier 3: Main Backend (`backend/app/`)
- Pure domain business rules:
  - **No fabricated agricultural standards:** Label rates, maximum residue limits (FSSAI/Codex), and PHI days must match official registered data.
  - **Active Cultivated Area:** Dosage calculation is always `Active Area × Label Rate`. If 2 acres of a 5-acre field suffered crop failure, dosage is calculated for 3 acres only.
  - **Area Conservation:** `Proposed Active Area + Reported Failed Area == Previous Area`.
  - **PHI Harvest Guard:** Blocks harvest confirmation if `Harvest Date < Application Date + PHI Days`.

### Tier 4: Dual Storage Engine (`backend/app/core/database.py`)
- Standard: Live MongoDB connection using `motor` async driver.
- Embedded Development Mode: When Docker or mongod is unavailable, `AsyncFileDatabase` transparently persists collections as pretty-printed JSON records in `backend/data/*.json`.

