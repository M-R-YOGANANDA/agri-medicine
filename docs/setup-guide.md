# Setup and Installation Guide

## 1. System Requirements

- **Operating System:** Windows 10/11, macOS, or Linux
- **Node.js:** v18.0.0 or later (v20+ recommended)
- **Python:** v3.10 or later (v3.11 - v3.13 tested)
- **Database:** MongoDB 6.0+ OR Built-in Persistent Async File Engine (no installation needed)

---

## 2. Environment Configuration

### Backend (`backend/.env`)
```ini
ENVIRONMENT=development
APP_NAME=Smart Agri Management Backend
APP_VERSION=1.0.0

MONGODB_URI=mongodb://localhost:27017/agri_management
MONGODB_DB_NAME=agri_management
USE_EMBEDDED_DB=true

SECRET_KEY=change-this-to-a-very-long-random-secret-key-in-production
INTERNAL_SERVICE_SECRET=change-this-internal-secret-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

FILE_STORAGE_PROVIDER=local
FILE_STORAGE_PATH=./uploads

ALLOWED_ORIGINS=["http://localhost:3001","http://localhost:5173"]
```

### Gateway (`gateway/.env`)
```ini
PORT=3001
FASTAPI_BASE_URL=http://localhost:8000
INTERNAL_SERVICE_SECRET=change-this-internal-secret-in-production
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=1000
```

### Frontend (`frontend/.env.local`)
```ini
VITE_API_BASE_URL=http://localhost:3001/api
```

---

## 3. Installation Steps

### Step 1: Install Python Backend Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### Step 2: Install Gateway Dependencies
```bash
cd gateway
npm install
```

### Step 3: Install Frontend Dependencies & Build
```bash
cd frontend
npm install
npm run build
```

---

## 4. Seeding Demonstration Data

Run the database seed script to populate realistic accounts, fields, crops, CIB&RC labels, and lab reports:
```bash
cd backend
python ../scripts/seed_demo_data.py
```

---

## 5. Running the Application Services

You can start the three services in separate terminal windows:

### Terminal 1: FastAPI Main Backend
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Terminal 2: Express Gateway
```bash
cd gateway
node src/app.js
```

### Terminal 3: React Frontend
```bash
cd frontend
npm run dev
```

Open your browser at **`http://localhost:5173`**.

