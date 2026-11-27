# QA Report — Jubicare prototype

Date: 27-11-2026 · Build: Angular 22.3, Capacitor 8 · Verified in a Linux CI-like workspace with system Chrome.

## Gate results

| Gate              | Command                                      | Result                                                                                                                                                        |
| ----------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint              | `pnpm lint`                                  | ✅ 0 errors (max-lines 250, max-lines-per-function 40, mock-import bans)                                                                                      |
| Typecheck         | `pnpm typecheck` (app, spec, scripts, e2e)   | ✅                                                                                                                                                            |
| Unit + contract   | `pnpm test`                                  | ✅ 5 files, 32 tests (rules, dashboard period/delta, report tables/CSV, lib, RBAC sweep of every route × role, scope isolation, idempotency, CSV, rate limit) |
| Production build  | `pnpm build`                                 | ✅ initial 499 kB raw / 126 kB transfer                                                                                                                       |
| Mock-free check   | `pnpm check:mock-free`                       | ✅ no mock markers in `dist/jubicare-web/browser`                                                                                                             |
| Demo build (mock) | `pnpm build:mock`                            | ✅ initial 502 kB / 127 kB                                                                                                                                    |
| E2E J1–J4         | `PW_CHANNEL=chrome pnpm e2e`                 | ✅ 6/6 (phone 390×844 and desktop 1440×900)                                                                                                                   |
| OpenAPI           | `pnpm contracts:validate`                    | ✅ 51 paths, 60 operations                                                                                                                                    |
| SQL handoff       | `schema.mysql.sql` + `seed.sql` into MariaDB | ✅ loads; counsellor1 counts match the mock (172 / 121 / 51 / 103 / 12)                                                                                       |
| Capacitor         | `npx cap add android && pnpm cap:sync`       | ✅ sync OK; compileSdk/targetSdk 36, minSdk 24                                                                                                                |

## Journeys (07 §4)

| ID      | Covers                                                                                    | Phone | Desktop |
| ------- | ----------------------------------------------------------------------------------------- | ----- | ------- |
| J1      | Counsellor: login → family + patient registration → appointment → attendance/activity     | ✅    | ✅      |
| J2 → J3 | Doctor submits case with prescription → pharmacist dispenses and delivers                 | ✅    | ✅      |
| J4      | Admin: dashboard → patient list + CSV export → profile → medicine-log dispatch → RBAC 403 | ✅    | ✅      |

## Screenshots

`docs/qa/screenshots/` — 11 key screens across the four roles at 390, 768 and 1440 (33 files).
Regenerate: `SHOTS=1 PW_CHANNEL=chrome pnpm e2e --project=desktop e2e/screenshots.spec.ts`.

## Known gaps / not verified here

- **No APK build.** The workspace has no Android SDK; `cap sync` was verified, but `./gradlew assembleDebug` was not. See `docs/MOBILE_BUILD.md`.
- **Device bridge (Bluetooth vitals, QR, camera)** is exercised through the mock bridge and file inputs only, not on real hardware.
- **Wide tables at 768** (e.g. AD-02 patient list) scroll horizontally inside their card by design; no column-priority hiding.
- **Demo crypto key.** The mock encrypts national IDs with a hard-coded demo AES key; the PHP backend must use a managed secret (BACKEND_REQUIREMENTS.md).
- **Accessibility:** no automated axe pass was run. Contrast follows the M3 tokens, and controls use labelled Material fields; a manual screen-reader pass is still outstanding.

## UI kit (27-11-2026 audit)

Global, token-driven conventions applied through `src/styles/styles.scss` and shared components — feature code should not override them.

| Element          | Convention                                                                                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Form field       | Label **above** the box (13px/500), 40px outlined box, 8px radius, closed outline, soft focus ring, red ring on invalid focus. Defaults (`outline`, `floatLabel: always`, 16px fixed hint row) come from `FORM_FIELD_DEFAULTS`, provided by the lazy shells and dialogs. |
| Hint / error     | Flush with the label, 12px, fixed row so errors never shift layout; muted placeholders.                                                                                                                                                                                  |
| Buttons          | 40px filled/outlined; 32px `.icon-btn` ghost icon button (`.icon-btn--danger` for destructive).                                                                                                                                                                          |
| Tables           | 44px rows, centred cells, uppercase 12px headers, long text clamped to 2 lines (full value in tooltip), chips wrap inline, **Action column pinned right** while wide tables scroll.                                                                                      |
| Filters          | One aligned grid; actions take the last free column; collapses behind a "Filters" toggle on phone.                                                                                                                                                                       |
| Segmented choice | `mat-button-toggle-group.segmented` for short exclusive options (e.g. dashboard quick range).                                                                                                                                                                            |
| Tokens           | `--control-height`, `--radius-control`, `--radius-card`, `--border-strong`, `--brand-50`, `--danger-50` in `_tokens.scss`.                                                                                                                                               |

## Premium redesign (27-11-2026, round 2)

| Area            | What changed                                                                                                                                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin top bar   | Wordmark, grouped dropdown panels with icons + descriptions, active underline, search trigger (Ctrl/⌘+K), “New” quick-create, initials avatar with account panel. Mobile: grouped drawer.                              |
| Command palette | Jump to any page, start a create flow, or open a patient by name / ID / phone (live, debounced). Fully keyboard-driven.                                                                                                |
| Dashboard       | Greeting + period, segmented range + Filters panel, hero KPIs with delta vs previous period and sparkline, trend chart, Needs attention + Quick actions, programme reach, analytics grid (doughnuts, refined palette). |
| Lists           | Count pill, chevron breadcrumbs, Export in header, filter toolbar inside the card, initials avatars on people, pinned Action column, “Showing x–y of N”.                                                               |
| Forms           | Titled sections (Profile, Work area, Photos, Sign-in access) with helper text and a sticky Save bar.                                                                                                                   |

Screens: `docs/qa/screenshots/admin-dashboard-redesign-1536.png`, `admin-nav-panel-1536.png`, `admin-command-palette-1536.png`, `admin-doctor-form-sections-1536.png` plus the per-role set.
Tests: 28 unit (adds dashboard period/delta rules), J1–J4 on phone + desktop.

## Branding + reports (27-11-2026, round 3)

- Real New Holland and Medihelp logos on login (all sizes), admin top bar (≥ 1360 px), footer, account menu, field drawer and OPD card.
- Report centre (`/admin/reports`) + 7 analytics reports: filters, summary, chart, ranked breakdown with share bars, CSV export, print.
- Capacitor/responsive: drawers pinned to the viewport (`fixedInViewport`), app bars honour `safe-area-inset-*`, login starts below the brand strip on phones.

## Login + field app (27-11-2026, round 4)

- Login: healthcare-NGO portal design (story panel with programme pillars and village/MMU illustration, supporter logos, secure sign-in card, phone header layout).
- Field app: bottom tab bar per role on top-level pages, redesigned home hero (greeting, role, date, status), sectioned tiles, navy app bar.
- Gates: lint, typecheck, 32 unit tests, build + mock-free check, J1–J4 on phone + desktop.
