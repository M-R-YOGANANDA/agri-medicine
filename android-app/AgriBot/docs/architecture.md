# AgriBot Architecture

AgriBot follows Clean MVVM + Repository architecture designed strictly as a lightweight alert companion to the **Smart Pesticide and Fertilizer Management System**:

- **UI Layer (`ui/`):** Jetpack Compose screens (`LoginScreen` and `AlertDashboardScreen`) with high-contrast color semantics (`RED`, `ORANGE`, `GREEN`, `BLUE`), >=64dp touch targets, and minimal farmer-accessible text.
- **Voice & Notification Layer (`voice/`, `notifications/`, `worker/`):**
  - `AgriBotMessagingService` handles background FCM payloads and token rotation.
  - `AlertProcessor` validates tenant ID (`farmerId`), deduplicates by `alertId`, tracks delivery separately from acknowledgment, displays localized notifications, enqueues speech in `AlertQueue` (`CRITICAL` > `WARNING` > `ADVISORY` > `INFO`), and schedules priority-based repeats via `WorkManager`.
  - `VoiceAlertManager` + `AndroidTextToSpeechManager` prevent speech overlap, halt immediately on acknowledgment, respect DND/audio settings, and detect missing TTS language packs.
- **Data & Offline Layer (`data/`, `core/`):**
  - `AgriBotApiService` (Retrofit + OkHttp + Kotlin Serialization) communicates with the Express API Gateway (`/api/mobile/*`).
  - `TokenAuthenticator` handles transparent JWT refresh (`POST /api/auth/refresh`) and clean session-expired notification.
  - `AgriBotLocalStore` (Jetpack DataStore + AES-256-GCM Keystore `KeystoreSecretCipher`) stores encrypted auth tokens, persisted farmer language, support configuration, cached alerts, and queued offline acknowledgments.
