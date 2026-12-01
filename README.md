# Jubicare — web and Android app

One responsive Angular 22 app for Admin, Counsellor, Doctor and Pharmacist. The same build runs in
the browser and, wrapped with Capacitor, as the Android app. All data comes from the Laravel API in
the sibling repo `../Jubicare Backend`.

## Run locally

```bash
corepack enable && pnpm i                     # Node ≥ 22
# in ../Jubicare Backend: php artisan serve --host=localhost   (API on :8000, see its README)
pnpm start                                    # http://localhost:4200 → http://localhost:8000/api/v1
```

Demo logins after `php artisan migrate --seed` in the backend (password `Demo@1234`):
`admin`, `counsellor1`, `doctor1`, `pharmacist1`.

## Builds

| Command | Environment file | API | Used for |
|---|---|---|---|
| `pnpm start` | `environment.ts` | `http://localhost:8000/api/v1` | local development |
| `pnpm build:staging` | `environment.staging.ts` | `/api/v1` (Vercel proxies to Render) | free test site on Vercel |
| `pnpm build` | `environment.prod.ts` | Render test API (later the client's `api.` domain) | production web build |
| `pnpm cap:sync` | `environment.prod.ts` | same as `pnpm build` | Android APK (`docs/MOBILE_BUILD.md`) |

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm e2e        # Playwright journeys against a throwaway local API + jubicare_e2e database
```
`pnpm e2e` needs local PHP and MySQL (Laragon). Set `PHP_BIN` if `php` is not on PATH, and
`PW_CHANNEL=msedge` if Playwright's own Chromium is not installed.

## Layout

```
src/app/core/        app-wide services: API client, auth, interceptors, offline cache, device
src/app/shared/      reusable UI, form controls, list/paging helpers
src/app/layouts/     auth, admin and field shells (navigation, tab bars)
src/app/features/    one folder per area: admin, counsellor, doctor, pharmacist, auth, ...
src/contracts/       API contract: routes (RBAC table), enums, option lists, Zod schemas
src/environments/    one file per build (see table above)
e2e/                 Playwright journeys; e2e/support starts the throwaway API
scripts/             OpenAPI generation/validation (docs/api/openapi.yaml)
android/             Capacitor Android project (permissions in AndroidManifest.xml)
docs/                product spec, data model, API contract, UI spec, decisions, deploy guides
```
