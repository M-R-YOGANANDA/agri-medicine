# Build & APK Generation Guide

## Prerequisites
- Android Studio / Android SDK Platform 35 (`compileSdk = 35`, `minSdk = 26`, `targetSdk = 35`)
- JDK 17+ (Android Studio JBR works seamlessly)

## Local Development Configuration (Mode A)
Copy `local.properties.example` to `local.properties`:
- `sdk.dir=...` pointing to your Android SDK
- `agribot.devBaseUrl=http://10.0.2.2:3001/` (Android Emulator) or `http://<YOUR_WIFI_IP>:3001/` (physical phone on same Wi-Fi)

Cleartext HTTP is permitted **only** in `debug` builds (`app/src/debug/res/xml/network_security_config.xml`). `release` builds strictly enforce HTTPS (`usesCleartextTraffic=false`).

## Build Commands
- Run unit tests:
  `./gradlew testDebugUnitTest`
- Build Debug APK:
  `./gradlew assembleDebug`
  Output: `app/build/outputs/apk/debug/app-debug.apk`
- Build Release APK (unsigned by default until keystore credentials are supplied):
  `./gradlew assembleRelease`
  Output: `app/build/outputs/apk/release/app-release-unsigned.apk`

## Signing a Production Release APK (Mode B)
Do **not** commit keystore passwords or JKS files into Git. Add a release `signingConfigs` block referencing environment variables or an untracked `keystore.properties` file, configure `agribot.prodBaseUrl=https://your-domain.com/`, and run `./gradlew assembleRelease`.
