Write-Host "========================================================" -ForegroundColor Green
Write-Host "Starting Smart Pesticide and Fertilizer Management System" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "[1/3] Starting FastAPI Backend on port 8000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$rootDir\backend'; python main.py"

Start-Sleep -Seconds 3

Write-Host "[2/3] Starting Express API Gateway on port 3001..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$rootDir\gateway'; node src/app.js"

Start-Sleep -Seconds 2

Write-Host "[3/3] Starting React Frontend on port 5173..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$rootDir\frontend'; npm run dev"

Start-Sleep -Seconds 3

Write-Host "`nAll 3 services are running!" -ForegroundColor Green
Write-Host "Frontend:  http://localhost:5173" -ForegroundColor Yellow
Write-Host "Gateway:   http://localhost:3001" -ForegroundColor Yellow
Write-Host "Backend:   http://localhost:8000/docs" -ForegroundColor Yellow

Start-Process "http://localhost:5173"

