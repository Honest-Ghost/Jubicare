# PHP BACKEND ONBOARDING

You are building the real API for an Angular app that already works end-to-end against an in-app mock. The mock **is** the executable spec: same endpoints, rules and error codes. When your API passes the checklist below, the app switches to it by changing one setting.

## 1. What's in this folder
| File | Use it for |
|---|---|
| `openapi.yaml` | Every endpoint, request/response schema, role access (generated from `src/contracts`). Import into Postman/Insomnia or generate stubs. |
| `schema.mysql.sql` | MySQL 8 / MariaDB 10.6 DDL (= `docs/03_DATA_MODEL.md`). Verified loading on MariaDB with all FKs/CHECKs. |
| `seed.sql`, `seed/*.json` | Synthetic demo data (29 tables, FK-safe order, snake_case columns = DDL). |
| `BUSINESS_RULES.md` | Every business rule, compiled from the mock source with file references. |
| `BACKEND_REQUIREMENTS.md` | Security, auth, scope, upload and integrity requirements. |
| `HTTP_EXAMPLES.md` | Real request/response pairs captured from the mock. |

## 2. Set up the database
```bash
mysql -u root -p < docs/handoff/schema.mysql.sql
mysql -u root -p < docs/handoff/seed.sql
```
Seed passwords are placeholders (`!RESET_WITH_PASSWORD_HASH_ARGON2ID`) because the mock hashes are not Argon2id. Set the demo password (`Demo@1234`) once:
```php
<?php // reset-demo-passwords.php — dev only
$pdo = new PDO('mysql:host=127.0.0.1;dbname=jubicare;charset=utf8mb4', 'root', getenv('DB_PASS'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$hash = password_hash('Demo@1234', PASSWORD_ARGON2ID);
$pdo->prepare('UPDATE users SET password_hash = ?')->execute([$hash]);
```
Seeded national ids are encrypted with the published **dev** key (see `BACKEND_REQUIREMENTS.md §4`). Seed dates are relative to the day they were exported; re-run `pnpm handoff:sql-seed` for fresh "today" data.

## 3. Read the rules in this order
1. `docs/01_PRODUCT_SPEC.md §3` — the case and medicine-request state machines.
2. `docs/03_DATA_MODEL.md §0, §2` — tenancy, `resolveScope`, derived values.
3. `BUSINESS_RULES.md` — then open the referenced function in `src/mock-backend/services/` and port it. Pure rules live in `services/rules/*.ts` (no I/O) and have unit tests in `rules.spec.ts`.
4. `src/mock-backend/router.ts` — request pipeline: route match → auth → RBAC (`src/contracts/route-table.ts`) → validation → handler → envelope.

Framework choice is yours (Laravel and Slim both fit). Map the layers 1:1: route table → middleware (auth, RBAC, scope) → request validation (mirror the Zod schemas in `src/contracts/schemas`) → service → repository.

## 4. Run the app against your API
```ts
// src/environments/environment.prod.ts (production build already compiles the mock out)
apiBaseUrl: 'https://api.example.org/api/v1',
useMockBackend: false,
```
`pnpm build` → deploy `dist/jubicare-web/browser`. Configure CORS and the refresh cookie per `BACKEND_REQUIREMENTS.md §2, §6`. No component changes are needed.

## 5. Acceptance checklist (run before switching)
- [ ] All `openapi.yaml` operations respond; unknown routes → 404 envelope.
- [ ] RBAC matrix `04 §11` holds for every route × role (the mock test `contract.spec.ts` shows how to sweep it).
- [ ] Scope isolation: doctor2 → 404 on doctor1's case; counsellor2 → 404 on counsellor1's patient.
- [ ] Login: captcha single-use; generic error; 6th failure in 15 min → 429; refresh rotates the cookie.
- [ ] Case submit twice → second is 409; delivery twice → second is 409 and stock decremented once.
- [ ] `format=csv` on patients, report, staff, masters, activities, pregnant women, medicine requests: BOM, header, formula escaping.
- [ ] `nationalId` appears only in `GET /reports/patients`.
- [ ] Responses validate against `openapi.yaml` (e.g. with an OpenAPI response validator in CI).
- [ ] Walk the demo journeys J1–J4 (`docs/07_SEED_AND_QA.md §4`) in the app pointed at your API.
