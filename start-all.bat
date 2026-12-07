@echo off
echo ========================================================
echo Starting Smart Pesticide and Fertilizer Management System
echo ========================================================

echo [1/3] Starting FastAPI Backend on port 8000...
start "Agri - FastAPI Backend (Port 8000)" cmd /k "cd backend && python main.py"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Express API Gateway on port 3001...
start "Agri - Express Gateway (Port 3001)" cmd /k "cd gateway && node src/app.js"

timeout /t 2 /nobreak >nul

echo [3/3] Starting React Frontend on port 5173...
start "Agri - React Frontend (Port 5173)" cmd /k "cd frontend && npm run dev"

timeout /t 3 /nobreak >nul

echo ========================================================
echo All services launched!
echo Frontend:  http://localhost:5173
echo Gateway:   http://localhost:3001/health
echo Backend:   http://localhost:8000/docs
echo ========================================================
start http://localhost:5173
pause

