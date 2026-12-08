# AgriBot Mobile API Contract

All endpoints are served through the Express API Gateway (`/api/...`) forwarding to FastAPI (`/internal/...`).
Timestamps use ISO-8601 UTC. Protected routes require `Authorization: Bearer <access_token>`.

## 1. `POST /api/mobile/login`
Authenticates an existing `farmer` user from `db.users` using Argon2 password verification and optionally registers their device/language.

**Request:**
```json
{
  "username": "farmer@agri.local",
  "password": "Farmer@123456",
  "preferred_language": "kn",
  "device_id": "AGB-550e8400-e29b-41d4-a716-446655440000",
  "fcm_token": "optional-fcm-token"
}
```
Note: `username` accepts either the farmer's registered `email` or `phone`.

**Response (200):**
```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer",
  "user_id": "67...",
  "farmer_id": "FMR-...",
  "full_name": "Ramesh Nayak",
  "preferred_language": "kn",
  "role": "farmer"
}
```

## 2. `POST /api/auth/refresh` (Existing Endpoint)
Refreshes an expired access token using the stored refresh token.

## 3. `GET /api/mobile/profile`
Returns the authenticated farmer's profile (`user_id`, `farmer_id`, `full_name`, `phone`, `email`, `preferred_language`, `verification_status`).

## 4. `POST /api/mobile/device/register`
Registers or updates an Android device for multi-device push delivery under the authenticated farmer.

## 5. `POST /api/mobile/device/update-token`
Updates the FCM token for an existing `device_id` on token rotation (`onNewToken`).

## 6. `POST /api/mobile/device/update-language`
Updates the farmer's preferred language (`kn`, `en`, `hi`, `te`) in `db.farmers` and `db.mobile_devices`.

## 7. `GET /api/mobile/alerts` and `GET /api/mobile/alerts/active`
Returns alerts belonging **only** to the authenticated farmer.
- `GET /api/mobile/alerts` returns all non-cancelled/recent alerts for dashboard display and offline sync.
- `GET /api/mobile/alerts/active` returns only `status == "ACTIVE"` and non-expired alerts.

## 8. `POST /api/mobile/alerts/{alert_id}/delivered`
Records FCM delivery receipt (`delivery_status = "DELIVERED"`, `delivered_at`) without marking `acknowledged = true`.

## 9. `POST /api/mobile/alerts/{alert_id}/acknowledge`
Records farmer acknowledgment (`acknowledged = true`, `status = "ACKNOWLEDGED"`, `delivery_status = "ACKNOWLEDGED"`, `acknowledged_at`, `ack_source`), writes an audit log entry, and stops future backend push retries.

## 10. `GET /api/mobile/config`
Returns backend-configured phone numbers and repeat cadence configuration:
```json
{
  "customer_care_phone": "+918000000000",
  "immediate_assistance_phone": "+918000000001",
  "critical_repeat_minutes": 2,
  "warning_repeat_minutes": 5,
  "advisory_reminder_minutes": 15,
  "server_time_utc": "2026-12-07T10:30:00+00:00"
}
```
If support numbers are not set in backend environment/DB, returns `null` rather than inventing numbers.
