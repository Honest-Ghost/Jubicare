# 07 — SEED DATA, OPTION LISTS & QA

## 1. Seed data spec (synthetic only; deterministic via seeded RNG; versioned by `SEED_VERSION`)

**Tenant & branding:** Partner `Medihelp Foundation` (short `Medihelp`, legal `Jubilant Bhartia Foundation`, tech partner `Technology Partner`). Sponsor `New Holland Agriculture` with tagline `जान भी, शान भी!`. Logos are **generated text/SVG placeholders** (no real artwork). Everything comes from `partners`/`sponsors` rows so it can be re-branded.

**Geography:** 18 states — Assam, Bihar, Daman & Diu, Goa, Gujarat, Haryana, Jharkhand, Karnataka, Madhya Pradesh, Maharashtra, Telangana, Tamil Nadu, Uttar Pradesh, West Bengal, Rajasthan, Odisha, Punjab, Uttarakhand.
Districts/blocks/villages (≥ 25 districts, ≥ 40 blocks, ≥ 120 villages), including these real-looking clusters:
- **Maharashtra → district `Nira` → block `Khed` → villages `Kohinde`, `Vashire` (+4 more)** 
- **Maharashtra → district `Pune Talegaon` → block `Talegaon` → villages `Pusane` (+6 more)**
- Karnataka: `Bengaluru REC`, `Mysore REC`, `Chitradurga` · Telangana: `Hyderabad Catchment(BB)` · Gujarat: `Ahmedabad(BB)`, `Bharuch`, `Ankleshwar` · Uttar Pradesh: `Amroha`, `Bulandshahr`, `Muzaffarnagar` · West Bengal: `Hooghly`, `Asansol(BB)`, `Bolpur(BB)` · Tamil Nadu: `Chengalpattu` · Assam: `Gauwahati(BB)` — each with ≥ 1 block and ≥ 2 villages.

**Clinical masters:** ≥ 60 diseases (include `Musculoskeletal`, `Ortho`, `Cold And Cough`, `Fever`, `Routine Test`, `Diabetes`, `Hypertension`, `Fungal Infection`, `Acute abdomen`…), ≥ 60 symptoms (include `Leg Pain`, `Acidity`, `Throat pain`, `Fungal Infection`, `Body Pain`, `Cold`, `Cough`, `Headache`, `Loose Motion`, `Knee Pain`, `Joint Pain`, `Fever`, `Known Diabetic`…), ≥ 120 medicines (include `Oint betadine`, `Cap pantop dsr`, `Cap candiforce 200`, `Tab telma am 40`, `Tab metformin 1000 mg`, `Tab metformin+sitagliptin`, `Syrup sandryl`, `Tab mecofol od`, `Oint candid-v`…).

**Users & staff** (password = env `SEED_DEMO_PASSWORD`, default `Demo@1234`, **dev/demo only**):

| Username | Role | Profile |
|---|---|---|
| `admin` | ADMIN | Demo Admin |
| `counsellor1` | COUNSELLOR | Meera Patil — Maharashtra / Pune Talegaon / Talegaon / Pusane |
| `counsellor2` | COUNSELLOR | Sunil Pawar — Maharashtra / Nira / Khed / Kohinde |
| `doctor1` | DOCTOR | Dr. Rohan Joshi, MBBS, Reg 4545 — scope: Talegaon block |
| `doctor2` | DOCTOR | Dr. Neha Kulkarni, MBBS, Reg 7788 — scope: Khed block |
| `pharmacist1` | PHARMACIST | Pooja Shinde — block access: Talegaon + Khed; village access: all their villages; has stock rows |
Plus 1 inactive doctor (to prove Active/Inactive filtering and exclusion from assignment dropdown).

**Transactional volume** (dates spread over the last 60 days, heavier in the last 10; “today” must contain records so Today’s Snapshot is non-zero): ~35 families, ~600 patients (gender ≈ 50/50; ages across all bands, incl. children 0–17), ~900 appointments.
For `counsellor1` / `doctor1` / `pharmacist1` seed so the field home screens resemble the original: **≈172 assigned appointments, ≈121 attended + ≈51 pending (in Pune Talegaon)**, of which ~12 delivered and the rest pending delivery; ~2 not-assigned appointments for `counsellor1`. Exact numbers are free as long as they are **internally consistent** with the state machines.
Also: ~40 pregnant records (mixed trimesters, 0–3 calls each with varied outcomes), ~20 activities (mix DRAFT/SUBMITTED, with placeholder photos), 15 days of attendance logs per counsellor (with realistic km), 8 device reports across 2 months with mixed statuses, medicine requests in all three states (≈ 6 / 3 / 2) with items + history, stock rows (30 medicines) for `pharmacist1`.
Patient national IDs: **fake 12-digit numbers** (obviously synthetic), encrypted in the seed pipeline like production.
Realistic Indian names (mixed gender), 10-digit mobiles starting 6–9, shared family phone numbers.

## 2. Demo accounts quick reference
`admin / counsellor1 / counsellor2 / doctor1 / doctor2 / pharmacist1` — password from `SEED_DEMO_PASSWORD`. Captcha: in the mock, the SVG answer is also exposed to Playwright through `window.__TEST_CAPTCHA__` **only when `environment.e2e === true`** (never in a real build).

