# 01 — PRODUCT SPEC (functional source of truth)

Scope = **feature parity with the existing Jubicare application** (web admin panel + Android field app, same database). Nothing here is a new feature. Items marked **[ASSUMPTION]** were not fully visible in the original and must be logged in `docs/ASSUMPTIONS.md`.

---

## 1. Product summary

A rural community-health platform run by an implementing NGO ("Partner") and co-branded with a corporate sponsor. Field teams run Mobile Medical Unit (MMU) camps in villages. The care pathway is **Counsellor → Doctor → Pharmacist**, overseen by an **Admin**. A parallel operational layer records staff attendance, vehicle kilometres, community activities and equipment status.

**Architecture decision:** one responsive web app for every role; later packaged for Android with Capacitor. Web and mobile must be identical in features and look.

## 2. Roles

| Role | Works on | Core job |
|---|---|---|
| `ADMIN` | Desktop (also usable on mobile) | Manage staff & master data, view analytics/reports, manage medicine requests |
| `COUNSELLOR` | Phone/tablet in villages | Register families, book appointments + assign doctor, attendance/vehicle log, activities, device checklist |
| `DOCTOR` | Phone/tablet | Work assigned cases: vitals, disease, prescription, remarks |
| `PHARMACIST` | Phone/tablet | Deliver prescribed medicines, view stock, request replenishment |
| Driver | — | **Not a login.** Only appears as a checkbox on the Attendance form. |

## 3. End-to-end workflow

1. Counsellor travels to a village → **registers the family** (CO-03).
2. Counsellor **books an appointment** for an individual and **assigns a doctor** (CO-05). Optional symptoms and vitals captured here.
3. Appointment becomes visible to that doctor as a **pending case** (DR-02/DR-03).
4. Doctor **opens the case** (DR-04): reviews history, confirms vitals, selects **disease**, adds **prescription lines** (medicine + quantity), remarks → **Submit**. Case becomes *Attended*.
5. If the prescription has ≥1 line, the case enters the pharmacist's **Pending Delivery** (PH-02). Pharmacist marks it **Delivered** (PH-03).
6. Admin sees everything aggregated (AD-01) and in lists/reports.
7. Each camp day the counsellor also logs **Attendance** (CO-07), **Activities** (CO-08), and **Health Devices** status (CO-10).

### 3.1 State machines

**Appointment / Case**
```
Appointment created (doctorId set)      -> assignment = ASSIGNED,   caseStatus = PENDING
Appointment created (doctorId null)     -> assignment = NOT_ASSIGNED (counsellor can assign later: PATCH assign)
Doctor submits case                     -> caseStatus = ATTENDED  (attendedAt = now)
ATTENDED and prescription lines >= 1    -> deliveryStatus = PENDING
Pharmacist delivers                     -> deliveryStatus = DELIVERED (deliveredAt, deliveredById)
ATTENDED and no prescription lines      -> deliveryStatus = NOT_REQUIRED
```
A case is **read-only after submit** (doctor sees the recap, DR-05). *(Original showed a read-only recap for submitted cases — **[ASSUMPTION]** no edit after submit.)*

**Medicine request** (AD-17 / PH-05): `REQUESTED → DISPATCHED → DELIVERED`. Admin dispatches; pharmacist confirms delivery; admin may **revert** one step (writes history). **[ASSUMPTION]** on who triggers each transition.

### 3.2 Counts used on home screens (define once, reuse)
- **Counsellor "Appointments"** = appointments in the counsellor's scope.
- **"Doctor to Address Appointment"** = all *assigned* appointments in scope (original showed 172). The Doctor Case Status screen (CO-14) splits that number into Already Attended (121) + Not Attended (51).
- **"Medicine to be Delivered"** = cases with `deliveryStatus = PENDING`.
- **Pending Attendance** = `Pending` if no attendance log exists today for this counsellor, else `Done`.

## 4. Role → screen matrix

| Screen ID | Name | Admin | Counsellor | Doctor | Pharmacist |
|---|---|:-:|:-:|:-:|:-:|
| SH-01 | Login | ✔ | ✔ | ✔ | ✔ |
| SH-02 | App shell & navigation | ✔ | ✔ | ✔ | ✔ |
| SH-03 | My Profile | — | ✔ | ✔ | ✔ |
| SH-04 | Download Master Data | — | ✔ | ✔ | ✔ |
| AD-01…AD-24 | Admin screens | ✔ | — | — | — |
| CO-01…CO-16 | Counsellor screens | — | ✔ | — | — |
| DR-01…DR-05 | Doctor screens | — | — | ✔ | — |
| PH-01…PH-06 | Pharmacist screens | — | — | — | ✔ |

