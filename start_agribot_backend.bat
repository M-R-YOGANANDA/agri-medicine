@echo off
setlocal EnableExtensions EnableDelayedExpansion

rem ============================================================================
rem  AgriBot - One-Click Backend and Automatic LAN mDNS Discovery Launcher
rem  Starts FastAPI (8000), Express API Gateway (3001), and mDNS (_agribot._tcp.local.)
rem ============================================================================

title AgriBot Backend and LAN Discovery Server
set "PROJECT_ROOT=%~dp0"
if "%PROJECT_ROOT:~-1%"=="\" set "PROJECT_ROOT=%PROJECT_ROOT:~0,-1%"
cd /d "%PROJECT_ROOT%"

set "BACKEND_DIR=%PROJECT_ROOT%\backend"
set "GATEWAY_DIR=%PROJECT_ROOT%\gateway"
set "PIDS_FILE=%TEMP%\agribot_backend_pids_%RANDOM%.txt"

echo ============================================================================
echo   AgriBot Backend + Automatic LAN Discovery (mDNS / DNS-SD)
echo ============================================================================
echo.
echo [1/5] Checking project directories and runtimes...

if not exist "%BACKEND_DIR%\main.py" (
    echo [ERROR] FastAPI entry point not found at "%BACKEND_DIR%\main.py".
    pause
    exit /b 1
)
if not exist "%GATEWAY_DIR%\src\app.js" (
    echo [ERROR] Express Gateway entry point not found at "%GATEWAY_DIR%\src\app.js".
    pause
    exit /b 1
)

rem Activate existing Python virtual environment if present; otherwise use installed Python
set "PYTHON_EXE="
if exist "%BACKEND_DIR%\venv\Scripts\activate.bat" (
    call "%BACKEND_DIR%\venv\Scripts\activate.bat"
    set "PYTHON_EXE=%BACKEND_DIR%\venv\Scripts\python.exe"
) else if exist "%BACKEND_DIR%\.venv\Scripts\activate.bat" (
    call "%BACKEND_DIR%\.venv\Scripts\activate.bat"
    set "PYTHON_EXE=%BACKEND_DIR%\.venv\Scripts\python.exe"
) else if exist "%PROJECT_ROOT%\.venv\Scripts\activate.bat" (
    call "%PROJECT_ROOT%\.venv\Scripts\activate.bat"
    set "PYTHON_EXE=%PROJECT_ROOT%\.venv\Scripts\python.exe"
)

if "%PYTHON_EXE%"=="" (
    for /f "delims=" %%P in ('where python 2^>nul') do (
        if "!PYTHON_EXE!"=="" set "PYTHON_EXE=%%P"
    )
)

if "%PYTHON_EXE%"=="" (
    echo [ERROR] Python executable not found in PATH or virtual environment.
    pause
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found in PATH. Required for Express API Gateway on port 3001.
    pause
    exit /b 1
)

"%PYTHON_EXE%" -c "import fastapi, uvicorn, zeroconf, ifaddr" >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Required Python packages - fastapi, uvicorn, zeroconf, ifaddr - are missing.
    echo         Run once inside backend: pip install -r requirements.txt
    pause
    exit /b 1
)

echo   Project root: %PROJECT_ROOT%
echo   Python:       %PYTHON_EXE%

rem Prevent FastAPI lifespan from starting a duplicate mDNS process alongside supervisor
set "AGRIBOT_SUPERVISED_MDNS=1"
if exist "%PIDS_FILE%" del /q "%PIDS_FILE%" >nul 2>nul
type nul > "%PIDS_FILE%"

rem --- [2/5] Start FastAPI Backend (Port 8000) only if not already running ---
echo.
echo [2/5] Checking FastAPI Backend on port 8000...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/health/' -TimeoutSec 2 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1"
if errorlevel 1 goto :START_FASTAPI
echo   [OK] FastAPI Backend already running on port 8000 - reusing existing instance.
goto :AFTER_FASTAPI

:START_FASTAPI
echo   Starting FastAPI Backend on 0.0.0.0:8000...
for /f %%I in ('powershell -NoProfile -Command "$p = Start-Process -FilePath '%PYTHON_EXE%' -ArgumentList 'main.py' -WorkingDirectory '%BACKEND_DIR%' -WindowStyle Minimized -PassThru; Write-Output $p.Id"') do (
    echo %%I>>"%PIDS_FILE%"
    echo   FastAPI started - PID %%I
)

:AFTER_FASTAPI

rem --- [3/5] Start Express API Gateway (Port 3001) only if not already running ---
echo.
echo [3/5] Checking Express API Gateway on port 3001...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3001/health' -TimeoutSec 2 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1"
if errorlevel 1 goto :START_GATEWAY
echo   [OK] Express Gateway already running on port 3001 - reusing existing instance.
goto :AFTER_GATEWAY

:START_GATEWAY
echo   Starting Express API Gateway on 0.0.0.0:3001...
for /f %%I in ('powershell -NoProfile -Command "$p = Start-Process -FilePath 'node' -ArgumentList 'src/app.js' -WorkingDirectory '%GATEWAY_DIR%' -WindowStyle Minimized -PassThru; Write-Output $p.Id"') do (
    echo %%I>>"%PIDS_FILE%"
    echo   Express Gateway started - PID %%I
)

:AFTER_GATEWAY

rem --- [4/5] Detect current LAN IP diagnostics ---
echo.
echo [4/5] Detecting reachable Wi-Fi / LAN interface...
set "LAN_DIAG=NONE"
set "LAN_TMP=%TEMP%\agribot_lan_%RANDOM%.txt"
cd /d "%BACKEND_DIR%"
"%PYTHON_EXE%" -c "from app.integrations.mdns_discovery import detect_best_lan_ipv4; res = detect_best_lan_ipv4(); print(res[0] + ' - ' + res[1] if res else 'NONE')" > "%LAN_TMP%" 2>nul
if exist "%LAN_TMP%" (
    set /p LAN_DIAG=<"%LAN_TMP%"
    del /q "%LAN_TMP%" >nul 2>nul
)
echo   Active LAN IP:    %LAN_DIAG%
echo   Discovery Type:   _agribot._tcp.local.
echo   Service Name:     AgriBot Backend
echo   Advertised Port:  3001 ^(Express API Gateway to FastAPI 8000^)
echo   Local Docs URL:   http://127.0.0.1:8000/docs
echo.
echo   NOTE: If a physical Android phone cannot connect over Wi-Fi, run once as Admin:
echo         scripts\setup_agribot_firewall.ps1

rem --- [5/5] Run live mDNS advertiser + health & network-change supervisor ---
echo.
echo [5/5] Starting mDNS Discovery and Network Monitor...
echo   Press Ctrl+C in this window to stop discovery and managed backend services cleanly.
echo ============================================================================
echo.

cd /d "%BACKEND_DIR%"
"%PYTHON_EXE%" -m app.integrations.mdns_discovery --port 3001 --backend-port 8000 --watch-backend "http://127.0.0.1:8000/health/" --watch-gateway "http://127.0.0.1:3001/health" --pids-file "%PIDS_FILE%"
set "SUPERVISOR_RC=%errorlevel%"

if exist "%PIDS_FILE%" del /q "%PIDS_FILE%" >nul 2>nul

echo.
if not "%SUPERVISOR_RC%"=="0" (
    echo [ERROR] Backend or Discovery exited with error code %SUPERVISOR_RC%.
) else (
    echo [OK] AgriBot Backend and Discovery shut down cleanly.
)
pause
exit /b %SUPERVISOR_RC%
