# ASSUMPTIONS & DECISIONS LOG

Every ambiguity found while building the prototype, with the smallest reasonable interpretation chosen. Rows marked **Yes** under *Client?* need an answer from the client before the PHP build.

| ID | Screen/Area | Assumption | Why (what was unclear) | Owner | Client? |
|---|---|---|---|---|---|
| A-01 | DR-04/DR-05 | A case is read-only after submit; no edit endpoint. Re-submit returns `INVALID_STATE`. | Original only showed a read-only recap. | Orchestrator | Yes |
| A-02 | AD-17/PH-05 | Admin moves REQUESTED→DISPATCHED; pharmacist confirms DISPATCHED→DELIVERED on own requests; admin may revert one step (history row written). | Who triggers each transition was not visible. | Orchestrator | Yes |
| A-03 | AD-01 | Dashboard "MMU" tile = number of active COUNSELLOR staff in the filter scope. | Definition not visible. | Orchestrator | Yes |
| A-04 | AD-06 | "Applicable" options = Both / Web / Mobile, default Both. Stored only; no behaviour attached. | Meaning of "Applicable" unknown. | Orchestrator | Yes |
| A-05 | AD-06/09/12 | Username + initial password fields on staff create (required to create a login). Not editable afterwards; 🔒 resets password. | Login creation flow not visible. | Orchestrator | No |
| A-06 | AD-16 | Pregnant Women is a read-only list from data; no create UI. | Original creation flow not visible. | Orchestrator | Yes |
| A-07 | AD-24 | Patient Report shows the full Aadhaar number as in the original. It is encrypted at rest, returned only by `GET /reports/patients` to ADMIN, never logged. **Masking to last-4 is a recommended hardening — pending client sign-off.** | Original shows full number; privacy risk. | Orchestrator | Yes |
| A-08 | CO-01 | Home also shows Patient List, Family List and Camp List tiles (positions 7–9). | Original home scrolled; entry points not visible. | Orchestrator | Yes |
| A-09 | CO-02 | Tapping a family row opens a read-only family summary sheet (head, code, village, contact, members). | Behaviour not visible. | Orchestrator | No |
| A-10 | CO-03 | Unique Code = `[part1]-[part2]-[member#]`; part1/part2 are free alphanumeric (1–20 chars each), member# = 1 for head of household. Family `code_root` = `part1-part2`. QR scan fills part1/part2. | Structure of Unique Code not specified. | Orchestrator | Yes |
| A-11 | CO-03/07 §3 | Employment, Income and Activity-type option lists as in `07 §3`. | Lists not visible in original. | Orchestrator | Yes |
| A-12 | CO-05 | "Send Prescription" is stored as a boolean with no side-effect. | Meaning unknown. | Orchestrator | Yes |
| A-13 | CO-08 | Activity Type options = Health Education, Awareness Session, Screening Camp, Training, Other. | Options not visible. | Orchestrator | Yes |
| A-14 | CO-09 | Camp List = this counsellor's own activity records (drafts + submitted). | "Camp List vs Activities" unclear. | Orchestrator | Yes |
| A-15 | CO-13 | Checkup = search a registered patient (name / contact / unique code) → opens Fill Appointment prefilled. No new data model. | Smart Clinic → Checkup behaviour not provided. | Orchestrator | Yes |
| A-16 | CO-16 | Nutrition Growth is a placeholder page ("This module is being defined"). | Original screen not provided. | Orchestrator | Yes |
| A-17 | DR-04 | Submit requires ≥1 disease. Zero prescription lines allowed only when the doctor ticks "No medicine required" (`noMedicineConfirmed=true`). | Prescription marked `*` in original. | Orchestrator | Yes |
| A-18 | PH-01…PH-06 | Pharmacist screens are inferred from the admin pharmacist module, Pharmacist Case Status and Medicine Log. | Screens were not captured. | Orchestrator | Yes |
| A-19 | Pregnant women | How pregnant women are registered is unknown; records exist only in seed data. | Not visible in original. | Orchestrator | Yes |
| A-20 | CO-14 | "Doctor to Address Appointment" = all assigned appointments in the counsellor's scope (Attended + Not Attended). | From `01 §3.2`. | Orchestrator | No |
| A-21 | Stack | **Capacitor 8** instead of Capacitor 6: Capacitor 6 targets an Android API level below current Google Play requirements. Config + docs only; APK optional. | Approved by project owner on 2026-11-27. | Orchestrator | No |
| A-22 | Stack | **Angular 22.3** ("latest stable" at build time), zoneless change detection, Vitest (the CLI's default unit-test runner). | `02 §1` says latest stable. | Orchestrator | No |
| A-23 | Stack | `@lucide/angular` replaces `lucide-angular` (the latter is deprecated and does not support Angular 22). | Package deprecation. | Orchestrator | No |
| A-24 | Stack | Tailwind CSS v4 is configured CSS-first (`src/styles/tailwind.css` `@theme` block) instead of `tailwind.config.js` (v4 no longer uses a JS config by default). | Tailwind v4 change. | Orchestrator | No |
| A-25 | Mock DB | Dexie rows use camelCase fields and numeric auto-increment ids (mirroring `BIGINT`); ids are serialised to strings at the API boundary. Seed export converts to snake_case for MySQL. | `03` header vs `03 §4` disagree on casing/ID type inside the mock. | Orchestrator | No |
| A-26 | Partner select | Partner select on staff forms lists the single seeded partner; the server ignores client partner ids and derives `partner_id` from the token (`03 §0`). | Multi-partner admin flow not visible. | Orchestrator | No |
| A-27 | Auth (mock) | The mock stores the refresh token in `sessionStorage` (key `jubicare.mock.refresh`) to survive page reloads. **Prototype-only**: the real API uses an `HttpOnly; Secure; SameSite=Strict` cookie. Access token lives in memory only. | `02 §7.1`. | Orchestrator | No |
| A-28 | Login lockout (mock) | 5 failed attempts within 15 min → `RATE_LIMITED`; 10 consecutive failures → account locked for 15 min. | `02 §7.2` rate-limit rules mirrored in the mock. | Orchestrator | No |
| A-29 | AD-17 | Medicine request "User Name" column = requesting pharmacist's full name. | Column meaning inferred. | Orchestrator | No |
| A-30 | CO-06 | "Online Search" calls `GET /patients/lookup`; "Offline Search" queries the IndexedDB snapshot from Download Master Data. Results open the patient summary with a "Book appointment" action. | Result behaviour not visible. | Orchestrator | No |
| A-31 | Seed / scope | Counsellors cover their whole block via `staff_block_access` (counsellor1 → Talegaon, counsellor2 → Khed) so CO-05's "Village (filtered by block)" has choices. Doctors 1–2 are scoped by `block_id`; regional doctors by district. | 07 gives one village per counsellor; resolveScope would otherwise limit them to it. | Orchestrator | No |
| A-32 | SH-03 | `GET /auth/me` also returns `profile` (name, contact, address, degree, registration no., image) for field roles, because no other field-role endpoint exposes the caller's own profile. | SH-03 fields not covered by 04. | Orchestrator | No |
| A-33 | CO-08/CO-09 | Added `GET /activities/:id` (own activity for counsellors, submitted for admin) so a saved draft can be reopened and edited via `PATCH /activities/:id`. | 04 has PATCH but no single-read endpoint. | Orchestrator | No |
| A-34 | API shape | `GET /home/summary` and `GET /cases/summary` include a `role` discriminator field so clients can type-narrow the role-aware shape. | Readability / type safety; values unchanged. | Orchestrator | No |
| A-35 | Seed | Ten extra regional field teams (counsellor3–12, doctor4–13, pharmacist2–11, same demo password) give the rest of the geography appointments for dashboard charts. They are not part of the demo script. | 07 asks for ~900 appointments across many districts but names only 6 users. | Orchestrator | No |
