@echo off
setlocal EnableExtensions EnableDelayedExpansion

rem ============================================================================
rem  AgriBot - Build, Install, and Launch on Android Studio Emulator
rem  Package:  com.agribot
rem  Activity: com.agribot.MainActivity
rem ============================================================================

set "BUILD_STATUS=NOT RUN"
set "APK_DISPLAY=Not generated"
set "EMULATOR_STATUS=NOT CHECKED"
set "INSTALL_STATUS=NOT RUN"
set "LAUNCH_STATUS=NOT RUN"
set "FINAL_EXIT=1"

echo ============================================================================
echo   AgriBot - Android Studio Emulator Runner
echo ============================================================================
echo.

rem --- STEP 1: Locate project root and verify Gradle wrapper ---
echo [STEP 1/6] Locating AgriBot project directory...
set "PROJECT_ROOT=%~dp0"
if "%PROJECT_ROOT:~-1%"=="\" set "PROJECT_ROOT=%PROJECT_ROOT:~0,-1%"
cd /d "%PROJECT_ROOT%"
if errorlevel 1 (
    echo [ERROR] Could not change directory to "%PROJECT_ROOT%".
    goto :SUMMARY
)
echo Project root: %CD%

if not exist "%CD%\gradlew.bat" (
    echo [ERROR] gradlew.bat was not found in "%CD%".
    echo         Make sure this script stays inside the AgriBot Android project root.
    goto :SUMMARY
)

rem Configure JAVA_HOME from Android Studio JBR only if JAVA_HOME is missing or invalid
set "NEED_JAVA_FALLBACK=0"
if "%JAVA_HOME%"=="" set "NEED_JAVA_FALLBACK=1"
if not "%JAVA_HOME%"=="" if not exist "%JAVA_HOME%\bin\java.exe" set "NEED_JAVA_FALLBACK=1"

if "%NEED_JAVA_FALLBACK%"=="1" (
    if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
        echo Using Android Studio JBR: !JAVA_HOME!
    ) else if exist "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\java.exe" (
        set "JAVA_HOME=%LOCALAPPDATA%\Programs\Android Studio\jbr"
        echo Using Android Studio JBR: !JAVA_HOME!
    ) else (
        where java >nul 2>nul
        if errorlevel 1 (
            echo [ERROR] Java JDK/JBR not found. Set JAVA_HOME or open project in Android Studio.
            goto :SUMMARY
        )
    )
)

rem --- STEP 2: Build the debug APK using Gradle wrapper ---
echo.
echo [STEP 2/6] Building debug APK (:app:assembleDebug)...
echo.
call "%CD%\gradlew.bat" :app:assembleDebug --no-daemon
if errorlevel 1 (
    echo.
    set "BUILD_STATUS=FAILED"
    echo [ERROR] Gradle debug build failed. See compiler/build errors above.
    echo         Skipping APK installation so no stale APK is installed.
    goto :SUMMARY
)
set "BUILD_STATUS=SUCCESS"

rem --- STEP 3: Locate and verify the newly generated debug APK ---
echo.
echo [STEP 3/6] Locating debug APK...
set "APK_PATH=%CD%\app\build\outputs\apk\debug\app-debug.apk"
if not exist "%APK_PATH%" (
    echo [ERROR] Build finished, but debug APK was not found at:
    echo         "%APK_PATH%"
    goto :SUMMARY
)
set "APK_DISPLAY=%APK_PATH%"
echo Found debug APK: "%APK_PATH%"

rem --- STEP 4: Locate ADB and detect running Android Studio emulator ---
echo.
echo [STEP 4/6] Locating ADB and checking running Android emulators...
set "ADB_EXE="

rem 4a. Check sdk.dir inside local.properties if present
if exist "%CD%\local.properties" (
    for /f "usebackq tokens=1,* delims==" %%K in ("%CD%\local.properties") do (
        if /i "%%K"=="sdk.dir" (
            set "PARSED_SDK=%%L"
            set "PARSED_SDK=!PARSED_SDK:\\=\!"
            set "PARSED_SDK=!PARSED_SDK:/=\!"
            set "PARSED_SDK=!PARSED_SDK:\:=:!"
            if exist "!PARSED_SDK!\platform-tools\adb.exe" (
                set "ADB_EXE=!PARSED_SDK!\platform-tools\adb.exe"
            )
        )
    )
)

rem 4b. Check standard Android SDK environment variables & default path
if "%ADB_EXE%"=="" if not "%ANDROID_HOME%"=="" if exist "%ANDROID_HOME%\platform-tools\adb.exe" (
    set "ADB_EXE=%ANDROID_HOME%\platform-tools\adb.exe"
)
if "%ADB_EXE%"=="" if not "%ANDROID_SDK_ROOT%"=="" if exist "%ANDROID_SDK_ROOT%\platform-tools\adb.exe" (
    set "ADB_EXE=%ANDROID_SDK_ROOT%\platform-tools\adb.exe"
)
if "%ADB_EXE%"=="" if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
    set "ADB_EXE=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
)
rem 4c. Fall back to PATH
if "%ADB_EXE%"=="" (
    for /f "delims=" %%P in ('where adb 2^>nul') do (
        if "!ADB_EXE!"=="" set "ADB_EXE=%%P"
    )
)

