# Smart Pesticide and Fertilizer Management System

An integrated agricultural management and traceability web platform connecting Farmers, Testing Laboratories, Agricultural Officers, Shopkeepers, and Crop Buyers.

Built strictly according to official agricultural standards (CIB&RC product labels, FSSAI Maximum Residue Limits, Pre-Harvest Intervals) with full lifecycle verification and 5 isolated role portals.

---

## 🌟 Key Features

1. **Complete Crop Lifecycle Management:**
   - Farmer Registration & Land Document Verification (7/12, RoR, Patta extracts).
   - Field Registration with interactive GIS boundary mapping.
   - Crop Cycles with active cultivated area monitoring.
   - Chemical Purchases strictly distinguished from actual field applications.
2. **Agricultural Domain Rule Engine:**
   - Official CIB&RC approved pesticide/fertilizer label directory.
   - Calculation strictly based on **Active Cultivated Area** (never gross land area).
   - Area conservation enforcement on crop failure: $\text{Active} + \text{Failed} = \text{Previous Area}$.
   - Automated **Pre-Harvest Interval (PHI)** enforcement to prevent premature harvesting.
3. **Quality Assurance & Testing:**
   - Tamper-evident sample logging with QR/Barcoded tracking.
   - Accredited LC-MS/MS & GC-MS/MS residue test report publishing.
   - Automatic MRL violation check against official FSSAI standards.
4. **Public Buyer Marketplace:**
   - Complete traceability view for crop buyers.
   - Verifiable spray timeline, seed certification, and downloadable residue lab reports.

---

## 🏛️ 3-Tier Architecture

| Tier | Technology | Port | Responsibilities |
| :--- | :--- | :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS | `5173` | 5 Role Dashboards, Leaflet GIS Maps, Public Marketplace |
| **Gateway** | Node.js, Express.js | `3001` | Rate Limiting, Correlation IDs, Security Headers, API Proxy |
| **Main Backend** | Python, FastAPI, Pydantic, Argon2id | `8000` | Core Agricultural Domain Rules, Calculations, PHI checks |
| **Database** | MongoDB / AsyncFileDatabase | `27017` / JSON | 29 Schematized Collections with automatic embedded fallback |

---

## 🔑 Demonstration Accounts

The database comes pre-seeded with 5 verified demonstration user accounts:

| Role | Email | Password | Access Portal |
| :--- | :--- | :--- | :--- |
| **Farmer** | `farmer@agri.test` | `Farmer@123456` | [http://localhost:5173/login/farmer](http://localhost:5173/login/farmer) |
| **Laboratory** | `lab@agri.test` | `Lab@123456` | [http://localhost:5173/login/lab_personnel](http://localhost:5173/login/lab_personnel) |
| **Administrator** | `admin@agri.test` | `Admin@123456` | [http://localhost:5173/login/admin](http://localhost:5173/login/admin) |
| **Agricultural Staff** | `staff@agri.test` | `Staff@123456` | [http://localhost:5173/login/agricultural_staff](http://localhost:5173/login/agricultural_staff) |
| **Shopkeeper** | `shop@agri.test` | `Shop@123456` | [http://localhost:5173/login/shopkeeper](http://localhost:5173/login/shopkeeper) |

*Public Marketplace:* [http://localhost:5173/marketplace](http://localhost:5173/marketplace)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js (v18+)
- Python (v3.10+)

### 2. Dependency Installation
```bash
# Python dependencies
pip install -r backend/requirements.txt

# Express Gateway dependencies
cd gateway && npm install && cd ..

# React Frontend dependencies
cd frontend && npm install && cd ..
```

### 3. Build & Seed Verification
```bash
# Verify frontend compilation
cd frontend && npm run build && cd ..

# Seed demonstration accounts and agricultural labels
cd backend && python ../scripts/seed_demo_data.py && cd ..

# Run backend unit and domain tests
cd backend && python -m pytest app/tests && cd ..
```

### 4. Running the Application
Launch each service in a dedicated terminal:

```bash
# Terminal 1 - FastAPI Backend (Port 8000)
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 - Express API Gateway (Port 3001)
cd gateway
node src/app.js

# Terminal 3 - React Frontend (Port 5173)
cd frontend
npm run dev
```

Visit **`http://localhost:5173`** to access the system.

---

## 📚 Technical Documentation

Detailed architecture specifications, schema tables, and API references are available in the [`docs/`](./docs) folder:
- [System Architecture](./docs/architecture.md)
- [Database Schema & Collections](./docs/database-schema.md)
- [API Endpoints Reference](./docs/api-documentation.md)
- [Setup and Configuration Guide](./docs/setup-guide.md)
- [Security & Compliance Guide](./docs/security.md)




Login credentials:
  Admin       : admin@agri.local    / Admin@123456
  Staff       : staff@agri.local    / Staff@123456
  Laboratory  : lab@agri.local      / Lab@123456
  Farmer      : farmer@agri.local   / Farmer@123456
  Shopkeeper  : shop@agri.local     / Shop@123456
