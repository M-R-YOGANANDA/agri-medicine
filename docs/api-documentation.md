# API Specification

All frontend requests route through the Express Gateway at `http://localhost:3001/api`. The Gateway verifies incoming tokens and proxies requests downstream to FastAPI `http://localhost:8000/internal`.

---

## 1. Authentication & Session (`/auth`)

### `POST /api/auth/login`
- **Description:** Authenticates a user with email and password for a specified role.
- **Request Body:**
  ```json
  {
    "email": "farmer@agri.test",
    "password": "Farmer@123456",
    "role": "farmer"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "eyJhbGciOi...",
    "token_type": "bearer",
    "user": {
      "_id": "6724a1b...",
      "email": "farmer@agri.test",
      "full_name": "Ramesh Patil",
      "role": "farmer"
    }
  }
  ```

### `POST /api/auth/register`
- **Description:** Self-registration for farmers.
- **Request Body:**
  ```json
  {
    "email": "newfarmer@agri.test",
    "password": "SecurePassword123",
    "full_name": "Suresh Kumar",
    "phone": "+91 9876543210",
    "aadhaar_last4": "4421"
  }
  ```

### `POST /api/auth/refresh`
- **Description:** Generates a new access token using a valid refresh token.

---

## 2. Land & Fields (`/fields`)

### `GET /api/fields`
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "field_id": "FLD-000001",
        "field_name": "North Field - Plot A",
        "gross_area": 5.0,
        "current_active_area": 5.0,
        "soil_type": "Black Cotton",
        "irrigation_source": "Borewell"
      }
    ]
  }
  ```

### `POST /api/fields`
- **Role:** Farmer
- **Body:** `{ "field_name": "...", "gross_area": 4.5, "soil_type": "Alluvial" }`

---

## 3. Crop Cycles & Area Changes (`/crop-cycles` & `/area-changes`)

### `POST /api/crop-cycles`
- **Body:**
  ```json
  {
    "field_id": "FLD-000001",
    "crop_name": "Paddy",
    "variety": "Basmati 1121",
    "sown_area": 5.0,
    "sowing_date": "2026-06-15",
    "estimated_harvest_date": "2026-10-30"
  }
  ```

### `POST /api/area-changes`
- **Description:** Submits a partial or total crop failure report.
- **Validation:** `proposed_active_area + reported_failed_area == previous_area`
- **Body:**
  ```json
  {
    "field_id": "FLD-000001",
    "crop_cycle_id": "CRP-000001",
    "previous_area": 5.0,
    "proposed_active_area": 3.5,
    "reported_failed_area": 1.5,
    "area_unit": "acres",
    "reason": "Hailstorm waterlogging damage in lower quadrant",
    "gps_observations": [{"lat": 18.5204, "lng": 73.8567, "photo": "uploads/evidence.jpg"}]
  }
  ```

### `POST /api/area-changes/{request_id}/review`
- **Role:** Staff or Admin
- **Body:** `{ "decision": "approved", "reason": "Verified during on-site field inspection." }`

---

## 4. Pesticide/Fertilizer Applications (`/applications`)

### `POST /api/applications/plans`
- Validates the proposed product against verified CIB&RC label database.

### `POST /api/applications`
- **Description:** Logs chemical application on the field.
- **Rules:**
  - `actual_treated_area <= crop_cycle.current_active_area`
  - `actual_quantity <= actual_treated_area * label.recommended_dosage_per_acre`

---

## 5. Pre-Harvest Interval (PHI) & Harvest (`/harvest`)

### `POST /api/harvest/{crop_cycle_id}/harvest-date-change-requests`
- Automatically validates all applied pesticides against proposed harvest date.
- Emits explicit PHI violations if `proposed_date < application_date + phi_days`.

### `POST /api/harvest/{crop_cycle_id}/confirm`
- Finalizes harvest, releases verified crop lot for listing.

---

## 6. Laboratory Residue Testing (`/lab-reports`)

### `POST /api/lab-reports`
- **Role:** Laboratory Personnel
- **Body:**
  ```json
  {
    "crop_cycle_id": "CRP-000001",
    "sample_id": "SMP-000001",
    "method_used": "LC-MS/MS",
    "tested_parameters": [
      { "pesticide": "Chlorpyrifos", "detected_ppm": 0.01, "mrl_ppm": 0.05, "status": "PASS" }
    ],
    "overall_result": "PASS_MRL_COMPLIANT"
  }
  ```

---

## 7. Public Marketplace & Traceability (`/crop-listings/public`)

### `GET /api/crop-listings/public`
- **Authentication:** Unrestricted (Public)
- **Response:**
  - Complete list of market-ready crops with farmer name, village, harvest date, verified chemical application log, and lab certificate links.

