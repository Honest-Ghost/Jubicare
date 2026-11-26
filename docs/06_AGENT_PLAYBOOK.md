# 06 — AGENT PLAYBOOK

How the Orchestrator splits the work across parallel agents without collisions. Every agent reads `00`–`05` and `07` first. Every agent obeys `02 §5` (clean code) and `02 §12` (definition of done).

## 1. Roster

| # | Agent | Mission | Phase |
|---|---|---|---|
| A1 | **Architect** | Scaffold the Angular workspace, tooling, structure, contracts skeleton, docs scaffolding | 0 |
| A2 | **Contracts & Mock Core** | Complete `src/contracts/`, then mock DB, seed, interceptor/router, auth, master, uploads, scope | 1 |
| A3 | **Frontend Foundation** | Theme, shells, routing/guards, login, shared UI + form components, ApiClient, offline DB, device bridge | 1 |
| A4 | **Mock Features** | Mock services + handlers for families/patients, appointments/cases, dispensing, medicine, activities, attendance, devices, dashboard, reports, home | 2 |
| A5 | **Frontend Admin** | AD-01…AD-24 | 2 |
| A6 | **Frontend Counsellor** | CO-01…CO-16 | 2 |
| A7 | **Frontend Doctor & Pharmacist** | DR-01…DR-05, PH-01…PH-06, SH-03/SH-04 | 2 |
| A8 | **QA & Verification** | Tests, Playwright journeys, responsive/a11y/visual checks, acceptance report | 3 |
| A9 | **Handoff & Mobile** | OpenAPI, MySQL DDL/seed export, BUSINESS_RULES, BACKEND_REQUIREMENTS, Capacitor, mock-off build check | 3 |

## 2. Phases, gates and dependencies

```
Phase 0  A1 ──► GATE 0: `pnpm typecheck && pnpm build` pass on the wired empty app
Phase 1  A2 (M1: contracts complete ► M2: mock core)   ┐ parallel
         A3 (theme+shells ► shared comps ► login)       ┘
         GATE 1: contracts merged (M1) • mock auth+master+seed work • login works end-to-end on the mock • shells + shared components documented in docs/HANDOFFS.md
Phase 2  A4 ‖ A5 ‖ A6 ‖ A7   (A5–A7 may start screens as soon as their endpoints' contracts exist; they develop against the mock as A4 lands handlers — A4 delivers in this order: families/patients → appointments/cases → dispensing/medicine → field-ops → dashboard/reports/home)
         GATE 2: every screen ID exists and works on seeded data
Phase 3  A8 ‖ A9   (A8 files defects → owners fix)   GATE 3: acceptance checklist (07 §5) green
Phase 4  Orchestrator final verification & report
```

## 3. File ownership (agents edit only their own paths; others via `docs/HANDOFFS.md`)

| Path | Owner |
|---|---|
| Workspace config, `angular.json`, `package.json`, eslint/prettier/tsconfig, `capacitor.config.ts` (create) | A1 (later edits by A9 for Capacitor) |
| `src/contracts/**` | A2 (others may *request* additions; A2 merges) |
| `src/mock-backend/{db,seed,router,provide-mock-backend,mock.interceptor}.ts`, `services|handlers/{auth,master,uploads,scope}` | A2 |
| `src/mock-backend/{services,handlers}/*` for all other domains, `lib/*` | A4 |
| `src/app/core/**`, `src/app/shared/**`, `src/app/layouts/**`, `src/styles/**`, `src/app/features/{auth,home,master-sync}` | A3 |
| `src/app/features/admin/**` | A5 |
| `src/app/features/counsellor/**` | A6 |
| `src/app/features/{doctor,pharmacist,profile}/**` | A7 |
| `e2e/**`, `**/*.spec.ts` (test authorship shared: each agent writes tests for its own code; A8 owns e2e + cross-cutting suites) | A8 / each owner |
| `docs/handoff/**`, `docs/MOBILE_BUILD.md`, `README.md` | A9 |
| `docs/ASSUMPTIONS.md`, `TASKS.md`, `HANDOFFS.md` | append-only for everyone; Orchestrator curates |

