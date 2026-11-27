# 04 — API CONTRACT (`/api/v1`)

**Single source of truth:** Zod schemas in `src/contracts/schemas/*` (naming `<Resource><Action>Schema`, e.g. `AppointmentCreateSchema`, `CaseSubmitSchema`). `pnpm contracts:openapi` generates `docs/handoff/openapi.yaml` from them. This document is the human-readable index; if it and the schemas disagree, fix both in the same change.

**Implementations:** (1) prototype → the in-app mock backend (`02 §3`); (2) later → PHP + MySQL. Both must honour exactly what is below.

Roles: **A**=ADMIN, **C**=COUNSELLOR, **D**=DOCTOR, **P**=PHARMACIST. "scoped" = filtered by partner + caller's village scope (`03 §0`).

**IDs are strings in JSON.** Dates `YYYY-MM-DD`; datetimes ISO-8601 UTC.
**Envelope** — success `{ "data": …, "meta"?: { page, pageSize, total, totalPages } }`; error `{ "error": { "code", "message", "details"?, "requestId" } }` (`details` = `[{ field, message }]` for validation).
**Error codes / HTTP:** `VALIDATION_ERROR` 422 · `UNAUTHENTICATED` 401 · `FORBIDDEN` 403 · `NOT_FOUND` 404 · `CONFLICT` 409 · `INVALID_STATE` 409 · `CAPTCHA_INVALID` 400 · `RATE_LIMITED` 429 · `INTERNAL` 500.
**List params (all list endpoints):** `page` (1-based), `pageSize` (default 25, max 100), `q`, `sort` (e.g. `-createdAt`), endpoint-specific filters, `format=csv` where marked (returns a file; ignores paging).

---

## 1. Auth
| Method & path | Roles | Notes |
|---|---|---|
| `GET /auth/captcha` | public | → `{ captchaId, image }` (SVG data-URI, 4 chars); answer stored hashed, TTL 2 min, single use |
| `POST /auth/login` | public | `{ username, password, captchaId, captchaText }` → `{ accessToken, expiresIn, user:{ id, role, name, staffId? } }` + refresh cookie. Errors: `CAPTCHA_INVALID`, generic `UNAUTHENTICATED` ("Invalid credentials or captcha"), `RATE_LIMITED` |
| `POST /auth/refresh` | cookie | rotates refresh token → new `accessToken` |
| `POST /auth/logout` | any | revokes refresh token |
| `GET /auth/me` | any | `{ user, partner:{ name, shortName, legalName, logoUrl, techPartnerName, primaryColor }, sponsors:[{ name, logoUrl, tagline }], scope:{ districtIds[], blockIds[], villageIds[] } }` |

## 2. Master data — `:entity` ∈ `states|districts|blocks|villages|diseases|symptoms|medicines`
| Method & path | Roles | Notes |
|---|---|---|
| `GET /master/:entity` | A | paginated; filters `q`, `stateId`, `districtId`, `blockId`; `format=csv`. Rows include parent names (`stateName`, `districtName`, `blockName`) |
| `POST /master/:entity` | A | state `{name}` · district `{stateId,name}` · block `{districtId,name}` · village `{blockId,name}` · disease/symptom/medicine `{name}`. Parent ids derived server-side. 409 on duplicate |
| `PATCH /master/:entity/:id` | A | partial |
| `GET /master/options/:entity` | all | unpaginated `[{ id, name }]` for dropdowns; filters `stateId, districtId, blockId`; `q` (limit 50) for searchable selects; location options restricted to the caller's scope for non-admin |
| `GET /master/bundle` | all | offline download: states, districts, blocks, villages (caller scope), diseases, symptoms, medicines, static option lists |
No DELETE endpoints.

## 3. Staff — `:role` ∈ `doctors|counsellors|pharmacists`
| Method & path | Roles | Notes |
|---|---|---|
| `GET /staff/:role` | A | filters `stateId, districtId, q, status`; doctor rows add `patientCount`; `format=csv` |
| `POST /staff/:role` | A | creates user + profile: `fullName*, contactNo*, registrationNo*(doctor), applicable, stateId*, districtId*, blockId?, villageId?, degree?(doctor), address?, description?, status, profileImageId?, signatureImageId?(doctor/counsellor), blockAccessIds[]* & villageAccessIds[]*(pharmacist), username*, password*` |
| `GET /staff/:role/:id` | A | detail (never password hash) |
| `PATCH /staff/:role/:id` | A | partial (no username/password) |
| `POST /staff/:role/:id/reset-password` | A | `{ newPassword }` (the 🔒 action) |
| `GET /staff/:role/:id/summary` | A | `{ profile, totalAppointments, pendingCases, todayCases, lastSyncedAt }` (AD-07/AD-13) |
| `GET /staff/:role/:id/patients` | A | paginated; `?pending=true` → pending cases (name, location, BP); counsellor → patients they registered |
| `GET /staff/doctors/options` | A,C | active doctors in scope (assignment dropdown) |

