# 02 — ARCHITECTURE & ENGINEERING STANDARDS

## 1. Stack (fixed — do not substitute)

| Layer | Choice |
|---|---|
| Framework | **Angular (latest stable)**, **standalone components only**, **signals**, new control flow (`@if/@for/@switch`), typed Reactive Forms, functional guards/interceptors, lazy-loaded routes, `OnPush` everywhere |
| Language/tooling | TypeScript `strict` (+ `noUncheckedIndexedAccess`), pnpm, Angular CLI, `angular-eslint`, Prettier |
| UI | **Angular Material (M3 theming) + Angular CDK** for behaviour/accessibility, **Tailwind CSS** for layout/spacing/utilities, `lucide-angular` icons |
| Charts | `chart.js` via `ng2-charts` |
| Dates/utils | `date-fns` (timezone `Asia/Kolkata` display) |
| Contract & validation | **Zod** in `src/contracts/` (used by the mock backend and to generate OpenAPI) + Angular validators in forms that reuse contract constants/regex |
| OpenAPI generation | `@asteasolutions/zod-to-openapi` → `docs/handoff/openapi.yaml` (`pnpm contracts:openapi`) |
| Mock backend | In-app HTTP interceptor + **Dexie (IndexedDB)** — see §3 |
| Offline cache | Dexie (separate DB `jubicare-offline`) |
| Mobile | Capacitor 6 (config + docs only in the prototype) |
| Tests | Unit: the Angular CLI's default runner (do **not** add a second runner); E2E: **Playwright** |

**Out of scope for the prototype:** NgRx, i18n/translation, SSR, PWA service worker, real auth, real file storage, push notifications, SMS/WhatsApp APIs (WhatsApp is only a `wa.me` link).

## 2. Repository layout

```
jubicare-web/
├─ src/
│  ├─ app/
│  │  ├─ core/                  # app-wide singletons
│  │  │  ├─ api/                # ApiClient (HttpClient wrapper), endpoints.ts, error mapping
│  │  │  ├─ auth/               # AuthStore (signals), guards, role redirect, session handling
│  │  │  ├─ config/             # AppConfig (env), branding store
│  │  │  ├─ http/               # interceptors: auth, error, loading
│  │  │  ├─ offline/            # offline-db.ts (Dexie), sync.service.ts
│  │  │  ├─ device/             # device-bridge.ts, mock-device-bridge.ts, ble-device-bridge.stub.ts
│  │  │  └─ util/               # date, age, csv, photo-compress, download helpers
│  │  ├─ shared/
│  │  │  ├─ ui/                 # presentational components (see 05 §6)
│  │  │  ├─ forms/              # cascading-location-select, searchable-select, photo-capture, qr-scan-button
│  │  │  ├─ pipes/ directives/
│  │  │  └─ models/             # view-model types that are NOT API contracts
│  │  ├─ layouts/               # auth-shell, admin-shell, field-shell
│  │  ├─ features/              # one folder per domain, lazy loaded
│  │  │  ├─ auth/  home/  profile/  master-sync/
│  │  │  ├─ admin/  (dashboard, patients, staff, medicine, activities, pregnant, master, reports)
│  │  │  ├─ counsellor/ (families, appointments, attendance, activities, devices, smart-clinic, case-status)
│  │  │  ├─ doctor/ (cases)
│  │  │  └─ pharmacist/ (dispensing, stock, requests)
│  │  ├─ app.config.ts  app.routes.ts  app.component.ts
│  ├─ contracts/                # ⟵ API contract (framework-neutral TypeScript + Zod)
│  │  ├─ enums.ts  constants.ts  options.ts   # roles, statuses, employment/income/activity types…
│  │  ├─ schemas/<resource>.ts                 # request/response schemas, z.infer types
│  │  └─ index.ts  openapi.ts
│  ├─ mock-backend/             # ⟵ NEVER imported by app code except via provideMockBackend()
│  │  ├─ db.ts  seed/  seed.ts
│  │  ├─ router.ts  mock.interceptor.ts  provide-mock-backend.ts
│  │  ├─ services/              # business rules, pure & documented (scope, appointments, cases, dispensing, medicine, dashboard…)
│  │  ├─ handlers/              # thin: parse → validate (Zod) → call service → envelope
│  │  └─ lib/                   # pagination, csv, captcha-svg, id, latency, errors
│  ├─ environments/             # environment.ts (prod, useMockBackend:false), environment.development.ts (true), apiBaseUrl, deviceBridge, e2e flag
│  └─ styles/                   # tokens.scss, material-theme.scss, tailwind.css
├─ e2e/                          # Playwright
├─ docs/                         # specs + ASSUMPTIONS.md TASKS.md HANDOFFS.md MOBILE_BUILD.md
│  └─ handoff/                   # openapi.yaml, schema.mysql.sql, BUSINESS_RULES.md, BACKEND_REQUIREMENTS.md, seed/, examples
├─ capacitor.config.ts  angular.json  tailwind.config.js  eslint.config.js  tsconfig*.json
```

