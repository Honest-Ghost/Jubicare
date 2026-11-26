# 05 — UI / UX SPEC

Goal: **modern, beautiful, fast, responsive** — recognisably the same product as the original (deep-blue app bars, cyan accent pills, soft tile cards with circular icons) but cleaner, calmer and consistent. Field roles are **mobile-first** (one-handed, sunlight, patchy network); Admin is **desktop-first** but fully usable on tablet/phone.

## 1. Design tokens (`styles/tokens.scss` → Material M3 theme + Tailwind theme)

| Token | Value | Use |
|---|---|---|
| `--brand-900` | `#00204A` | deep navy (drawer header overlay, login panel gradient end) |
| `--brand-700` | `#0A3F7F` | pressed/hover primary |
| `--brand-600` | `#0B4F9E` | **primary** (app bars, primary buttons, links) — overridable by `partner.primaryColor` at runtime |
| `--accent-400` | `#3FC1F2` | cyan accent (My Profile pill, Apply Filter, active chips) |
| `--surface-0` | `#FFFFFF` | cards |
| `--surface-50` | `#F4F7FB` | page background |
| `--tile-bg` | `#F3FAFE` | home tile cards |
| `--border` | `#E3E9F2` | hairlines |
| `--text-900/600/400` | `#0F1B2D / #4B5A70 / #8493A8` | text levels (≥ 4.5:1 on surface) |
| `--success / --warning / --danger / --info` | `#16A34A / #F59E0B / #DC2626 / #0284C7` | status |
| Chart: male / female / other | `#3FC1F2 / #FFB3C7 / #B8C4D6` | matches original pie/bars |
| Radius | 12 px controls, 16 px cards, 999 px pills | |
| Elevation | `0 1px 2px rgba(15,27,45,.06), 0 4px 16px rgba(15,27,45,.06)` | cards; stronger on drawers/dialogs |
| Font | **Inter** (self-hosted, `font-display: swap`), system fallback; sizes 12/14/16/18/22/28; weights 400/500/600 | |
| Spacing | 4 px scale via Tailwind | |
| Motion | 150–220 ms, `cubic-bezier(.2,.8,.2,1)`; page fade/slide 8 px; skeleton shimmer; **honour `prefers-reduced-motion`** | |
| Touch target | ≥ 44×44 px on field-role screens | |

Dark mode: **not required** (not in original). Do not build it.

## 2. Breakpoints & layouts

| Breakpoint | Name | Behaviour |
|---|---|---|
| `<640` | phone | single column, bottom-safe padding, sticky bottom action bars for primary actions (Submit/Save) |
| `640–1023` | tablet | 2-column grids for tiles/forms, drawer navigation |
| `≥1024` | desktop | Admin top nav; content max-width 1440, 24 px gutters |

Use `BreakpointObserver` in the shells; **do not fork pages per device** — the same page component reflows.

### 2.1 `AuthShell` (SH-01)
Desktop: 50/50 split — left form (max 420 px, vertically centred), right brand panel (gradient `brand-600→brand-900`, partner logo card, rotating image carousel placeholder with 3 dots, subtle blurred shapes). Phone: brand panel collapses to a 120 px header strip above the form. Captcha row: image + refresh icon button + input. Inline field errors; busy state on button; keyboard Enter submits.

### 2.2 `AdminShell`
Desktop: white top bar (64 px): sponsor logo left · nav (Dashboard, Line Listing ▾, Medicine Inventory ▾, Master ▾, Report ▾ with icons; active item = brand-600 text + 2 px underline) · partner logo + account menu (name, role, Logout) right. Dropdowns are `mat-menu` with focus trapping. Below: breadcrumb row + page title, content, footer (copyright · technology partner · Privacy Policy · Terms of Use). `<1024`: hamburger → `mat-sidenav` drawer with grouped accordion nav.

### 2.3 `FieldShell` (Counsellor / Doctor / Pharmacist)
Sticky app bar 56 px, brand-600: left = hamburger (home) or back arrow (inner pages), centre = page title, right = refresh icon (home) / contextual action. Drawer (80% width, max 320): avatar + role name on gradient header, items, footer "Technology Partner" credit. Content scrolls; primary action sticks to the bottom safe area on forms. Offline: a slim amber banner "You're offline — searches use downloaded data" under the app bar.