---

## 5. Shared screens

### SH-01 Login
Split layout: left form, right brand panel (image carousel placeholder, sponsor + partner logos from config). Fields: **Username**, **Password** (show/hide), **Captcha** (server-generated 4-char image + refresh button + input). Button "Sign in". Generic error "Invalid credentials or captcha" (never say which). On success redirect by role: Admin → `/admin/dashboard`, others → `/home`. Heading: "Welcome to **JUBI**CARE".

### SH-02 App shell
- **Admin:** top navigation bar (desktop): `Dashboard | Line Listing ▾ | Medicine Inventory ▾ | Master ▾ | Report ▾`, sponsor logo left, partner logo + account menu right. On `<lg` becomes a drawer.
  - Line Listing: Doctor, Counsellor, Pharmacist, Patient, Medicine, Camp Activities, Pregnant Women
  - Medicine Inventory: Medicine Inventory (→ AD-17 Medicine Log)
  - Master: State, District, Block, Village, Disease, Symptom
  - Report: Patient Report
  - Footer: "© {year} {Partner legal name}. All rights reserved." · "Technology Partner: {config}" · Privacy Policy · Terms of Use
- **Field roles:** blue app bar with back arrow / hamburger, page title, drawer with avatar + role name. Drawer items — Counsellor: Home, Download Master Data, Activities, Health Devices, Devices Monthly Report, Logout. Doctor & Pharmacist: Home, Download Master Data, Logout. Drawer footer: "Technology Partner" credit.

### SH-03 My Profile
Avatar, name. Counsellor: Contact Number, Address. Doctor: Contact Number, Degree, Registration No, Address. Pharmacist: Contact Number, Address. Read-only.

### SH-04 Download Master Data
Action that fetches the master bundle (`GET /master/bundle`) and the user's scoped patients/appointments snapshot into IndexedDB; shows progress, last-synced time, success/failure toast. Enables **offline lookup** (see §10).

---

## 6. Admin screens

Common list behaviour: header "`{Entity} List ( Total : N )`", breadcrumb, filter bar (Apply Filter / Reset), server pagination (page-size 10/25/50), **Export** (CSV of the *filtered* result) where noted, row actions as icons with tooltips.

### AD-01 Dashboard
Filters: State, District, Block (cascading), From/To date, quick range radios **Today / This Week / This Month (default) / This Year**, Apply / Reset.
Summary tiles: **States, Districts, MMU, Doctors, Appointments, Camp Activity, Pregnant Women** (counts; Appointments/Camp Activity/Pregnant Women respect the date range; MMU = number of active counsellors **[ASSUMPTION]**).
"Today's Snapshot" (+ "Last Updated"): Location (distinct villages with appointments today), Doctor (distinct doctors with appointments today), Patient (appointments today).
Charts (each its own card + skeleton; header shows `N=`): Gender-wise (pie, Male blue / Female pink), Age-wise (stacked bars: 0–17, 18–24, 25–34, 35–44, 45–54, 55–64, 65+; Male/Female/Other), Location-wise table (Location, Patient Count), Pregnant Women (count bar), Pregnant Women by Trimester (pie), Call Status of Pregnant Women (pie), Disease-wise (bar), Doctor-wise (horizontal bar), Last 7-days Total Patient (grouped bars by date, Male/Female).

### AD-02 Patient List — `/admin/patients`
Columns: Patient ID (`{patientId} ({Partner short})`), Unique Code, Name, Age, Sex, Appointment Date (latest), Address (Village, Block, District, State), Symptoms, Disease, Medicine, Contact No., Added By, Action (👁 view). Filters: State, District, Name, From Date, To Date. Export CSV.

