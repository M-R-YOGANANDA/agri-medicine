# AgriBot App Flow

1. **First Launch / Logged Out:**
   - Displays **only** `LoginScreen`.
   - Farmer selects preferred language (`ಕನ್ನಡ`, `English`, `हिन्दी`, `తెలుగు`) using native-script buttons.
   - Farmer enters existing web account email/phone and password.
   - App authenticates via `POST /api/mobile/login`, saves encrypted tokens + language, fetches `GET /api/mobile/config`, and registers FCM token (when Firebase is configured).
2. **Subsequent Launches (Session Persisted):**
   - Bypasses `LoginScreen` immediately into `AlertDashboardScreen`.
   - Displays saved alerts immediately (including offline), triggers background sync (`SyncAlertsAndAcksWorker`), flushes pending acknowledgments, and restores active reminders.
3. **Alert Lifecycle:**
   - Receive (`FCM` or `GET /api/mobile/alerts`) -> Deduplicate -> Display localized notification -> Speak once in selected language -> Repeat on backend-configured interval (`2m` Critical / `5m` Warning / `15m` Advisory) via WorkManager -> Stop immediately when farmer taps **I Heard / ಕೇಳಿದೆ / सुन लिया / విన్నాను**, or when alert expires/cancels.
4. **Support Calls:**
   - Pinned bottom bar displays backend-supplied **Customer Care** and **Immediate Assistance** phone numbers, opening Android's native dialer (`Intent.ACTION_DIAL`).
