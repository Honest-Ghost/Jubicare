# BUSINESS RULES (generated)

Compiled by `pnpm handoff:rules` from the `RULE:` comments of the mock services. Each rule is executable in the mock — port the function, keep the behaviour.
State machines: see `docs/01_PRODUCT_SPEC.md §3`. Scope resolution order and derived values: `docs/03_DATA_MODEL.md §0, §2`.

## activity.service

- **visibleActivities** — ADMIN sees SUBMITTED activities only; a COUNSELLOR sees their own, drafts included. _(`src/mock-backend/services/activity.service.ts`)_
- **createActivity** — The activity date is today; status DRAFT keeps it private, SUBMITTED publishes it to AD-15. _(`src/mock-backend/services/activity.service.ts`)_
- **updateActivity** — Only the author can edit, and only while the activity is a DRAFT. _(`src/mock-backend/services/activity.service.ts`)_

## appointment-builders

- **newAppointmentRow** — a new appointment starts PENDING with delivery NONE; paid amount only kept when PAID. _(`src/mock-backend/services/appointment-builders.ts`)_

## appointment.service

- **assertAssignableDoctor** — A doctor can be assigned only if ACTIVE and their scope overlaps the appointment's village. _(`src/mock-backend/services/appointment.service.ts`)_
- **createAppointment** — Booking creates an appointment in the patient's geography. With a doctor it starts ASSIGNED + PENDING; without one it is NOT_ASSIGNED. Paid fees require an amount. _(`src/mock-backend/services/appointment.service.ts`)_

## attendance.service

- **upsertTodayLog** — Saving attendance upserts today's log (editing allowed today); total run is computed server-side. _(`src/mock-backend/services/attendance.service.ts`)_
- **upsertDeviceReport** — One device report per counsellor per day; resubmitting today overwrites it. _(`src/mock-backend/services/attendance.service.ts`)_

## auth.service

- **consumeCaptcha** — A captcha is valid once, before expiry, case-insensitively. It is burned on any attempt. _(`src/mock-backend/services/auth.service.ts`)_
- **assertNotThrottled** — 5 attempts per 15 minutes per username → RATE_LIMITED (real API: per IP + username). _(`src/mock-backend/services/auth.service.ts`)_
- **recordFailure** — 10 consecutive failures lock the account for 15 minutes. _(`src/mock-backend/services/auth.service.ts`)_
- **refresh** — Refresh rotates the token: the presented one is revoked and a new pair is issued. _(`src/mock-backend/services/auth.service.ts`)_

## case.service