### AD-03 Patient Profile — `/admin/patients/:id`
Left card: avatar, name, address, contact, Blood Group, Height (cm), Weight (kg). Right card **Latest Case Details** (dated): Counsellor, Doctor, Pharmacist ("Pharmacist not assigned" if none), Symptoms, Disease, Medicine Name(s), BP Low, BP High, Sugar (mg/dl), Temperature (°F), Blood Oxygen Level (SpO2 %), Pulse (BPM), Hemoglobin (Hb) — missing values render `NA`. Actions: **Print** (→ AD-04), **Share** (WhatsApp `wa.me` link with a text summary). A "Previous visits" expandable list is allowed because DR-04 needs the same data (reuse component).

### AD-04 OPD Card (print) — `/admin/patients/:id/opd-card`
A4 print layout, `@media print` clean. Header: Jubicare logo, "JUBI CARE — OPD CARD", partner logo. Sections: Patient Details (Name, Patient ID, Age, Village) · Symptom Details · Prescribed Medicine Details · Disease Details · Test Suggested table (BP, Sugar, Temperature, Blood Oxygen Level, Pulse → Value) · Doctor Details (Name, Registration No., Signature image, Date, Remarks) · footer Technology Partner. Button "Print" calls `window.print()`.

### AD-05 Doctor List — `/admin/doctors`
Columns: Registration No., Name, Contact No., Address, Doctor Status (Active/Inactive badge), No. of Patient (link → AD-07), Action (👁 view AD-07, ✎ edit AD-06, 🔒 reset password). Filters: State, District, Name, Status. **Add Doctor** button. Export.

### AD-06 Doctor Add / Edit
Fields: **Partner*** (select), **Full Name***, **Registration No.***, **Contact No.***, **Applicable** (select, default "Both" **[ASSUMPTION]** options Both/Web/Mobile), **State***, **District***, Block, Village (cascading), Degree, Address, Profile Image (upload+preview), Signature (upload+preview), Description (textarea), Status toggle (Active default), plus **Username & initial Password** on create **[ASSUMPTION: required to create a login]**. Buttons: Save/Update, Cancel.

### AD-07 Doctor summary (admin view of a doctor) — `/admin/doctors/:id`
Profile card (avatar, name, contact, address, "Last Synced"). Tiles: **Total Appointment, Pending Cases, Today Cases**. Table **Pending Case** (Name, Location, BP) paginated. Table **Total Patient** (S.No., Name, Symptoms, Disease) with State/District/Name filters, paginated.

### AD-08 Counsellor List — `/admin/counsellors`
Columns: S.No., Name, Contact No., Address, State, District, Status, Action (👁, ✎, 🔒). Filters: State, District, Name, Applicant. **Add Counsellor**. Export.
### AD-09 Counsellor Add / Edit
Fields: Partner*, Full Name*, Contact No.*, State*, District*, Block, Village, Address, Signature upload, Description, Status; username/password on create. *(No Degree, no profile image.)*
### AD-10 Counsellor View — `/admin/counsellors/:id`
Profile card + table of patients registered by this counsellor: S.No., Unique Code, Patient Name, Contact No., State, District, Registration Date, Action (👁 → AD-03).

### AD-11 Pharmacist List — `/admin/pharmacists`
Columns: S.No., Name, Contact No., Address, State, District, Action (✎, 👁). Filters: State, District, Applicant. **Add Pharmacist**. Export.
### AD-12 Pharmacist Add / Edit
Fields: Partner*, Full Name*, Contact No.*, State*, District*, Block Name, **Block Access*** (multi-select chips), Village Name, **Village Access*** (multi-select chips), Image upload, Description, Status; username/password on create.
### AD-13 Pharmacist Profile — `/admin/pharmacists/:id`
Same pattern as AD-07: Total Appointment, Pending Cases, Today Cases; patient table (S.No., Unique Code, Patient Name, Contact No., Location, Action).

### AD-14 Medicine List — `/admin/medicines`
S.No., Name; filter by Medicine Name; **Add Medicine** (modal: Name*); edit inline/modal; Export. Name-only catalog (stock lives in PH-04).

### AD-15 Camp Activities — `/admin/camp-activities`
Columns: S.No., Activity Type, Name, Activity Date, Agenda of training, Location, Total Male, Total Female, Image (thumbnail → lightbox). Filters: State, District. Export. Shows **submitted** activities from CO-08.