## 3. Screen patterns (reuse; do not reinvent per screen)

| Pattern | Used by | Spec |
|---|---|---|
| **Home hero + tiles** | CO-01, DR-01, PH-01 | Hero: gradient photo-placeholder background with curved bottom, avatar (72 px), greeting, Online dot + label, "My Profile" cyan pill. Tiles: full-width cards on phone (2 columns ≥ 640), 88 px high, left circular 64 px icon well, big number (28/600) + label (16/500), chevron; entire card is a button with ripple and focus ring |
| **Status split** | CO-14, CO-15, PH-06 | Two tall tiles with number + label, tap → filtered list |
| **Search list** | CO-02, CO-04, CO-09, DR-03, PH-02, CO-06 results | Sticky search field (leading icon, clear button, debounce 300 ms) → list rows with 48 px avatar, name (600), meta line, trailing chips; `cdk-virtual-scroll` if > 100 rows; empty state with illustration + hint |
| **Collapsible section form** | CO-03, CO-05, DR-04 | Sections as `mat-expansion-panel`-style cards; "Advance Details" / "For Test Click Here" are toggle-headed panels (collapsed by default, state remembered during the session); required fields marked `*`; helper text under fields; errors on blur + on submit with scroll-to-first-error; **Submit** is full-width, sticky bottom on phone, disabled while invalid-and-touched or busy; success → toast + navigate |
| **Data table page** | all AD-* lists | Page header (`Title ( Total : N )` + breadcrumb) → `FilterBar` card → `DataTable` card → footer (Export left, page-size + paginator right). Sticky header row; zebra off, row hover tint; row actions are icon buttons with tooltips; **<768 px the table becomes a stacked card list** (first column = card title, other columns = label/value pairs, actions in a footer row) |
| **Master CRUD** | AD-18…AD-23 | One `MasterCrudPageComponent` configured by an entity descriptor (columns, filters, form fields, endpoint); "Add"/"Edit" in a right-side `mat-sidenav`/dialog form (full-screen dialog on phone) |
| **Profile card + summary tiles** | AD-07, AD-10, AD-13, SH-03 | Left profile card (avatar, name, contact, address, "Last Synced"), right tiles + tables; stacks on phone |
| **Confirm** | dispatch, revert, deliver, submit case | `ConfirmDialogService` — title, consequence sentence, primary/secondary buttons (danger style only for revert) |
| **Toasts** | success/info/error | `MatSnackBar`, 4 s, bottom-centre phone / top-right desktop; errors persist until dismissed |

## 4. Component inventory (`shared/ui` & `shared/forms`) — build once, reuse everywhere

`PageHeaderComponent`, `BreadcrumbComponent`, `FilterBarComponent`, `DataTableComponent` (server paging, sort, row actions, responsive card mode, loading skeleton rows, empty/error states), `StatTileComponent` (dashboard KPI), `HomeTileComponent` (field-role tile), `ChartCardComponent` (title, `N=` badge, skeleton, empty, error+retry), `StatusBadgeComponent` (Active/Inactive, Requested/Dispatched/Delivered, Pending/Attended, Paid/Free), `GenderAvatarComponent`, `DateChipComponent` (Today/Yesterday/date), `EmptyStateComponent`, `SkeletonComponent`, `ErrorStateComponent` (friendly message + Retry), `ConfirmDialogService`, `ToastService`, `ProfileCardComponent`, `SectionPanelComponent` (collapsible/toggle), `FormFieldWrapper` (label, required star, hint, error), `FormErrorPipe`, `CascadingLocationSelectComponent` (State→District→Block→Village; modes single/multi; locks to scope), `SearchableSelectComponent` (single/multi chips, server `q`), `PrescriptionLinesComponent` (+ add line, medicine autocomplete, qty stepper, remove), `PhotoCaptureComponent` (camera/gallery, max N, previews, remove, compression), `QrScanButtonComponent`, `UniqueCodeInputComponent` (3-part), `AgeOrDobComponent` (radio Age|DOB + years/month or date), `VitalsFieldsComponent` (7 numeric fields, NA placeholder, optional "Read from device"), `BluetoothStatusComponent`, `OnlineStatusDotComponent`, `LightboxComponent` (image preview), `PrintLayoutDirective`/print stylesheet.

