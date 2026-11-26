# HANDOFFS

Short notes between build streams (template from `06 §5`).

```
### [Stream] → [Stream/All] — [short title] — [date]
What changed:
Files/paths:
How to use (code snippet / route / endpoint):
Open items / known gaps:
```

### ORC → ADM / COU / DPH — Foundation ready — 2026-11-27
What changed: contracts, full mock backend (every endpoint in 04 + RBAC + scope), shells, routing, login, shared UI kit, resource APIs.

How to build a screen (use these, never fork a copy):
- **Data**: `core/api/{people,care,operations,home,master-options}.api.ts` — one typed client per resource (`PatientsApi`, `CasesApi`, `DispensingApi`, `MedicineRequestsApi`, `FieldOpsApi`, `DashboardApi`, `StaffApi`, `MasterApi`, `FamiliesApi`, `AppointmentsApi`, `MasterOptionsApi`). Never inject HttpClient.
- **Lists**: `injectPagedList({ fetch, defaults, fixed?, exportCsv?, append? })` (`shared/data/paged-list.ts`) — URL-synced filters/paging, CSV export. Admin lists render with `<app-list-page>` (header+filters+table+export+paginator). Field lists render with `<app-search-list>` + `<ng-template appCell="row" let-row>`.
- **Details/summaries**: `injectLoadable(() => api.x())` → `{ status, data, error }`; show `<app-skeleton>`, `<app-error-state (retry)>`, `<app-empty-state>`.
- **Table**: `TableColumn<T>` (`cell`, `badge`, `chips`, `link`, `primary`) + `RowAction<T>` (Lucide icon, label). Custom cells: `<ng-template appCell="key" let-row>` inside `<app-list-page>`.
- **Filters**: `FilterField[]` kinds `text | select | date | location(levels)`. Filter keys must equal API query names (`stateId`, `districtId`, `blockId`, `q`, `fromDate`, `toDate`, `status`…).
- **Forms**: typed Reactive Forms; `AppValidators` (mobile, aadhaar, pinCode, range, vital, notLessThan, anyTrue, minItems); errors via `| formError: 'Label'`; on API 422/409 use `applyServerErrors(form, err)`; before submit `revealErrors(form, host)`.
- **Form widgets**: `<app-cascading-location-select [group] [required]>` (controls `stateId/districtId/blockId/villageId`), `<app-searchable-select [control] [options]|[search] [multiple]>`, `<app-age-or-dob>` + `createAgeOrDobGroup()/ageOrDobValue()`, `<app-unique-code-input>` + `createUniqueCodeGroup()/uniqueCodeOf()`, `<app-vitals-fields>` + `createVitalsGroup()/vitalsValue()`, `<app-prescription-lines>` + `createPrescriptionArray()/prescriptionValue()`, `<app-photo-capture [control] kind>` (ids array), `<app-qr-scan-button (scanned)>`, `<app-bluetooth-status>`.
- **UI atoms**: `<app-page-header>`, `<app-section-panel [collapsible] [(open)] [dot]>`, `<app-status-badge [status]>`, `<app-home-tile>`, `<app-stat-tile>`, `<app-chart-card>`, `<app-profile-card>`, `<app-gender-avatar>`, `<app-date-chip>`, `<app-secure-image [src]="/files/id">`, `LightboxService`, `ConfirmDialogService.confirm()`, `ToastService`.
- **Paths**: `PATHS` in `core/config/app-paths.ts`. Field page titles come from route `data: { title }`.
- **Dates/money**: `formatDate(v,'LIST'|'PROFILE')`, `formatDateTime`, `relativeDayLabel`, `formatRupees`, `todayIso()`.
- **Offline**: `OfflineSyncService.searchPatients()/findByUniqueCode()`; `OnlineStatusService.isOnline`.
- **Demo logins** (password `Demo@1234`): admin, counsellor1, counsellor2, doctor1, doctor2, pharmacist1. Dev server (e2e config, captcha on `window.__TEST_CAPTCHA__`): http://localhost:4300 · screenshot helper: `node /tmp/probe.mjs <user> <path|auto> <w> <h> <name>` → `/tmp/shots/<name>.png`.
Open items: ORC refactors mock function lengths in parallel (no overlap with feature folders).
