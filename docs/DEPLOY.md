# Deploying the web app

## Free test site (Vercel)

`vercel.json` configures the project:

| Setting          | Value                       | Why                                                          |
| ---------------- | --------------------------- | ------------------------------------------------------------ |
| Build command    | `pnpm build:staging`        | Uses `environment.staging.ts` (`apiBaseUrl: '/api/v1'`).     |
| Output directory | `dist/jubicare-web/browser` | Angular application-builder output.                          |
| Rewrites         | `/api/*` → Render API       | The API is same-origin for the browser (no CORS, first-party cookie). |
| Rewrites         | all other routes → `/index.html` | SPA deep links (`/admin/patients`) survive a refresh.   |

If Render gives the API a different hostname, update the `/api/*` rewrite in `vercel.json`. The
API side (Render + TiDB) is described in `../Jubicare Backend/DEPLOY_FREE_TEST.md`. If Vercel has a
build command or output directory overridden in Project Settings, clear those overrides so
`vercel.json` applies.

## Client hosting (Hostinger, later)

Set `apiBaseUrl` in `src/environments/environment.prod.ts` to `https://api.<client-domain>/api/v1`,
run `pnpm build`, and upload `dist/jubicare-web/browser` (it includes the SPA `.htaccess`). The
API side is in `../Jubicare Backend/DEPLOY_HOSTINGER.md`. Rebuild the APK afterwards.