Path aliases: `@core/*`, `@shared/*`, `@features/*`, `@layouts/*`, `@contracts/*`, `@mock/*`. ESLint rule (`no-restricted-imports`): only `src/main.ts`/`app.config.ts` (through `provideMockBackend`) may import `@mock/*`; `@mock` may not import `@features/*`, `@shared/*` or `@core/*`.

Root scripts: `start`, `build`, `lint`, `typecheck`, `test`, `e2e`, `contracts:openapi`, `handoff:sql-seed`, `cap:sync`.

## 3. Mock backend design (critical)

- **Wiring:** `provideMockBackend()` registers a functional HTTP interceptor **only when `environment.useMockBackend` is true** and loads the mock via dynamic `import()` so a production build with the flag off contains **no mock code**.
- **Interception:** match `method + path` under `environment.apiBaseUrl` (`/api/v1`). Unknown routes → 404 envelope. Simulate latency 150–400 ms (configurable, 0 in tests).
- **Storage:** Dexie database `jubicare-mock` with one table per entity in `03`. Seed on first run (versioned seed; bump `SEED_VERSION` to reseed). Prototype-only tool: hidden route `/__demo` (enabled only when `useMockBackend`) with a "Reset demo data" button — documented as prototype tooling, not a product feature.
- **Fidelity rules (the mock must behave like the future server):**
  1. Same URLs, methods, query params, status codes, envelopes and error codes as `04`.
  2. Server-side pagination/filtering/sorting; never return all rows.
  3. Auth: password verification against seeded hashes (use a simple deterministic hash in the mock — documented as non-production), captcha challenge/response, access-token expiry honoured (short TTL so the refresh path is exercised), role + village-scope enforcement on **every** handler via the same `resolveScope()` the PHP backend must implement.
  4. All state transitions go through `services/*` with `INVALID_STATE` errors — components never "pretend".
  5. Validation with the **same Zod schemas** exported from `contracts/`; failures return `VALIDATION_ERROR` with field-level `details`.
  6. Never return fields the real API must not return (password hash, national ID except AD-24).
  7. File uploads are stored as Blobs in IndexedDB; `GET /files/:id` is served by the interceptor as an object URL.
- **Documentation duty:** every service function that encodes a business rule has a JSDoc stating the rule in plain English; `docs/handoff/BUSINESS_RULES.md` is compiled from them.

## 4. Layering rules

**Frontend:** `routed page component → feature facade/store (signals) → feature *.api.ts → ApiClient → HttpClient`.
- Page components: layout + composition only. No `HttpClient`, no business rules, no direct Dexie access (except `core/offline`).
- `*.api.ts`: typed methods returning `Observable<T>` of contract types; one per feature. Query-string building via a shared helper.
- Facades/stores: Signals (`signal`, `computed`, `resource`-style loading state: `{ status: 'idle'|'loading'|'success'|'error', data, error }`). Filters/pagination/tabs are **mirrored in the URL** (`ActivatedRoute` query params) so views are shareable and survive refresh.
- Shared UI components are presentational (`@Input`/`@Output` or `input()/output()`), never import from `features/`.
- Forms: typed `FormGroup`s built in `*.form.ts` helpers; validation messages from one `FormErrorPipe`.

**Mock backend:** `interceptor → router → handler → service → db`. Handlers contain no business logic; services contain no HTTP concepts.

## 5. Clean-code rules (hard gates)