- **caseSummary** — Counsellor — totalAssigned = assigned appointments in scope, split into attended + notAttended. Doctor — pending and attended counts of their own cases. _(`src/mock-backend/services/case.service.ts`)_
- **visibleCase** — Case visibility — doctor: own cases only; counsellor/pharmacist: cases in village scope; admin: partner. Anything else is NOT_FOUND (doctor A cannot read doctor B's case). _(`src/mock-backend/services/case.service.ts`)_
- **submitCase** — Submit (own, PENDING case only) records vitals, diseases (≥1), prescription lines and remarks in one transaction, sets ATTENDED + attendedAt, and delivery PENDING / NOT_REQUIRED. _(`src/mock-backend/services/case.service.ts`)_

## dashboard-charts.service

- **lastSevenDays** — Last 7 days ends at `toDate` (or today); grouped Male/Female appointment counts per date. _(`src/mock-backend/services/dashboard-charts.service.ts`)_

## dashboard-scope

- **pregnantInScope** — Pregnant Women counts active records registered in the date range, in the filtered geography. _(`src/mock-backend/services/dashboard-scope.ts`)_

## dashboard.service

- **snapshot** — Today's snapshot — distinct villages, distinct doctors and appointments dated today. _(`src/mock-backend/services/dashboard.service.ts`)_
- **dashboardSummary** — MMU = active counsellors in the filtered geography [A-03]; Appointments, Camp Activity and Pregnant Women respect the date range. _(`src/mock-backend/services/dashboard.service.ts`)_

## dispensing.service

- **dispensingSummary** — Medicine to be Delivered = cases in scope with deliveryStatus PENDING (01 §3.2). _(`src/mock-backend/services/dispensing.service.ts`)_
- **deliver** — Delivery (pharmacist, case in village access, delivery PENDING) sets DELIVERED, pharmacistId and deliveredAt, and decrements own stock per line (floor 0, warn on shortfall) in one transaction. A repeated call returns INVALID_STATE. _(`src/mock-backend/services/dispensing.service.ts`)_
- **setStock** — The pharmacist sets an absolute quantity (≥ 0) for one medicine (upsert). _(`src/mock-backend/services/dispensing.service.ts`)_

## family.service

- **registerFamily** — Family registration creates the family and the head of household as patient member #1 in one transaction. The unique code root must be unique per partner (409 CONFLICT). Geography is derived from the village (never trusted from the client). _(`src/mock-backend/services/family.service.ts`)_

## files

- **claimAttachments** — Photos referenced by a record must exist, belong to the partner and be uploaded by the caller. _(`src/mock-backend/services/files.ts`)_

## master.service

- **assertUniqueName** — Names are unique within their parent (state name globally, district per state, …) → 409. _(`src/mock-backend/services/master.service.ts`)_
- **masterOptions** — Location options for non-admin callers are restricted to their scope. _(`src/mock-backend/services/master.service.ts`)_

## medicine-request.service

- **createRequest** — A new request starts REQUESTED with code `{DIST3}{1000+id}` and one history row. _(`src/mock-backend/services/medicine-request.service.ts`)_

## patient.service

- **withNationalIds** — National id is decrypted only for AD-24 rows being returned, for ADMIN, and never logged (A-07). _(`src/mock-backend/services/patient.service.ts`)_

## pregnant.service

- **latestCallOutcome** — Call status = outcome of the latest call for the record (NOT_CALLED when none). _(`src/mock-backend/services/pregnant.service.ts`)_

## queries

- **appointmentsInScope** — Appointment visibility — ADMIN: whole partner; DOCTOR: only appointments assigned to them (within scope); COUNSELLOR and PHARMACIST: appointments in their village scope. _(`src/mock-backend/services/queries.ts`)_
- **latestByPatient** — The latest case of a patient is the appointment with the greatest (date, id). _(`src/mock-backend/services/queries.ts`)_

## rules/age-rules

- **effectiveAge** — Display age = stored age in years, or computed from the date of birth. _(`src/mock-backend/services/rules/age-rules.ts`)_
- **ageBandLabel** — Age chart bands are 0–17, 18–24, 25–34, 35–44, 45–54, 55–64, 65+. _(`src/mock-backend/services/rules/age-rules.ts`)_

## rules/attendance-rules

- **totalRunKm** — Total run (km) = MMU ending km − MMU starting km, computed server-side. _(`src/mock-backend/services/rules/attendance-rules.ts`)_
- **attendanceState** — Pending Attendance = PENDING when the counsellor has no log for today (Asia/Kolkata), else DONE. _(`src/mock-backend/services/rules/attendance-rules.ts`)_

## rules/case-rules

- **assignmentOf** — An appointment is ASSIGNED when it has a doctor, otherwise NOT_ASSIGNED. _(`src/mock-backend/services/rules/case-rules.ts`)_
- **assertAssignable** — A doctor can be (re)assigned only while the case is still PENDING. _(`src/mock-backend/services/rules/case-rules.ts`)_
- **assertSubmittable** — Only the assigned doctor can submit, and only once. An ATTENDED case is immutable; a repeated submit returns INVALID_STATE and never double-applies (04 §12). _(`src/mock-backend/services/rules/case-rules.ts`)_
- **deliveryStatusOnSubmit** — On submit the case becomes ATTENDED. Delivery status becomes PENDING when the prescription has at least one line, otherwise NOT_REQUIRED. _(`src/mock-backend/services/rules/case-rules.ts`)_
- **assertDeliverable** — Medicines can be delivered only for a case whose delivery status is PENDING. _(`src/mock-backend/services/rules/case-rules.ts`)_

## rules/codes

- **patientDisplayId** — The Patient ID shown in the UI is the patients row id followed by the partner short name in brackets, e.g. `1618001 (Medihelp)`. _(`src/mock-backend/services/rules/codes.ts`)_
- **medicineRequestCode** — Medicine request code = first three letters of the district name, upper-cased, followed by (1000 + request id), e.g. Chitradurga + id 1884 → `CHI2884`. Insert the request first, then set the code in the same transaction. _(`src/mock-backend/services/rules/codes.ts`)_
- **familyCodeRoot** — A family's code root is `{part1}-{part2}` (upper-cased); each member's Unique Code is `{codeRoot}-{memberNo}`; the head of household is member 1 [ASSUMPTION A-10]. _(`src/mock-backend/services/rules/codes.ts`)_

## rules/medicine-request-rules

- **assertTransitionAllowed** — Requests only move one step forward. ADMIN dispatches (REQUESTED → DISPATCHED); the requesting PHARMACIST confirms receipt (DISPATCHED → DELIVERED). Every change writes a history row. _(`src/mock-backend/services/rules/medicine-request-rules.ts`)_
- **revertTarget** — ADMIN may revert a request one step back (not below REQUESTED); history is written. _(`src/mock-backend/services/rules/medicine-request-rules.ts`)_

## rules/scope-rules

- **resolveScopeVillageIds** — a staff member's villages are, in order of precedence: 1) explicit village access; else 2) all villages of the blocks in block access; else 3) their own village; else 4) all villages of their own block; else 5) all villages of their own district. Every scoped query filters `village_id IN (scope)`. _(`src/mock-backend/services/rules/scope-rules.ts`)_

## rules/stock-rules

- **applyDelivery** — Delivering decrements the pharmacist's own stock row when it exists. Stock never goes below 0; delivering with insufficient stock is allowed (warn) and floors at 0. _(`src/mock-backend/services/rules/stock-rules.ts`)_

## staff-insights.service

- **appointmentsOf** — A staff member's appointments — doctor: assigned to them; counsellor: booked by them; pharmacist: in their village access. _(`src/mock-backend/services/staff-insights.service.ts`)_
- **isPendingFor** — Pending = assigned cases not yet attended (pharmacist: deliveries pending). _(`src/mock-backend/services/staff-insights.service.ts`)_
- **staffSummary** — Pending = cases not yet attended (pharmacist: deliveries pending); Today = appointments dated today. _(`src/mock-backend/services/staff-insights.service.ts`)_
- **doctorOptions** — The assignment dropdown lists ACTIVE doctors whose scope overlaps the caller's villages. _(`src/mock-backend/services/staff-insights.service.ts`)_

## staff.service

- **listStaff** — Doctor rows add patientCount = distinct patients with an appointment assigned to them. _(`src/mock-backend/services/staff.service.ts`)_
- **createStaff** — Creating staff creates the login user (unique username per partner) and profile together. _(`src/mock-backend/services/staff.service.ts`)_

## upload.service

- **assertImage** — Only JPEG/PNG/WebP ≤ 5 MB whose first bytes match the declared type are accepted. _(`src/mock-backend/services/upload.service.ts`)_