### AD-16 Pregnant Women — `/admin/pregnant-women`
Columns: Patient ID, Name, Appointment Date, Address, Symptoms, Disease, Medicine, Contact No., Added By, Action (👁). Filters: State, District, Name. Export. **Read-only list from seed/data; no create UI [ASSUMPTION: original creation flow not visible]**.

### AD-17 Medicine Log — `/admin/medicine-log`
Status tabs with live counts: **Requested (n) · Dispatched (n) · Delivered (n)**. Filters State/District + Search. Columns: S.No., User Name (requester), Unique Code (`{DIST3}{seq}`, e.g. `CHI2884`), State, District, Date, Status badge, Action (👁 items modal, ↺ revert one step). Admin can **Dispatch** a Requested row (confirm dialog). Export.

### AD-18…AD-23 Master data (State, District, Block, Village, Disease, Symptom)
One generic CRUD page component. Header `{Entity} List (Total : N)`.
- State: State Code, Name · filter Name · Add State
- District: District Code, Name, State Name · filters State, Name · Add District
- Block: Block Code, Name, District Name, State Name · filters State, District, Name · Add Block
- Village: Village ID, Name, Block Name, District Name, State Name · filters State, District, Block, Name · Add Village
- Disease: Disease ID, Disease Name, Action ✎ · filter Name · Add Disease
- Symptom: Symptom ID, Symptom Name, Action ✎ · filter Name · Add Symptom
All: Export, pagination, edit form with the single/relevant fields + Update. Deleting is **not** in the original — do not add delete (soft-deactivate not required).

### AD-24 Patient Report — `/admin/reports/patients`
Same as AD-02 plus **Aadhaar No.** column; no Action column; filters State, District, Block, From/To; Export CSV. *The original shows the full number. Implement as original but: encrypted at rest, returned only by this endpoint to ADMIN, never logged. Masking to last-4 is a recommended hardening — log it in ASSUMPTIONS as "pending client sign-off", do not change behaviour.*

---

## 7. Counsellor screens

### CO-01 Home — `/home`
Header: avatar, "Hello, Counsellor {Name}", **Online/Offline** dot (from `navigator.onLine`), **My Profile** button (→ SH-03). Tiles (icon + number + label), in order:
1. **Appointments** (count) → CO-06
2. **Doctor to Address Appointment** (count) → CO-14
3. **Medicine to be Delivered** (count) → CO-15
4. **Pending Attendance** (shows "Pending"/"Done") → CO-07
5. **Nutrition Growth** → CO-16
6. **Smart Clinic** → CO-12
7–9. **Patient List**, **Family List**, **Camp List** → CO-04, CO-02, CO-09 **[ASSUMPTION: original home scrolled; these entry points were not visible]**
Pull-to-refresh / refresh icon in app bar.

### CO-02 Family List
Search box; list rows (Head of Household, village, contact, unique code). Top-right **Bluetooth** icon + red text "Bluetooth is not connected" when no device bridge connection (see `02` §9). Row tap → read-only family summary **[ASSUMPTION]**. "+" FAB → CO-03.