1. TypeScript strict; **no `any`**, no `@ts-ignore` (`@ts-expect-error` only with a reason). No non-null `!` without a comment.
2. **Files ≤ 250 lines, functions ≤ 40 lines, component templates ≤ 150 lines** (extract child components).
3. Names describe intent (`assignDoctorToAppointment`). Booleans start `is/has/can`. Components `XxxComponent`, services `XxxService`, signals-stores `XxxStore`.
4. **No duplicated types:** contract types come from `z.infer`; view-models are derived with `Pick/Omit` or mapped explicitly.
5. **No magic strings/numbers:** roles, statuses, option lists, limits come from `@contracts/constants|enums|options`.
6. **DRY by composition:** one `DataTableComponent`, `FilterBarComponent`, `MasterCrudPageComponent`, `StatTileComponent`, `ChartCardComponent`, `StatusBadgeComponent`, `CascadingLocationSelectComponent`, `PhotoCaptureComponent`, `ConfirmDialogService`, `SearchableSelectComponent` reused everywhere. A second copy of any is a defect.
7. `ChangeDetectionStrategy.OnPush` on every component; no manual `subscribe()` in components — use `toSignal`, `async` pipe or `takeUntilDestroyed`.
8. Errors: ApiClient maps `{error:{code,message,details}}` to `ApiError`; UI shows friendly text; **never render raw server/stack text** (the original app leaked a Java exception to users).
9. Comments explain *why*. Public functions get one-line JSDoc.
10. Every unit with logic has a test; every bug fix adds a regression test.
11. Conventional commit-style summaries (`feat(counsellor/appointments): …`).
12. Prettier-formatted, imports ordered, no unused code, no `console.log` committed.

## 6. Conventions

- **API**: base `/api/v1`, plural nouns, kebab-case, camelCase JSON, ISO-8601 UTC datetimes, `YYYY-MM-DD` for date-only fields. **IDs are strings in JSON** (MySQL `BIGINT UNSIGNED` serialised as string).
- Envelope `{ data, meta? }` / `{ error }` exactly as in `04`.
- Query params: `page`, `pageSize` (default 25, max 100), `q`, `sort` (`-createdAt`), documented filters.
- Time: display with date-fns in `Asia/Kolkata`; formats `dd-MM-yyyy` (lists) / `dd-MMM-yyyy` (profile, OPD).
- Currency ₹ with Indian grouping.
- Env access only through `AppConfig`.

## 7. Security baseline

### 7.1 Frontend/prototype (implement now)
- Access token held **in memory only** (never `localStorage`/`sessionStorage`). The mock's "refresh session" may use `sessionStorage` — flagged as prototype-only; the real system uses an `HttpOnly; Secure; SameSite=Strict` cookie.
- Route guards by role + redirect rules; deep links to forbidden routes show a 403 page. Guards are UX only — the server (and mock) enforce.
- No `innerHTML`/`bypassSecurityTrust*` with user data. CSP-friendly (no inline scripts); `index.html` carries a baseline CSP meta for the prototype.
- Passwords never logged/persisted; captcha required on login; generic login error.
- Uploads: client-side type check + compression before sending; show previews via object URLs revoked on destroy.
- National ID: shown **only** on AD-24 (as in the original) and masked while typing in forms.
- Dependency hygiene: pinned versions, `pnpm audit` script (informational).

