# Database Schema Specification

The Smart Pesticide and Fertilizer Management System utilizes 29 structured collections to support the complete farm-to-table lifecycle.

---

## 1. Identity, Users & Authorization

### `users`
- `_id`: ObjectId
- `email`: String (Unique index)
- `hashed_password`: String (Argon2id format)
- `full_name`: String
- `phone`: String
- `role`: Enum ("farmer", "lab_personnel", "admin", "agricultural_staff", "shopkeeper")
- `account_status`: Enum ("active", "suspended", "pending_verification")
- `created_at`: ISODate
- `updated_at`: ISODate

### `roles` & `permissions`
- Role-based definitions and explicit operation grants.

### `audit_logs`
- `_id`: ObjectId
- `timestamp`: ISODate
- `actor_user_id`: String
- `actor_role`: String
- `action`: String (e.g. `AREA_CHANGE_APPROVED`, `HARVEST_CONFIRMED`)
- `entity_type`: String (`field`, `crop_cycle`, `lab_report`)
- `entity_id`: String
- `changes`: Object containing `before` and `after` snapshots
- `ip_address`: String

---

## 2. Land, Verification & Farms

### `farmers`
- `farmer_id`: String (e.g., `FRM-000001`)
- `user_id`: String (FK `users._id`)
- `verification_status`: Enum ("unverified", "pending", "verified", "rejected")
- `aadhaar_last4`: String
- `total_registered_acres`: Float
- `address`: Object (village, taluk, district, state, pincode)

### `farms`
- `farm_id`: String
- `farmer_id`: String
- `farm_name`: String
- `total_area`: Float
- `area_unit`: String ("acres", "hectares")
- `location_coordinates`: Object (`[lat, lng]`)

### `fields`
- `field_id`: String (e.g., `FLD-000001`)
- `farmer_id`: String
- `farm_id`: String
- `field_name`: String
- `gross_area`: Float
- `current_active_area`: Float
- `soil_type`: String ("Black Cotton", "Alluvial", "Red Sandy Loam")
- `irrigation_source`: String ("Borewell", "Canal", "Rainfed")
- `boundary_geojson`: Object / Polygon

### `land_documents` & `document_verifications`
- Stores legal land title records (e.g., 7/12 extract, RoR, Patta) with SHA-256 verification hashes and staff review audit stamps.

---

## 3. Crop Lifecycle & Failure Tracking

### `crop_cycles`
- `crop_cycle_id`: String (e.g., `CRP-000001`)
- `farmer_id`: String
- `field_id`: String
- `crop_name`: String
- `variety`: String
- `sowing_date`: ISODate
- `sown_area`: Float
- `current_active_area`: Float
- `status`: Enum ("planned", "sown", "growing", "harvest_ready", "harvested", "failed")
- `current_estimated_harvest_date`: ISODate
- `actual_harvest_date`: Optional ISODate

### `area_change_requests`
- `request_id`: String (e.g., `ACR-000001`)
- `crop_cycle_id`: String
- `field_id`: String
- `farmer_id`: String
- `previous_area`: Float
- `proposed_active_area`: Float
- `reported_failed_area`: Float
- `reason`: String (e.g., "Pest Infestation", "Unseasonal Hailstorm")
- `status`: Enum ("pending", "under_review", "approved", "rejected")
- `gps_observations`: Array of `{lat, lng, photo_path, timestamp}`
- `reviewed_by`: Optional String
- `reviewed_at`: Optional ISODate

### `field_inspections`
- On-site visit logs conducted by Agricultural Staff with geofenced proof.

---

## 4. Products, Label Registry & Sales

### `products`
- `product_id`: String (e.g., `PRD-000001`)
- `brand_name`: String
- `manufacturer`: String
- `category`: Enum ("pesticide", "fertilizer", "bio_stimulant", "fungicide")
- `cibrc_registration_number`: String (Official government registry ID)
- `active_ingredient`: String
- `formulation`: String (e.g., "EC", "SC", "WP", "Granule")

### `product_labels`
- `label_id`: String
- `product_id`: String
- `crop_name`: String
- `target_pest_disease`: String
- `recommended_dosage_per_acre`: Float
- `dosage_unit`: String ("ml/acre", "g/acre", "kg/acre")
- `pre_harvest_interval`: Integer (Safe waiting period in days)
- `maximum_applications_per_season`: Integer
- `verification_status`: "verified"

### `purchases`
- Tracks official purchases made from authorized agricultural shopkeepers:
  - `purchase_id`: String
  - `farmer_id`: String
  - `shop_id`: String
  - `product_id`: String
  - `batch_number`: String
  - `quantity`: Float
  - `invoice_date`: ISODate

### `applications` & `application_plans`
- Records actual chemical spray operations:
  - `application_id`: String
  - `crop_cycle_id`: String
  - `actual_treated_area`: Float (Validated against active area)
  - `actual_quantity`: Float (Validated against label dosage)
  - `actual_application_date`: ISODate
  - `weather_condition`: Object (`wind_speed_kmh`, `precipitation_risk`)

---

## 5. Quality Assurance & Lab Residue Testing

### `lab_requests` & `lab_samples`
- Requests submitted by farmers or agricultural officers for residue checks.
- Samples tagged with tamper-evident barcoded seals.

### `lab_reports`
- `report_id`: String (e.g., `REP-000001`)
- `sample_id`: String
- `crop_cycle_id`: String
- `tested_parameters`: Array of `{pesticide_name, detected_level_ppm, fssai_mrl_ppm, pass_fail}`
- `method_used`: String ("LC-MS/MS", "GC-MS/MS")
- `overall_result`: Enum ("PASS_MRL_COMPLIANT", "FAIL_EXCEEDS_MRL")
- `certified_by`: String (Lab Technical Director)
- `published_date`: ISODate

### `standards`
- Official FSSAI and Codex Alimentarius Maximum Residue Limits (MRLs).

---

## 6. Commerce & Buyer Traceability

### `crop_listings`
- `listing_id`: String (e.g., `LST-000001`)
- `crop_cycle_id`: String
- `farmer_id`: String
- `quantity_available`: Float
- `price_per_unit`: Float
- `harvest_date`: ISODate
- `traceability_badge`: Enum ("VERIFIED_CLEAN", "TESTED_LAB_COMPLIANT", "STANDARD")
- `public_status`: "active"

