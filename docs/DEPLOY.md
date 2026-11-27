# Deploying the demo (Vercel)

The repo's `vercel.json` already configures everything:

| Setting          | Value                       | Why                                                        |
| ---------------- | --------------------------- | ---------------------------------------------------------- |
| Build command    | `pnpm build:mock`           | Demo build with the in-browser mock backend + seeded data. |
| Output directory | `dist/jubicare-web/browser` | Angular application-builder output.                        |
| Rewrites         | all routes → `/index.html`  | SPA deep links (`/admin/patients`) survive a refresh.      |

**Do not deploy `pnpm build` for the demo.** That is the mock-free production build: it calls the
real PHP API at `/api/v1`, which does not exist yet, so login fails with “Something went wrong”
and the captcha stays blank. Use `pnpm build` only once the PHP backend is live (set
`apiBaseUrl` in `src/environments/environment.prod.ts`).

Demo data lives in each visitor's browser (IndexedDB) — every viewer gets their own copy;
`/__demo` resets it. If Vercel has a build command or output directory overridden in
Project Settings → Build & Deployment, clear those overrides so `vercel.json` applies.