### CO-03 Family Registration
Note: "All fields are mandatory with star (*) in this screen." Avatar placeholder at top.
**Basic Details:** Head of Household*, Gender* (Male/Female/Other), What Did You Know* (Age | Date of Birth) → Age (years) + Month select (0–11) *or* DOB picker, Employment* (select), Income* (select), Contact Number* (10-digit), **Unique Code*** (3-part input `[part1][part2][member#=1]` + QR-scan icon **[ASSUMPTION on structure]**), Total Family Members* (≥1), Block* (defaults to counsellor's block), Village* (filtered by block).
**Advance Details** (toggle, collapsed by default): Aadhaar Number (12 digits, optional), Height (cm), Weight (kg), Blood Group (select), Category (General / N/A / OBC / SC / ST), Person with Disability (Yes/No), Pin Code (6 digits), State* (prefilled), District* (prefilled), Address.
**Submit** → creates Family + head-of-household Patient (member #1) → success toast → back to list. Employment/Income option lists: see `07` §3 **[ASSUMPTION]**.

### CO-04 Patient List
Search by Name (button + debounced). Rows: gender-silhouette avatar, **Name**, **Age : n**, **Village**, right side **gender** and date chip (Today / Yesterday / dd-MMM-yyyy). Infinite scroll or pagination. Row tap → read-only patient/appointment summary.

### CO-05 Fill Appointment
Note: "All fields are mandatory with star (*)". Note: "Please fill either contact number or unique code."
**Basic Details:** Name*, Gender*, What Did You Know* (Age | DOB) + Age/Month or DOB, **Contact Number** *or* **Unique Code** (at least one; if a matching patient exists, prefill and lock identity fields), Block*, Village*.
**Advance Details** (toggle): Symptoms of the Patient (multi-select from Symptom master, searchable).
**For Test Click Here** (toggle): BP Low, BP High, Sugar (mg/dl), Temperature (°F), SpO2 (%), Pulse (BPM), Hemoglobin (Hb) — all optional, numeric ranges validated.
**Other:** Send Prescription (checkbox, stored boolean **[ASSUMPTION: meaning unknown]**), Appointment Date (date picker, default today), Currently Taking Any Prescribed Medication (Yes/No), **Fees Paid or Free?*** (Paid/Free) → **Paid Amount (in Rs)*** shown only if Paid, **Doctor Assignment*** (select of active doctors in scope), Previous Prescription (camera/photo upload, 1 image), Patient Remarks (text).
**Submit** → creates appointment (creates Patient if new) → success → CO-06.

### CO-06 Appointment Status
Note: "Search appointment by mobile number or name, if already registered."
Radio **Offline Search | Online Search** (Offline uses IndexedDB cache, Online calls API). Select Village; Search (name/mobile) + button; **Search by Unique Code** + button + **QR scan icon**.
Three large cards: **New Appointments** (action card, no count → CO-05), **Assigned Appointments** (count), **Not Assigned Appointments** (count). Tapping Assigned / Not Assigned opens a list; from Not Assigned the counsellor can assign a doctor.

### CO-07 Attendance
**Attendance*** checkboxes: Doctor, Pharmacist, Driver (≥1). **Edit Location** button reveals District + Villages* selects (default = counsellor's). **Total Collection*** (₹ ≥ 0), **MMU Starting (in Km)***, **MMU Ending (in Km)*** (≥ start), **Total Run (in Km)*** (auto = end − start, read-only), **Take Photo*** (camera, max 3, previews + remove). **Save.** One log per counsellor per day; editing today's log allowed.

### CO-08 Activities
**Type*** (select **[ASSUMPTION: options]**), **Village***, **Topic*** (text), **Number of Male***, **Number of Female*** (≥0), **Take Photo*** (max 3). Buttons **Save** (draft, `status=DRAFT`) and **Submit** (`SUBMITTED`; appears in AD-15).

### CO-09 Camp List
Search + list of the counsellor's activities (type, topic, village, date, totals, status chip). Green "+" FAB → CO-08. **[ASSUMPTION: Camp List = this counsellor's activity records]**

### CO-10 Health Devices
Four required radio groups — **BP Machine***, **Sugar Machine***, **Hemoglobin Machine***, **Weight Measurement Machine*** — options: Working / Not Working / N/A / Purchase Requested. **Submit.**

### CO-11 Devices Monthly Report
Month picker; table of submissions in that month (date, 4 statuses) + summary counts per device per status. Empty state "No Data Found!". Real error state with Retry (the original showed a raw Java exception — never expose raw errors).

### CO-12 Smart Clinic
Two cards: **Family Registration** (→ CO-03) and **Checkup** (→ CO-13).
### CO-13 Checkup **[ASSUMPTION]**
Search a registered family/patient (name, contact or unique code) → opens the CO-05 form prefilled. Minimal; no new data model.

### CO-14 Doctor Case Status
Two cards: **Already Attended Cases (n)** and **Not Attended Cases (n)** across the counsellor's scope. Tapping opens the filtered list.
### CO-15 Pharmacist Case Status
Two cards: **Delivered Medicine (n)** and **Pending Delivery (n)**; tap → filtered list.
### CO-16 Nutrition Growth
**Placeholder page** ("This module is being defined") — the original screen was not provided. Do not invent fields.

---

## 8. Doctor screens

### DR-01 Home
Avatar, "Hello, {Name}", Online dot, My Profile. Tiles: **Pending Patient (n)** → DR-02, **Attended Cases (n)** → DR-03 (filter attended). Refresh icon.
### DR-02 Pending Cases
Cards grouped by **district** (e.g. "51 — Pune Talegaon"): count + district name. Tap → DR-03 filtered to that district & pending.
### DR-03 Patient List
Search by Name; list as CO-04, scoped to this doctor's assigned appointments; tabs/filter Pending | Attended. Tap → DR-04 (pending) or DR-05 (attended).
### DR-04 Case Details (core clinical form)
Top button **"Click Here for View Patient Previous History ›"** → modal/list of previous appointments (date, symptoms, disease, medicines, remarks).
Read-only: Name, Age (in years), Contact Number (+ tap-to-call `tel:` icon).
**Advance Details** (toggle): Gender, Height, Weight, Blood Group, Pin Code, State*, District*, Block*, Village*, Address (read-only), Symptom (read-only, from intake).
**For Test Click Here** (toggle): BP Low, BP High, Sugar, Temperature, SpO2, Pulse, Hemoglobin (editable, default `NA`).
**To be Filled by Doctor** (section header with amber dot): **Select Disease*** (searchable multi-select chips — original lists show several diseases per case), **Prescription*** (+ button adds a line: Medicine* searchable + Quantity* ≥1; lines removable), **Remarks by Doctor**. **Submit** (requires disease; prescription required per original `*` — allow zero lines only if the doctor explicitly confirms "No medicine" **[ASSUMPTION]**).
### DR-05 Case recap (modal)
Appointment on (dd-MM-yyyy), Disease, Remarks by Doctor, table **Medicine | Quantity**, **Close**.

## 9. Pharmacist screens (screens were not captured in the original — **[ASSUMPTION]**, derived from Admin pharmacist module, Pharmacist Case Status and Medicine Log)

### PH-01 Home
Tiles: **Pending Delivery (n)** → PH-02, **Delivered Medicine (n)** → PH-06, **Medicine Stock** → PH-04, **Medicine Requests** → PH-05.
### PH-02 Pending Delivery (list)
Search by patient name; rows with patient, village, date, # medicine lines. Tap → PH-03.
### PH-03 Dispense
Patient header + prescription table (Medicine, Quantity) + doctor name/remarks. Button **Mark as Delivered** (confirm dialog) → `deliveryStatus=DELIVERED`; decrements stock if stock row exists (never below 0; warn if insufficient but still allow).
### PH-04 Medicine Stock
Table: Medicine, Quantity on hand (editable by pharmacist). Search. *(Minimal location stock; no batches/expiry — not in original.)*
### PH-05 Medicine Requests
Create request (multi-line: Medicine + Quantity) → `REQUESTED`; list of own requests with status; **Confirm Received** on `DISPATCHED` → `DELIVERED`.
### PH-06 Delivery Status
Cards **Delivered Medicine (n)** / **Pending Delivery (n)**; tap → filtered list.

---

## 10. Cross-cutting behaviour

- **Offline (parity-level):** *Download Master Data* caches master data + scoped patients/appointments in IndexedDB. **Offline Search** in CO-06 and patient lookups in CO-05 use the cache. **Creating/submitting records requires connectivity**: show a clear "You're offline" message and keep form state. No sync queue (explicitly out of scope).
- **Online/Offline indicator** on field-role home screens.
- **Photos:** camera capture via `<input type="file" accept="image/*" capture>` (works in browser and Capacitor WebView); client-side compress to ≤1600px/JPEG 0.8 before upload; max 3 where stated.
- **QR scan:** component `QrScanButton` — uses `BarcodeDetector`/`getUserMedia` if available, else shows manual-entry fallback. Native plugin wiring is left to the Capacitor phase.
- **Bluetooth devices:** a `DeviceBridge` interface with a `MockDeviceBridge` (default) and a stub `CapacitorBleBridge`. UI only shows connection state and (when connected) a "Read from device" action next to vitals fields. No real device protocol work in the prototype.
- **Dates:** store UTC; display `dd-MM-yyyy` (lists) and `dd-MMM-yyyy` (profile/OPD). Timezone `Asia/Kolkata`.
- **Currency:** ₹, Indian digit grouping.
- **Export CSV:** server-generated, honours current filters, UTF-8 with BOM, header row, filename `{entity}-{yyyyMMdd}.csv`.
- **Validation messages** are field-level and human ("Contact number must be 10 digits").
- **Empty / loading / error states** are mandatory on every data view.
- **No delete** operations anywhere (original has none).