### 7.2 Backend requirements for the PHP/MySQL phase (must be written to `docs/handoff/BACKEND_REQUIREMENTS.md`)
| Area | Requirement |
|---|---|
| Passwords | `password_hash(..., PASSWORD_ARGON2ID)`; min length 8; never plaintext |
| Sessions | Short-lived access token (≈15 min) + rotating refresh token (7 d, stored **hashed**), refresh in `HttpOnly; Secure; SameSite=Strict` cookie |
| Login | Server-side captcha (single use, 2 min TTL, answer hashed); rate limit 5 / 15 min per IP+username; temporary lock after 10 failures; generic errors |
| AuthZ | Each endpoint declares allowed roles; **every query** filtered by `partner_id` + village scope in SQL (not in controllers); doctors only their own appointments; pharmacists only their village access |
| SQL | PDO **prepared statements only**; transactions + `SELECT … FOR UPDATE` on case submit, deliver, stock decrement, medicine-request transitions |
| Input | Validate every param/query/body against the OpenAPI schema; reject unknown fields; max body 1 MB (uploads separate) |
| Output | Never return password hashes/token hashes; national ID only from `GET /reports/patients` for ADMIN |
| National ID | AES-256-GCM (libsodium/OpenSSL) at rest, key in env, store `last4`; decrypt only in the report service; never log |
| Uploads | MIME allow-list (`image/jpeg|png|webp`) verified by `finfo`, ≤ 5 MB, random filenames, stored outside web root, served through an authenticated endpoint |
| HTTP | HTTPS only, HSTS, strict CORS allow-list, `X-Content-Type-Options`, `X-Frame-Options`, `Cache-Control: no-store` on authenticated JSON |
| CSV | Escape leading `= + - @` (formula injection); UTF-8 BOM; attachment disposition |
| Logging | Never log secrets, tokens, national IDs, captcha answers |

## 8. Testing strategy
- **Unit:** mock `services/*` (appointment state machine, scope resolution, pagination, CSV escaping, age/DOB utils, delivery + stock rules, medicine-request transitions); shared components (`DataTable`, `FilterBar`, `CascadingLocationSelect`); form validators (Family Registration, Fill Appointment, Case Details prescription lines).
- **API-contract tests:** for each endpoint, call through `HttpClient` + interceptor and assert status codes, envelope, and the RBAC matrix in `04 §11` (each role × representative endpoint → 200/403) and scope isolation (doctor cannot read another doctor's case).
- **E2E (Playwright):** the four journeys in `07`, at 390×844 and 1440×900 projects; screenshots saved as artifacts.
- Tests reset the mock DB per suite; no order dependence. Coverage target: mock `services/` ≥ 80% lines.

## 9. Offline & device layers
- `core/offline`: Dexie DB `jubicare-offline` with tables `masterBundle`, `patients`, `appointments`, `meta`. API: `syncAll()`, `searchPatientsOffline(q, villageId?)`, `findByUniqueCode(code)`, `lastSyncedAt`.
- `core/device`: `abstract class DeviceBridge { status: Signal<'disconnected'|'connecting'|'connected'>; connect(); disconnect(); read(kind) }`. `MockDeviceBridge` (default; plausible random readings after 600 ms) and `BleDeviceBridge` stub that throws `NotImplemented`. Provided via an `InjectionToken` chosen by `environment.deviceBridge`.
- `photo-compress` util: canvas resize ≤1600 px, JPEG 0.8, EXIF orientation fix.

## 10. Capacitor (prototype scope)
`capacitor.config.ts`: `appId: org.example.jubicare`, `appName: Jubicare`, `webDir: dist/jubicare-web/browser`. Add `@capacitor/android`; `pnpm cap:sync` works. `docs/MOBILE_BUILD.md`: build → sync → open Android Studio → APK. **Known follow-ups** (document, don't build): refresh-token storage via Capacitor Secure Storage for native builds; absolute `apiBaseUrl` + CORS for the WebView origin; native QR/BLE plugins.

## 11. Performance targets
- Route-level lazy loading per role area; initial JS for `/login` ≤ 250 KB gz; Material components imported individually.
- Mock handlers use indexed Dexie queries (no full scans on list endpoints with 1k+ rows); lists respond < 100 ms excluding simulated latency.
- Charts load independently with skeletons; debounce text filters 300 ms; `@defer` for below-the-fold dashboard charts; images lazy-loaded.
- Lighthouse mobile ≥ 85 on `/home` (production build).

## 12. Definition of Done (every task)
- [ ] Implements exactly the referenced spec items (IDs) — nothing extra.
- [ ] Types/lint/tests pass; new logic has tests.
- [ ] No file/function length violations, duplicated types, `any`, or mock imports in app code.
- [ ] UI: loading/empty/error states; keyboard accessible; verified at 390 / 768 / 1440 px with screenshots.
- [ ] Security rules (§7.1) respected; new endpoints documented in `04` and reflected in `openapi.yaml`.
- [ ] `ASSUMPTIONS.md`, `HANDOFFS.md` (and `BUSINESS_RULES.md` for new rules) updated.