If you need a shared component changed: write a request in `HANDOFFS.md` (what, why, API you expect) — A3 implements. Do **not** fork a local copy.

## 4. Per-agent prompts (the Orchestrator pastes the relevant one when spawning)

### A1 — Architect
> Read docs 00–05, 07. Create the Angular workspace `jubicare-web` per `02 §2`: standalone, strict TS, SCSS, routing; install Angular Material (M3), Tailwind, ng2-charts + chart.js, dexie, zod, @asteasolutions/zod-to-openapi, date-fns, lucide-angular, @capacitor/core+android+cli, Playwright, angular-eslint, Prettier. Configure path aliases, ESLint `no-restricted-imports` rules for `@mock`, environments (`useMockBackend`, `apiBaseUrl`, `deviceBridge`, `e2e`), root scripts (`02 §2`), `contracts/` skeleton (`enums.ts`, `constants.ts`, `options.ts`, `index.ts`), empty feature/route skeleton with lazy-loaded role areas, docs scaffolding (`TASKS.md`, `ASSUMPTIONS.md`, `HANDOFFS.md`, `docs/handoff/`). Copy all spec docs into `docs/`. Gate: `pnpm lint && pnpm typecheck && pnpm build` pass. Report the tree and commands.

### A2 — Contracts & Mock Core
> **Milestone M1 (do first, merge, announce in HANDOFFS):** implement *every* request/response Zod schema and inferred type from `04` in `src/contracts/schemas/*` (+ enums/constants/options from `01`, `03`, `07 §3`), plus `openapi.ts` registering all routes so `pnpm contracts:openapi` emits a valid `docs/handoff/openapi.yaml`. **Milestone M2:** Dexie DB mirroring `03` tables; deterministic seed generator per `07 §1` (seeded RNG, versioned); mock interceptor + router + envelope/error helpers + latency; handlers/services for `auth` (captcha, login, refresh, logout, me, token expiry), `master` (CRUD, options, bundle, CSV), `uploads/files`, `scope` (`resolveScope`) with unit tests. Handlers = parse → Zod validate → service → envelope. Add `provideMockBackend()` with dynamic import so mock-off builds exclude it. Document each rule in JSDoc. Tests per `02 §8`.

### A3 — Frontend Foundation
> Implement the design system per `05`: tokens → Material M3 theme + Tailwind config, Inter font, global styles. Build `AuthShell`, `AdminShell`, `FieldShell`, routing with role guards and role-based redirects, `AuthStore` (signals, memory-only token, silent refresh), `ApiClient` + interceptors (auth header, error mapping → `ApiError`, loading), `AppConfig`/branding store (`GET /auth/me`), SH-01 Login (captcha), SH-02 navigation per role, `master-sync` (SH-04) with `core/offline` (Dexie), `core/device` bridge + mock, and **every shared component in `05 §4`** with unit tests and a hidden `/__kitchen-sink` route (dev only) showing each component in all states. Document usage of each shared component in `docs/HANDOFFS.md`. No feature pages.

### A4 — Mock Features
> Implement mock `services/` + `handlers/` for every endpoint in `04` not owned by A2, in this order: families/patients (+lookup, history, opd-card, reports) → appointments/cases (state machine per `01 §3.1`, counts per `01 §3.2`) → dispensing/stock/medicine-requests (transitions + history + revert) → activities/attendance/device-reports/pregnant → dashboard summary & all chart keys, home summary. Enforce RBAC (`04 §11`) and `resolveScope` on every handler. Keep services pure and JSDoc every business rule (feeds `BUSINESS_RULES.md`). Indexed Dexie queries only; pagination/sort/filter/CSV helpers in `lib/`. Contract tests through `HttpClient`. Announce each finished group in `HANDOFFS.md` so frontend agents can integrate.

### A5 — Frontend Admin
> Build AD-01…AD-24 exactly per `01 §6` and `05` using only shared components. Generic `MasterCrudPageComponent` drives AD-18…AD-23 (and AD-14 Medicine). Dashboard with independent `ChartCard`s (`@defer`). Patient profile + OPD print layout + WhatsApp share (`wa.me`). Staff list/add/edit/summary pages share one form architecture per role (doctor/counsellor/pharmacist differences via config). URL-synced filters/pagination. CSV export via `format=csv`. Loading/empty/error states everywhere. Responsive card mode for tables.