## 3. Option lists & validation constants (live in `src/contracts/options.ts|constants.ts`) — all **[ASSUMPTION]** unless noted
- **EMPLOYMENT:** Farmer, Agricultural Labour, Daily Wage Labour, Private Job, Government Job, Self Employed, Homemaker, Student, Unemployed, Other.
- **INCOME (monthly):** Below ₹5,000 · ₹5,000–10,000 · ₹10,000–20,000 · Above ₹20,000.
- **ACTIVITY_TYPES:** Health Education, Awareness Session, Screening Camp, Training, Other.
- **BLOOD_GROUPS:** A+, A−, B+, B−, AB+, AB−, O+, O−. **CATEGORY (from original):** General, N/A, OBC, SC, ST. **GENDER:** Male, Female, Other.
- **Validation:** mobile `^[6-9]\d{9}$`; Aadhaar `^\d{12}$`; pin `^\d{6}$`; age 0–120 years, months 0–11; height 30–250 cm; weight 1–300 kg; BP low 30–150 / high 60–260 (high > low); sugar 20–700 mg/dl; temperature 90–110 °F; SpO2 50–100 %; pulse 30–220 bpm; hemoglobin 3–20; fees amount 0–100000; km values ≥ 0 with end ≥ start; photos ≤ 3.
- **Session:** access token TTL 5 min in the mock (to exercise refresh), captcha TTL 2 min.

## 4. Test journeys (Playwright, 390×844 and 1440×900)

**J1 — Counsellor field day:** login `counsellor1` → Home tiles visible with counts → CO-03 register a family (required-field errors first, then success) → CO-05 book an appointment for that patient (by unique code), pay ₹50, assign `doctor1` → CO-06 *Assigned* count +1 → CO-07 save attendance (end < start rejected; photo required) → CO-10 submit devices → CO-08 save draft then submit an activity → CO-11 report shows today's submission → Home "Pending Attendance" = Done.
**J2 — Doctor case:** login `doctor1` → DR-01 pending count → DR-02 grouped by district → open the J1 case → previous history modal → edit vitals → select 2 diseases → add 2 prescription lines (duplicate medicine blocked) → submit (confirm) → DR-05 read-only recap → pending −1, attended +1; re-submit attempt returns friendly error.
**J3 — Pharmacist delivery:** login `pharmacist1` → PH-02 contains the J2 case → PH-03 mark delivered (confirm) → PH-06 counts updated → PH-04 stock decreased (never < 0) → PH-05 create a medicine request.
**J4 — Admin oversight:** login `admin` → AD-01 dashboard reflects new appointment/doctor/disease (use Today filter) → AD-02 search the patient → AD-03 profile shows latest case → AD-04 OPD card print view (assert `@media print` hides nav) → AD-17 dispatch the J3 request → counsellor/pharmacist views update → AD-22 add a disease → AD-06 add a doctor with credentials, then log in as that doctor (empty queue) → AD-24 CSV export downloads with BOM + header.
**Negative/security (A8 adds more):** wrong captcha; locked-out after repeated failures (mock mimics); forbidden route by role → 403 page; doctor cannot open another doctor's case (404/403 from API); no token in `localStorage/sessionStorage` (except documented mock session key); offline toggle uses cached search; raw error text never visible.

## 5. Acceptance checklist (A8 produces `docs/QA_REPORT.md` with every row ticked)

For **each** screen ID below: ☐ reachable from navigation ☐ data via API layer ☐ loading + empty + error states ☐ responsive at 390/768/1440 (no horizontal scroll, tables → cards on phone) ☐ keyboard/axe clean ☐ screenshots attached.

- **Shared:** SH-01, SH-02, SH-03, SH-04
- **Admin:** AD-01 … AD-24
- **Counsellor:** CO-01 … CO-16 (CO-13 and CO-16 per their assumptions)
- **Doctor:** DR-01 … DR-05
- **Pharmacist:** PH-01 … PH-06

**Global gates**
- ☐ `pnpm lint && pnpm typecheck && pnpm test && pnpm build` green; `pnpm e2e` green (J1–J4 on both viewports).
- ☐ Production build with `useMockBackend=false` compiles and the bundle has **no `mock-backend` code**.
- ☐ ESLint proves: no component imports `@mock/*`, no `any`, no file > 250 lines (report exceptions).
- ☐ Every endpoint in `04` is implemented by the mock and present in `openapi.yaml`; RBAC matrix (`04 §11`) and scope isolation covered by tests.
- ☐ Lighthouse mobile (prod build): performance ≥ 85, accessibility ≥ 95 on `/home` (counsellor) and `/admin/dashboard`.
- ☐ Security: no tokens in web storage; no `innerHTML` with data; national ID appears **only** on AD-24 and CSV of AD-24; no raw server errors; passwords never logged.
- ☐ CSV exports: BOM, header row, formula-injection escaped (`=cmd()` cell is prefixed).
- ☐ `docs/ASSUMPTIONS.md` complete; `docs/handoff/*` complete; `README.md` ≤ 10 setup lines.
- ☐ Capacitor: `pnpm cap:sync` succeeds; `MOBILE_BUILD.md` present.

## 6. 5-minute client demo script (A8 verifies it works as written)
1. Login as **counsellor1** on a phone-size window → Home → **Smart Clinic → Family Registration** (show Advance Details toggle) → **Fill Appointment** (assign Dr. Rohan Joshi) → **Appointment Status** counts.
2. Same window, login as **doctor1** → Pending Cases (grouped) → open case → history → diagnose + prescribe → Submit.
3. Login as **pharmacist1** → Pending Delivery → Dispense.
4. Switch to desktop width, login as **admin** → Dashboard (Today filter) → Patient → Profile → **OPD Card print** → Medicine Log → Master data → Report export.
5. Show the same app at 390 px to prove web and mobile are one codebase; mention the Android APK is produced from this same build.
