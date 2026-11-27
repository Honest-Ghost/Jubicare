# QA Report — Jubicare prototype

Date: 27-11-2026 · Build: Angular 22.3, Capacitor 8 · Verified in a Linux CI-like workspace with system Chrome.

## Gate results

| Gate              | Command                                      | Result                                                                                                             |
| ----------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Lint              | `pnpm lint`                                  | ✅ 0 errors (max-lines 250, max-lines-per-function 40, mock-import bans)                                           |
| Typecheck         | `pnpm typecheck` (app, spec, scripts, e2e)   | ✅                                                                                                                 |
| Unit + contract   | `pnpm test`                                  | ✅ 3 files, 25 tests (rules, lib, RBAC sweep of every route × role, scope isolation, idempotency, CSV, rate limit) |
| Production build  | `pnpm build`                                 | ✅ initial 499 kB raw / 126 kB transfer                                                                            |
| Mock-free check   | `pnpm check:mock-free`                       | ✅ no mock markers in `dist/jubicare-web/browser`                                                                  |
| Demo build (mock) | `pnpm build:mock`                            | ✅ initial 502 kB / 127 kB                                                                                         |
| E2E J1–J4         | `PW_CHANNEL=chrome pnpm e2e`                 | ✅ 6/6 (phone 390×844 and desktop 1440×900)                                                                        |
| OpenAPI           | `pnpm contracts:validate`                    | ✅ 51 paths, 60 operations                                                                                         |
| SQL handoff       | `schema.mysql.sql` + `seed.sql` into MariaDB | ✅ loads; counsellor1 counts match the mock (172 / 121 / 51 / 103 / 12)                                            |
| Capacitor         | `npx cap add android && pnpm cap:sync`       | ✅ sync OK; compileSdk/targetSdk 36, minSdk 24                                                                     |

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
