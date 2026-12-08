# AgriBot Backend Integration Package

This directory contains ready-to-mount FastAPI and Express Gateway integration modules tailored specifically to the existing **Smart Pesticide and Fertilizer Management System** (`backend/` and `gateway/`), kept separate here so existing application files remain untouched until you choose to mount them.

## Files Included

- `api-contract.md` — Complete HTTP/JSON endpoint specification consumed by `AgriBotApiService.kt`.
- `alert-schema.json` — Formal JSON Schema for validating mobile agricultural alerts across all alert categories and 4 languages (`kn`, `en`, `hi`, `te`).
- `integration-examples/fastapi/mobile_router.py` — Complete FastAPI `/internal/mobile` router (authentication reusing `db.users` & `db.farmers`, multi-device FCM registration, alert retrieval, delivery tracking, acknowledgment, language preference sync, and backend-configured support phone numbers).
- `integration-examples/fastapi/fcm_dispatcher.py` — Modular Firebase Admin SDK dispatcher and alert validation service with idempotent alert creation and safe dev-mode behavior when FCM credentials are absent.
- `integration-examples/fastapi/mongodb_indexes.py` — MongoDB index definitions for `mobile_devices`, `mobile_alerts`, and `mobile_config`.
- `integration-examples/gateway/mobileRoutes.js` — Express Gateway routes (`/api/mobile/*`) forwarding through `forwardToFastAPI` + `authLimiter`.

## How to Mount Into Existing Backend & Gateway

1. **Copy FastAPI modules into `backend/app/`:**
   - Copy `integration-examples/fastapi/mobile_router.py` -> `backend/app/api/routers/mobile.py`
   - Copy `integration-examples/fastapi/fcm_dispatcher.py` -> `backend/app/services/mobile_alert_service.py`
2. **Mount router in `backend/app/main.py`:**
   ```python
   from app.api.routers import mobile
   app.include_router(mobile.router, prefix=f"{prefix}/mobile", tags=["Mobile AgriBot"])
   ```
3. **Add MongoDB indexes in `backend/app/core/database.py` (`init_indexes`):**
   - Call `await ensure_mobile_indexes(db)` from `mongodb_indexes.py`.
4. **Configure environment variables in `backend/.env`:**
   ```env
   AGRIBOT_CUSTOMER_CARE_PHONE=+918000000000
   AGRIBOT_IMMEDIATE_ASSISTANCE_PHONE=+918000000001
   AGRIBOT_CRITICAL_REPEAT_MINUTES=2
   AGRIBOT_WARNING_REPEAT_MINUTES=5
   AGRIBOT_ADVISORY_REMINDER_MINUTES=15
   FIREBASE_CREDENTIALS_PATH=
   ```
5. **Mount Express routes in `gateway/src/routes/api.js`:**
   ```javascript
   const mobileRoutes = require('./mobileRoutes');
   router.use('/mobile', mobileRoutes);
   ```
   Also ensure `POST /api/auth/refresh` (already present in `gateway/src/routes/api.js`) remains enabled for automatic JWT refresh on Android.