## 4.1 Component behaviour requirements
- **Accessibility:** every control has a programmatic label; error text linked with `aria-describedby`; dialogs trap focus & restore it; tables use real `<table>` semantics (or `role=table` in card mode); colour is never the only signal (badges carry text); visible `:focus-visible` ring (2 px accent); skip-to-content link on shells; `lang="en"`.
- **Inputs:** numeric fields use `inputmode="numeric|decimal"`; phone `inputmode="tel"` + 10-digit mask; dates use `mat-datepicker` with `dd-MM-yyyy`; selects with > 15 options are searchable.
- **Loading:** skeletons shaped like the final content; no layout shift; buttons show spinner + disabled while busy; optimistic UI **not** used for state-changing actions.
- **Errors:** field-level validation text; page-level `ErrorStateComponent` with Retry; toast for action failures; never raw server text.
- **Empty:** icon + one-line explanation + primary action where relevant ("No data found!" copy for the Devices Monthly Report).

## 5. Per-screen UI notes (beyond `01`)
- **SH-01 Login:** heading "Welcome to **JUBI**CARE" (JUBI in brand-700, CARE in accent-400). Show/hide password eye. Captcha refresh rotates icon.
- **AD-01 Dashboard:** sticky filter bar (collapses into a "Filters" bottom sheet on phone); KPI tiles grid 2/4/7 columns by breakpoint; "Today's Snapshot" three-stat strip; charts in a responsive 12-col grid (pie + stacked age side by side ≥ 1024; stacked below); each chart uses `@defer (on viewport)` + skeleton; every `ChartCard` has a ⋮ menu with "Download PNG" (client-side, from canvas) — *only if trivial; otherwise omit* (original had a chart menu icon).
- **AD-03 Patient Profile:** vitals shown as a 7-cell responsive grid with unit labels, `NA` in muted text; symptoms/diseases/medicines as chips; "Pharmacist not assigned" in muted italics; Print & Share as a button group.
- **AD-04 OPD Card:** `@media print { @page { size: A4; margin: 12mm } }` hides shell/nav/buttons; tables with 1 px borders; logos from config; fits one page.
- **CO-03/CO-05:** Age|DOB toggle swaps inputs without losing other values; Unique Code shows three boxes with auto-advance; QR icon button opens a scan dialog (camera preview; manual fallback message when unsupported).
- **CO-06:** the "Offline Search | Online Search" radio persists in session; offline results carry a small "from device" tag; New/Assigned/Not Assigned are three large cards (New is action-styled with a "+" badge).
- **CO-07:** photo grid with remove (×); "Total Run" read-only computed field; inline error if end < start.
- **DR-04:** previous-history button is a full-width pill at the top; prescription lines appear as compact cards; "To be Filled by Doctor" header has an amber status dot; **Submit** confirms ("Submit case? You can't edit it afterwards.").
- **AD-17:** tabs show live counts as badges; Dispatch/Revert use confirm dialogs.
- **Charts:** Chart.js defaults replaced by token colours, rounded bars (`borderRadius: 6`), thin gridlines, tooltips with counts, legend bottom, animations 400 ms (disabled for reduced motion), accessible `aria-label` summarising the data.

## 6. Performance & polish checklist
- `OnPush` + signals; `@defer` for charts/dialogs; lazy routes; images `loading="lazy"` with width/height; self-hosted font subset; Material imported per component.
- Smooth route transitions (view-transitions or simple fade); no jank on lists (virtual scroll when > 100).
- Lighthouse mobile ≥ 85 performance, ≥ 95 accessibility on `/home` and `/admin/dashboard`.
- Pixel review at 390 / 768 / 1440: no horizontal scroll, no clipped text, tap targets OK, focus order logical.
