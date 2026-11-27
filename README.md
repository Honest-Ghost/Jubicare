# Jubicare — MMU / health-camp platform (Angular prototype)

One responsive Angular 22 app for Admin, Counsellor, Doctor and Pharmacist, running on an in-app mock API that behaves like the future PHP + MySQL backend.

```bash
corepack enable && pnpm i          # Node ≥ 22
pnpm start                         # http://localhost:4200 — mock API + seeded demo data
```
Demo logins (password `Demo@1234`): `admin`, `counsellor1`, `doctor1`, `pharmacist1`. Reset demo data: http://localhost:4200/__demo

Checks: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:mock-free` · E2E: `pnpm e2e:install && pnpm e2e`

Docs: specs in `docs/0*.md`, decisions in `docs/ASSUMPTIONS.md`, PHP handoff in `docs/handoff/` (start with `PHP_BACKEND_ONBOARDING.md`), Android in `docs/MOBILE_BUILD.md`.