if "%ADB_EXE%"=="" (
    set "EMULATOR_STATUS=FAILED (ADB not found)"
    echo [ERROR] Could not locate adb.exe.
    echo         Ensure Android SDK Platform-Tools is installed or sdk.dir is set in local.properties.
    goto :SUMMARY
)
echo Using ADB: "%ADB_EXE%"

set "ADB_OUT=%TEMP%\agribot_adb_devices_%RANDOM%.txt"
"%ADB_EXE%" devices > "%ADB_OUT%" 2>&1
if errorlevel 1 (
    type "%ADB_OUT%"
    del /q "%ADB_OUT%" >nul 2>nul
    set "EMULATOR_STATUS=FAILED (adb devices error)"
    echo [ERROR] Failed to query ADB devices.
    goto :SUMMARY
)

echo.
type "%ADB_OUT%"

set /a EMU_COUNT=0
set "SELECTED_EMULATOR="
set "ALL_EMULATORS="

for /f "usebackq skip=1 tokens=1,2" %%D in ("%ADB_OUT%") do (
    if /i "%%E"=="device" (
        echo %%D | findstr /b "emulator-" >nul
        if not errorlevel 1 (
            set /a EMU_COUNT+=1
            if "!SELECTED_EMULATOR!"=="" set "SELECTED_EMULATOR=%%D"
            if "!ALL_EMULATORS!"=="" (
                set "ALL_EMULATORS=%%D"
            ) else (
                set "ALL_EMULATORS=!ALL_EMULATORS!, %%D"
            )
        )
    )
)
del /q "%ADB_OUT%" >nul 2>nul

if %EMU_COUNT% EQU 0 (
    set "EMULATOR_STATUS=NONE RUNNING"
    echo [ERROR] No running Android Studio emulator was detected.
    echo         Please open Android Studio ^> Device Manager, start an emulator,
    echo         wait until Android finishes booting, and run this script again.
    goto :SUMMARY
)

if %EMU_COUNT% GTR 1 (
    echo [NOTICE] Multiple running emulators detected: %ALL_EMULATORS%
    echo          Selecting "%SELECTED_EMULATOR%" deterministically.
    echo          Close any unwanted emulator in Android Studio Device Manager if you prefer another.
)
set "EMULATOR_STATUS=%SELECTED_EMULATOR%"
echo Selected emulator: %SELECTED_EMULATOR%

rem --- STEP 5: Install APK preserving existing app data (-r) ---
echo.
echo [STEP 5/6] Installing AgriBot APK on %SELECTED_EMULATOR% (keeping existing app data)...
"%ADB_EXE%" -s "%SELECTED_EMULATOR%" install -r "%APK_PATH%"
if errorlevel 1 (
    set "INSTALL_STATUS=FAILED"
    echo [ERROR] ADB failed to install "%APK_PATH%" on %SELECTED_EMULATOR%.
    goto :SUMMARY
)
set "INSTALL_STATUS=SUCCESS"

rem --- STEP 6: Launch AgriBot MainActivity ---
echo.
echo [STEP 6/6] Launching AgriBot (com.agribot/com.agribot.MainActivity)...
set "LAUNCH_OUT=%TEMP%\agribot_adb_launch_%RANDOM%.txt"
"%ADB_EXE%" -s "%SELECTED_EMULATOR%" shell am start -W -n com.agribot/com.agribot.MainActivity > "%LAUNCH_OUT%" 2>&1
set "LAUNCH_RC=%errorlevel%"
type "%LAUNCH_OUT%"

set "LAUNCH_HAS_ERR=0"
findstr /i /c:"Error:" /c:"Exception" "%LAUNCH_OUT%" >nul 2>nul
if not errorlevel 1 set "LAUNCH_HAS_ERR=1"
del /q "%LAUNCH_OUT%" >nul 2>nul

if not "%LAUNCH_RC%"=="0" (
    set "LAUNCH_STATUS=FAILED"
    echo [ERROR] ADB launch command exited with code %LAUNCH_RC%.
    goto :SUMMARY
)
if "%LAUNCH_HAS_ERR%"=="1" (
    set "LAUNCH_STATUS=FAILED"
    echo [ERROR] Android reported an activity launch error above.
    goto :SUMMARY
)

set "LAUNCH_STATUS=SUCCESS"
set "FINAL_EXIT=0"

:SUMMARY
echo.
echo ============================================================================
echo   FINAL SUMMARY
echo ============================================================================
echo   Build:        %BUILD_STATUS%
echo   APK location: %APK_DISPLAY%
echo   Emulator:     %EMULATOR_STATUS%
echo   Installation: %INSTALL_STATUS%
echo   App launch:   %LAUNCH_STATUS%
echo ============================================================================
echo.
pause
exit /b %FINAL_EXIT%
