# Firebase Cloud Messaging Setup Guide for AgriBot

AgriBot compiles and runs **without** `google-services.json` by detecting Firebase availability dynamically (`BuildConfig.FIREBASE_CONFIGURED` and `FirebaseApp.getApps`). Production FCM push delivery is disabled until you add a real `google-services.json`.

## Steps to Enable Live FCM Push Notifications

1. Open [Firebase Console](https://console.firebase.google.com/) and create or select your project.
2. Add an Android App with **Android package name**: `com.agribot`.
3. Download **`google-services.json`** and place it at:
   `android-app/AgriBot/app/google-services.json`
   *(See `app/google-services.json.example` for reference; never commit real private keys publicly if restricted.)*
4. Enable **Firebase Cloud Messaging API (V1)** in Google Cloud / Firebase Project Settings -> Service accounts -> Generate new private key JSON for your FastAPI backend.
5. Set `FIREBASE_CREDENTIALS_PATH=/path/to/service-account.json` in `backend/.env`.
6. Rebuild the APK:
   ```bash
   ./gradlew assembleDebug
   ```
   `app/build.gradle.kts` detects `app/google-services.json` automatically and applies `com.google.gms.google-services`.

## Local Development Notification Simulator (Without Firebase)

In `debug` builds when `google-services.json` is absent:
- `BuildConfig.ALLOW_LOCAL_SIMULATOR` is `true` (automatically `false` in `release` builds).
- The dashboard shows a compact debug-only `DEV SIMULATOR (FCM not configured)` strip to trigger local alerts through `AlertProcessor`, testing visual notifications, 4-language TTS, priority ordering, WorkManager repeats, and acknowledgment cancellation.
