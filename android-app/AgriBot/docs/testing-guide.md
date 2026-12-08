# AgriBot Testing Guide

Automated JVM tests in `app/src/test/java/com/agribot/` and instrumented tests in `app/src/androidTest/java/com/agribot/` cover:
1. Successful & invalid farmer login (`MockWebServer` + `AuthRepository`)
2. Session persistence & logout token cleanup (`AgriBotLocalStore` + `SecretCipher`)
3. Four-language persistence & localized copy/voice resolution (`kn`, `en`, `hi`, `te`) across all alert types
4. Alert type mapping across all 16+ agricultural alert categories & semantic colors (`RED`, `ORANGE`, `GREEN`, `BLUE`)
5. FCM payload parsing (`AgriBotMessagingService.parseDataMap`) & multi-device token registration
6. Duplicate alert prevention (idempotency by `alert_id`)
7. Priority queue ordering (`CRITICAL` before `WARNING`/`ADVISORY`), voice playback, repeated scheduling (`AlertScheduler`), immediate stop on acknowledgment, expiration & cancellation guards
8. Offline alert persistence, queued offline acknowledgments & connectivity recovery sync
9. TTS missing voice language detection (`TtsLanguageAvailability.MissingVoiceData`)
10. Expired JWT access token refresh & clean `SessionExpired` handling (`TokenAuthenticator`)
11. Compose UI rendering for `LoginScreen`, `AlertDashboardScreen`, all alert cards, and Customer Care / Immediate Assistance dialer actions.

Run all JVM tests:
```bash
./gradlew testDebugUnitTest
```
