@echo off
title Smart Agri Management System - Master Launcher
color 0A
cls

echo =====================================================================
echo       SMART PESTICIDE AND FERTILIZER MANAGEMENT SYSTEM
echo                   Integrated Full-Stack Platform
echo =====================================================================
echo.

set PROJECT_DIR=%~dp0
cd /d "%PROJECT_DIR%"

echo [1/3] Starting FastAPI Backend Service (Port 8000)...
start "Agri - FastAPI Backend (Port 8000)" cmd /k "cd /d "%PROJECT_DIR%backend" && python main.py"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Express API Gateway (Port 3001)...
start "Agri - Express Gateway (Port 3001)" cmd /k "cd /d "%PROJECT_DIR%gateway" && node src/app.js"

timeout /t 2 /nobreak >nul

echo [3/3] Starting React Frontend Dev Server (Port 5173)...
start "Agri - React Frontend (Port 5173)" cmd /k "cd /d "%PROJECT_DIR%frontend" && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo =====================================================================
echo                     ALL SERVICES ARE LIVE!
echo =====================================================================
echo.
echo   Local Web Access:      http://localhost:5173
echo   Network (Wi-Fi/Mobile): http://10.255.191.222:5173
echo   API Gateway Health:    http://localhost:3001/health
echo   FastAPI Swagger Docs:  http://localhost:8000/docs
echo.
echo ---------------------------------------------------------------------
echo                     DEMO LOGIN CREDENTIALS
echo ---------------------------------------------------------------------
echo   Farmer:         farmer@agri.test    /  Farmer@123456
echo   Laboratory:     lab@agri.test       /  Lab@123456
echo   Agricultural:   staff@agri.test     /  Staff@123456
echo   Shopkeeper:     shop@agri.test      /  Shop@123456
echo   Administrator:  admin@agri.test     /  Admin@123456
echo =====================================================================
echo.
echo Opening system in your default browser...
start http://localhost:5173

echo.
echo Keep this window open or press any key to close launcher prompt.
echo (The background service windows will remain running)
pause >nul

