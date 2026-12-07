# Security & Compliance Specification

## 1. Authentication & Cryptography

### Argon2id Password Hashing
All passwords are encrypted before persistence using Argon2id with recommended RFC 9106 memory and iteration parameters:
- `time_cost = 2`
- `memory_cost = 65536 KB` (64 MB)
- `parallelism = 2`
- `hash_len = 32`
- `salt_len = 16`

### JWT Tokens
- **Access Tokens:** Signed with HMAC-SHA256 (`HS256`) and expire in 30 minutes.
- **Refresh Tokens:** Stored securely and expire in 7 days.
- **Token Invalidation:** Token payload strictly binds subject identity (`sub`), role, and type (`access` vs `refresh`).

---

## 2. API Gateway Protection & Network Boundaries

- **Upstream Verification:** FastAPI endpoints accept requests only when accompanied by a matching `x-internal-secret` header, ensuring public traffic cannot bypass the Express Gateway.
- **Rate Limiting:** Express API Gateway implements memory-based window throttling (1,000 requests per 15 minutes per IP).
- **Helmet Headers:** Automated security headers including `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and strict Referrer policies.
- **CORS:** Only explicitly whitelisted origins (`http://localhost:5173` and `http://localhost:3001`) are allowed to communicate across tiers.

---

## 3. Role-Based Access Control (RBAC)

The system maintains 5 strictly partitioned user roles:
1. **Farmer (`farmer`):**
   - Can manage their own fields, crop cycles, purchase logs, and application plans.
   - Forbidden from approving area changes, authoring official lab certificates, or editing CIB&RC product registries.
2. **Laboratory Personnel (`lab_personnel`):**
   - Can view assigned sample batches, log LC-MS/MS testing values, and publish accredited residue certificates.
3. **Administrator (`admin`):**
   - Full governance over user statuses, land verification approvals, product catalog registrations, and audit trail inspection.
4. **Agricultural Staff (`agricultural_staff`):**
   - Field inspections, crop failure on-site damage assessment, technical guidance.
5. **Shopkeeper (`shopkeeper`):**
   - Authorized dealer inventory management and farmer invoice generation.

---

## 4. Agricultural Traceability & Data Integrity Rules

1. **Active Cultivated Area:**
   - Calculation formula: `Permissible Dosage = Active Area × Label Rate`.
   - Prevents farmers or sellers from claiming gross field dosage when part of a plot has been damaged or retired.
2. **Area Balance Conservation:**
   - Every area change request requires:
     $$\text{Proposed Active Area} + \text{Reported Failed Area} = \text{Previous Area} \pm 0.01$$
3. **Pre-Harvest Interval (PHI) Lock:**
   - The system checks every chemical application logged on the crop cycle.
   - If an application was made on date $T_{app}$ with label PHI $D_{phi}$, harvest cannot be finalized before $T_{app} + D_{phi}$.
4. **Immutable Audit Trail:**
   - Every verification, approval, dosage submission, and certificate generation is recorded with actor ID, timestamp, and field diffs into the `audit_logs` collection.

