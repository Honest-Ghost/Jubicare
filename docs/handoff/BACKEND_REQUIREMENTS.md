# BACKEND REQUIREMENTS (PHP 8.2+ / MySQL 8 or MariaDB 10.6)

Non-negotiable requirements for the real API. Source: `02 §7.2`, `04` notes, behaviour of the mock (`src/mock-backend`). Each item is testable; the mock's contract tests (`src/mock-backend/contract.spec.ts`) show the expected outcome.

## 1. Contract
- Implement every operation in `openapi.yaml` (51 paths / 60 operations) under `/api/v1`, same paths, methods, envelopes and error codes. `HTTP_EXAMPLES.md` shows real responses.
- Success: `{ "data": … }` or `{ "data": [...], "meta": { page, pageSize, total, totalPages } }`. Error: `{ "error": { code, message, details?, requestId } }`.
- IDs are strings in JSON; dates `YYYY-MM-DD`; datetimes ISO-8601 UTC; "today" is computed in `Asia/Kolkata`.
- Lists: `page`, `pageSize` (default 25, max 100), `q`, filters as documented; `ORDER BY <key>, id`. `format=csv` returns the full filtered list as CSV (UTF-8 BOM, header row, cells starting `= + - @` prefixed with `'`).
- Request bodies are validated strictly (unknown fields rejected) → `422 VALIDATION_ERROR` with `details[{field,message}]`.

## 2. Authentication & sessions
- Login: username + password + server captcha. Captcha answer stored **hashed**, TTL 2 min, single use, burned on any attempt.
- One generic failure message for every login failure: `Invalid credentials or captcha` (never reveal which field was wrong).
- Rate limit: 5 failed attempts / 15 min per **IP + username** (wrong captchas count) → `429 RATE_LIMITED`. 10 consecutive failures lock the account 15 min.
- Passwords: **Argon2id** (`password_hash($p, PASSWORD_ARGON2ID)`). The seed's hashes are placeholders — see onboarding.
- Access token: short-lived (≤ 15 min; the mock uses 5 min to exercise refresh), returned in JSON, never stored by the client outside memory.
- Refresh token: **HttpOnly; Secure; SameSite=Strict** cookie, path `/api/v1/auth`, 7 days, stored server-side as a hash, **rotated** on every refresh, revoked on logout and on password reset.
- `401 UNAUTHENTICATED` for missing/expired token (the client refreshes once and retries); `403 FORBIDDEN` for role violations.

## 3. Authorization & tenancy
- RBAC per `04 §11` — enforced on the server for every route (the UI guard is cosmetic).
- Every query adds `partner_id = :partnerFromToken`; never trust a client-supplied `partner_id`.
- Scope: resolve the caller's villages once per request with the order in `03 §0` (explicit village access → block access → own village → own block → own district) and add `village_id IN (:scope)`. Doctors additionally `doctor_id = :me`.
- Records outside scope return **404**, not 403 (do not leak existence).
- Mutations re-check ownership/state inside the transaction (`SELECT … FOR UPDATE`): case submit (own + PENDING), delivery (PENDING), medicine-request transitions (one step, role rules), activity edit (own DRAFT).

## 4. Data protection
- `patients.national_id_enc`: AES-256-GCM, key from environment (e.g. `NATIONAL_ID_KEY`), stored as `nonce(12) ‖ tag(16) ‖ ciphertext`. Decrypt **only** in `GET /reports/patients` for ADMIN; never log it. Keep `national_id_last4` for display. (The seed uses a published demo key, hex `6a75626963617265` × 4 — **dev only**, rotate before any real data.)
- Masking the full Aadhaar in AD-24 to last 4 digits is the recommended hardening (ASSUMPTIONS A-07, pending client sign-off).
- Logs: no secrets, tokens, passwords, national ids or full request bodies. Log `requestId`, user id, route, status, latency.

## 5. Uploads & files
- `POST /uploads` multipart: allow-list `image/jpeg|png|webp`, max 5 MB, verify magic bytes, re-encode/strip EXIF server-side, random storage key outside the web root.
- `GET /files/:id`: authenticated, partner-checked, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, cache private.

## 6. Transport & headers
- HTTPS only + HSTS. CORS allow-list = the web origin and the Capacitor origins (`https://localhost`, `capacitor://localhost`); credentials allowed only for those.
- Headers: `Content-Security-Policy` (no inline scripts; `img-src 'self' data: blob:`), `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `X-Content-Type-Options: nosniff`.
- Prepared statements only (PDO with emulation off); no string-built SQL.

## 7. Integrity & idempotency
- Case submit, delivery and medicine-request transitions are idempotent: a repeat returns `409 INVALID_STATE` and never double-applies (stock is decremented once).
- Delivery decrements the pharmacist's own stock per line inside the same transaction; stock floors at 0 and the response lists `stockWarnings`.
- Unique keys from the DDL (`uq_family_code`, one attendance/device report per counsellor per day, unique prescription line per medicine) map to `409 CONFLICT` with a field detail.
- Every medicine-request status change writes `medicine_request_history`.

## 8. Operations
- Timezone: DB and PHP in UTC; convert "today" with `Asia/Kolkata`.
- Health endpoint (outside `/api/v1`) for monitoring; structured JSON logs; daily DB backups.
- Run the contract checklist in `PHP_BACKEND_ONBOARDING.md §5` before switching the app's `apiBaseUrl`.
