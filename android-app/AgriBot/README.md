# AgriBot – Smart Agricultural Voice Alert Application

**Tagline:** *Your Farm. Your Language. Your Alerts.*

AgriBot is a lightweight, farmer-first Kotlin & Jetpack Compose Android companion application built for the **Smart Pesticide and Fertilizer Management System** with **automatic Wi-Fi/LAN discovery and zero-config reconnection**.

---

## Normal Daily Workflow (No Manual IP Addresses or APK Rebuilds)

1. Connect your laptop and your Android phone to the **same Wi-Fi network** (or mobile hotspot).
2. Double-click **[start_agribot_backend.bat](../../start_agribot_backend.bat)** in the main project folder.
   - Starts FastAPI (`0.0.0.0:8000`), Express API Gateway (`0.0.0.0:3001`), and the `_agribot._tcp.local.` (`AgriBot Backend`) mDNS LAN discovery service.
   - Automatically detects your laptop's active Wi-Fi/LAN IPv4 address (never `127.0.0.1` or WSL virtual bridges) and updates the mDNS advertisement automatically whenever your laptop switches networks.
3. Open **AgriBot** on your phone.
   - AgriBot automatically searches for `_agribot._tcp.`, resolves your laptop's current LAN IP & port `3001`, verifies `/health` (`"service": "agri-gateway"`), and connects automatically.
   - When you switch Wi-Fi networks or hotspots, AgriBot detects the network change, discards the stale IP address, rediscovers the new backend IP, reconnects automatically, and syncs missed alerts without signing out or rebuilding the APK.

---

## First-Time Windows Setup (One-Time Only)

### 1. Python mDNS Dependency
```bash
cd backend
pip install -r requirements.txt
```
*(Note: Uses pure-Python `zeroconf` + `ifaddr` so Windows Smart App Control does not block unsigned `.pyd` extensions.)*

### 2. Windows Firewall (Private Network Profile Only)
If your Android phone discovers the server (`Server found`) but times out reaching port `3001`, run **once as Administrator** in PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File "..\..\scripts\setup_agribot_firewall.ps1"
```
This opens **only** inbound TCP `3001` (Express Gateway), TCP `8000` (FastAPI), and UDP `5353` (mDNS) on your **Private** Windows Firewall profile without disabling Windows Firewall or exposing Public networks. Also verify your Wi-Fi network in Windows Settings -> Network & internet is set to **Private** (not Public).

### 3. Router Client Isolation / Hotspot Note
- Some public/campus/guest Wi-Fi routers enable **AP / Client Isolation**, which blocks device-to-device multicast (UDP `5353`) or direct LAN TCP connections (`3001`).
- If multicast is blocked, AgriBot displays `"Farm server not found"` with an optional **Troubleshooting: Enter Server URL** field where you can enter `http://<LAN_IP_SHOWN_IN_BAT>:3001` as a fallback. If direct TCP `3001` is isolated by the router, switch both devices to a standard home Wi-Fi or Windows/phone hotspot.

---

## Android Studio Emulator Mode
- Inside the Android Studio emulator (`emulator-5554`), AgriBot detects the emulator environment (`DeviceEnvironment.isEmulator()`) and automatically falls back to `http://10.0.2.2:3001/` if host multicast does not cross the emulator virtual NAT.
- Physical Android devices **never** fall back to `10.0.2.2` and always use NSD-discovered Wi-Fi LAN endpoints.
- To rebuild, install (preserving session & offline data), and launch in the running emulator:
  - Double-click **`run_agribot_emulator.bat`**.

---

## Build & Testing Commands

```bash
./gradlew testDebugUnitTest
./gradlew assembleDebug
./gradlew assembleRelease
```
Outputs:
- `app/build/outputs/apk/debug/app-debug.apk`
- `app/build/outputs/apk/release/app-release-unsigned.apk`