### A6 — Frontend Counsellor
> Build CO-01…CO-16 per `01 §7` and `05`. Mobile-first. Family Registration and Fill Appointment are the two big forms: typed reactive forms, `AgeOrDobComponent`, `UniqueCodeInputComponent`, `CascadingLocationSelect` locked to scope, collapsible Advance/Test sections, `PhotoCapture`, QR scan dialog with manual fallback, offline/online search toggle (offline via `core/offline`; writes require connectivity with a friendly message). Attendance (computed run km), Activities (draft/submit), Health Devices, Monthly Report (month picker; empty + error states), Smart Clinic/Checkup, case-status screens, Nutrition Growth placeholder. Log every ambiguity to `ASSUMPTIONS.md`.

### A7 — Frontend Doctor & Pharmacist
> Build DR-01…DR-05, PH-01…PH-06 and SH-03 per `01 §8–9` and `05`. Case Details: previous-history modal, tap-to-call, vitals editing, multi-select diseases, `PrescriptionLinesComponent`, confirm-on-submit, read-only recap for attended cases. Pending Cases grouped by district. Pharmacist: pending list, dispense confirm, stock table (inline edit), medicine requests (create multi-line, confirm received). All strictly via `ApiClient` feature APIs. Mobile-first with desktop reflow.

### A8 — QA & Verification
> Execute `07 §4–5`. Write Playwright specs for the four journeys at 390×844 and 1440×900; add contract/RBAC/scope tests if missing; run Lighthouse (mobile) on `/home` and `/admin/dashboard`; axe checks on every route; verify tables → card mode, no horizontal scroll, focus order. For each screen ID record: reachable ✔, data ✔, states ✔, responsive ✔, screenshots. File defects in `docs/TASKS.md` with owner + repro; re-test after fixes. Produce `docs/QA_REPORT.md` with the traceability matrix.

### A9 — Handoff & Mobile
> Produce `docs/handoff/`: (1) `openapi.yaml` from contracts (validate it with an OpenAPI linter); (2) `schema.mysql.sql` from `03` (verify it loads on MySQL 8 and MariaDB 10.6 syntax-wise); (3) `seed/*.json` + `seed.sql` via `pnpm handoff:sql-seed`; (4) `BUSINESS_RULES.md` compiled from service JSDoc (state machines, counts, scope, stock, request codes, age bands, dashboard definitions); (5) `BACKEND_REQUIREMENTS.md` from `02 §7.2` + `04 §12`; (6) `HTTP_EXAMPLES.md` with a request/response example per endpoint; (7) a one-page `PHP_BACKEND_ONBOARDING.md` (how to run the prototype, how to swap `apiBaseUrl`, order to implement endpoints: auth → master → staff → families/patients → appointments/cases → dispensing/medicine → field ops → dashboard/reports). Then Capacitor: config, `pnpm cap:sync`, `docs/MOBILE_BUILD.md` incl. follow-ups. Finally verify a **production build with `useMockBackend=false`** contains no mock code (inspect bundle) and compiles cleanly.

## 5. Handoff note template (`docs/HANDOFFS.md`)
```
### [Agent] → [Agent/All] — [short title] — [date]
What changed:
Files/paths:
How to use (code snippet / route / endpoint):
Open items / known gaps:
```

## 6. Assumption log template (`docs/ASSUMPTIONS.md`)
```
| ID | Screen/Area | Assumption | Why (what was unclear) | Owner | Needs client answer? |
```
Seed it with every **[ASSUMPTION]** marker in `01` (A1 does this in Phase 0).

## 7. Review checklist the Orchestrator applies at every gate
- Any feature, field, or screen not in `01`? → reject.
- Any component calling `HttpClient` directly or importing `@mock/*`? → reject.
- Any duplicated type/component? Any `any`? File/function length violations? → reject.
- RBAC + scope enforced in the mock handler (not only in UI guards)? → reject if not.
- Loading/empty/error states + responsive card mode present? Screenshots attached? → reject if not.
- Business rule added/changed → JSDoc + `BUSINESS_RULES.md` updated? → reject if not.