## 4. Families & patients
| Method & path | Roles | Notes |
|---|---|---|
| `POST /families` | C | CO-03: `headName, gender, ageYears?/ageMonths?/dob?, employment, income, contactNo, codePart1, codePart2, memberNo(=1), totalMembers, blockId, villageId, stateId, districtId` + optional `nationalId, heightCm, weightKg, bloodGroup, category, isPwd, pinCode, address` → creates Family + head Patient; `CONFLICT` if code exists |
| `GET /families` | C | scoped; `q` (head, contact, code) |
| `GET /patients` | A,C,D,P | scoped; filters `stateId, districtId, blockId, villageId, q, fromDate, toDate`; row includes latest-appointment symptoms/disease/medicine, `addedBy`; `format=csv` (A) |
| `GET /patients/lookup` | C | `?contact=` / `?code=` / `?q=` → candidates (online search for CO-05/CO-06) |
| `GET /patients/:id` | A,C,D,P | profile + `latestCase` (counsellor/doctor/pharmacist names, symptoms, diseases, medicines, vitals) |
| `GET /patients/:id/history` | A,D | previous appointments: date, symptoms, diseases, medicines, remarks |
| `GET /patients/:id/opd-card` | A | patient, latest case, doctor (+ signature URL), partner |
| `GET /reports/patients` | A | AD-24; includes `nationalId` (decrypted) — **only endpoint that returns it**; filters `stateId, districtId, blockId, fromDate, toDate`; `format=csv` |

## 5. Appointments & cases
| Method & path | Roles | Notes |
|---|---|---|
| `POST /appointments` | C | `{ patient: { existingPatientId } \| { name, gender, ageYears?, ageMonths?, dob?, contactNo?, codePart1?, codePart2?, memberNo?, blockId, villageId }, symptomIds[], vitals?{ bpLow, bpHigh, sugarMgdl, temperatureF, spo2, pulseBpm, hemoglobin }, sendPrescription, appointmentDate, takingMedication?, feeType, paidAmount? (required if PAID), doctorId?, previousPrescriptionId?, patientRemarks? }` — at least `contactNo` **or** unique code required |
| `GET /appointments` | C | filters `assignment=ASSIGNED\|NOT_ASSIGNED`, `villageId`, `q`, `code`, `fromDate`, `toDate` |
| `GET /appointments/status-summary` | C | `{ assigned, notAssigned }` |
| `PATCH /appointments/:id/assign` | C | `{ doctorId }`; `INVALID_STATE` if already ATTENDED |
| `GET /cases/summary` | C,D | C: `{ totalAssigned, attended, notAttended }`; D: `{ pending, attended }` |
| `GET /cases/pending-by-district` | D | `[{ districtId, districtName, count }]` |
| `GET /cases` | D,C | filters `status=PENDING\|ATTENDED`, `districtId`, `villageId`, `q`; doctor sees only own |
| `GET /cases/:id` | D,C,A,P | full case (pharmacist: only cases in their village access; used by PH-03): patient, intake, vitals, symptoms, diseases, prescription, remarks, delivery |
| `POST /cases/:id/submit` | D | `{ vitals?{…}, diseaseIds[≥1], prescription:[{ medicineId, quantity≥1 }], doctorRemarks?, noMedicineConfirmed? }` → `ATTENDED`; sets `deliveryStatus` = `PENDING` (≥1 line) or `NOT_REQUIRED`; `INVALID_STATE` if already attended / not own case |

## 6. Dispensing & medicine supply
| Method & path | Roles | Notes |
|---|---|---|
| `GET /dispensing/summary` | P,C | `{ delivered, pending }` |
| `GET /dispensing` | P,C | `status=PENDING\|DELIVERED`, `q`; pharmacist scoped by village access |
| `POST /dispensing/:caseId/deliver` | P | → `DELIVERED`, sets `pharmacistId`, `deliveredAt`; decrements own stock (floor 0); `INVALID_STATE` unless PENDING |
| `GET /stock` | P | own stock incl. medicines with 0; `q` |
| `PUT /stock/:medicineId` | P | `{ quantity ≥ 0 }` upsert |
| `GET /medicine-requests` | A,P | `status`, `stateId`, `districtId`, `q`; response adds `counts:{ requested, dispatched, delivered }`; pharmacist sees own; `format=csv` (A) |
| `POST /medicine-requests` | P | `{ items:[{ medicineId, quantity }] }` → REQUESTED + code |
| `GET /medicine-requests/:id` | A,P | items + history |
| `POST /medicine-requests/:id/transition` | A,P | `{ to }` — A: REQUESTED→DISPATCHED; P: DISPATCHED→DELIVERED (own request) |
| `POST /medicine-requests/:id/revert` | A | one step back; history row written |

## 7. Field operations
| Method & path | Roles | Notes |
|---|---|---|
| `GET /attendance/today` | C | log or `null` |
| `PUT /attendance/today` | C | `{ doctorPresent, pharmacistPresent, driverPresent (≥1 true), districtId, villageId, totalCollection, mmuStartKm, mmuEndKm, photoIds[1..3] }`; `totalRunKm` computed server-side |
| `GET /activities` | A,C | A: SUBMITTED only, filters `stateId, districtId`, csv; C: own incl. drafts |
| `POST /activities` | C | `{ type, villageId, topic, totalMale, totalFemale, photoIds[1..3], status:'DRAFT'\|'SUBMITTED' }` (date = today) |
| `PATCH /activities/:id` | C | own + DRAFT only |
| `GET /device-reports/latest` | C | latest or null |
| `PUT /device-reports/today` | C | `{ bpMachine, sugarMachine, hemoglobinMachine, weightMachine }` upsert |
| `GET /device-reports/monthly` | C | `?month=YYYY-MM` → `{ rows:[{ reportDate, bpMachine,… }], summary:{ bpMachine:{WORKING:n,…}, … } }` |
| `GET /pregnant-women` | A | filters `stateId, districtId, q`; csv |

## 8. Dashboard (A)
All accept `stateId, districtId, blockId, fromDate, toDate` (the client resolves Today/Week/Month/Year presets into dates).
- `GET /dashboard/summary` → `{ states, districts, mmu, doctors, appointments, campActivities, pregnantWomen, snapshot:{ locations, doctors, patients, lastUpdated } }`
- `GET /dashboard/charts/:key`, `key ∈ gender | age | location | pregnant | pregnant-trimester | pregnant-call-status | disease | doctor | last-7-days` → `{ total, labels[], series:[{ name, data[] }] }`; `location` returns `{ total, rows:[{ location, count }] }`.

## 9. Home summaries
`GET /home/summary` (role-aware): C → `{ appointments, doctorToAddress, medicineToBeDelivered, attendance:'PENDING'|'DONE' }`; D → `{ pendingPatients, attendedCases }`; P → `{ pendingDelivery, delivered }`.

## 10. Uploads
| Method & path | Roles | Notes |
|---|---|---|
| `POST /uploads` | all auth | multipart `file` + `kind` → `{ id, url }`; MIME/magic/size validated |
| `GET /files/:id` | all auth | streams after partner check |

## 11. RBAC matrix (contract tests must assert)
| Endpoint group | A | C | D | P |
|---|:-:|:-:|:-:|:-:|
| master CRUD, staff CRUD, reports, dashboard, pregnant-women | ✔ | ✖ | ✖ | ✖ |
| master options & bundle, uploads, files, auth/me | ✔ | ✔ | ✔ | ✔ |
| families, appointments (create/assign/list), attendance, device reports, activities (write) | ✖ | ✔ | ✖ | ✖ |
| case submit | ✖ | ✖ | ✔ (own) | ✖ |
| deliver, stock, create medicine request | ✖ | ✖ | ✖ | ✔ |
| dispatch / revert medicine request | ✔ | ✖ | ✖ | ✖ |
Anything else returns `FORBIDDEN`.

## 12. Notes for the PHP + MySQL implementer
- Base the implementation on `docs/handoff/openapi.yaml`; the mock's `services/*` (+ `BUSINESS_RULES.md`) are the behavioural reference.
- **Pagination:** `LIMIT :pageSize OFFSET :offset` + a separate `COUNT(*)` with identical filters. Always ORDER BY a deterministic key (`id` as tiebreaker).
- **Scope in SQL:** resolve the caller's village id set once per request, then `AND village_id IN (…)` (or a temp join) on every scoped query. Doctors add `AND doctor_id = :me`.
- **Transactions:** case submit, deliver (+ stock decrement), medicine-request transitions/revert, family registration (family + head patient) each run in one transaction with `SELECT … FOR UPDATE` on the row being transitioned.
- **Idempotency of state changes:** repeated submit/deliver returns `INVALID_STATE`, never double-applies.
- **Timezone:** store UTC; compute "today" and Pending Attendance in `Asia/Kolkata`.
- **CSV:** stream rows, escape formula-leading characters, UTF-8 BOM.
- **Dashboard queries** are aggregates over `appointments` joined to `patients/staff/diseases`; add the indexes in `03` and measure with ≥ 50k appointments.
- **Files:** store outside web root; return `{ id, url }` where `url` is the authenticated `/files/:id` route.

## 13. Changes made during the prototype build (2026-11-27)
These are reflected in `src/contracts` and `docs/handoff/openapi.yaml`; see `docs/ASSUMPTIONS.md`.
| Ref | Change |
|---|---|
| A-32 | `GET /auth/me` adds `profile: { fullName, contactNo, address, degree, registrationNo, profileImageUrl } \| null` (field roles) for SH-03. |
| A-33 | New `GET /activities/:id` (COUNSELLOR own; ADMIN submitted only) to reopen a draft for `PATCH /activities/:id`. |
| A-34 | `GET /home/summary` and `GET /cases/summary` include a `role` discriminator field. |
| — | `GET /medicine-requests` returns the tab counts inside `meta.counts`. |
| — | `GET /staff/doctors/options` returns `{ id, name, registrationNo }`. |
| — | Partner/sponsor `logoUrl` values are static paths under `/brand/` (fits `VARCHAR(500)`). |
