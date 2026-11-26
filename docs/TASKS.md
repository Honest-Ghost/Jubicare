# TASKS — build plan & tracker

Build mode (approved 2026-11-27): **hybrid**. The orchestrator builds Phase 0–1 and all mock services; three parallel streams build the feature screens; the orchestrator reviews every stream against `01`/`05` and runs QA + handoff.

Streams: **ORC** = orchestrator · **ADM** = Admin screens · **COU** = Counsellor screens · **DPH** = Doctor + Pharmacist + Profile.

| ID | Task | Owner | Depends on | Refs | Status |
|---|---|---|---|---|---|
| T-00 | Workspace, tooling, aliases, env, lint gates, docs scaffolding | ORC | — | 02 §1–2 | in progress |
| T-01 | Contracts: enums, constants, options, every schema, endpoint catalog | ORC | T-00 | 04 all, 03, 07 §3 | todo |
| T-02 | OpenAPI generator from endpoint catalog | ORC | T-01 | 04, 02 §1 | todo |
| T-03 | Mock core: Dexie DB, seed generator, router, interceptor, envelopes, latency | ORC | T-01 | 02 §3, 03, 07 §1 | todo |
| T-04 | Mock auth (captcha, login, refresh, logout, me, lockout), scope, master, uploads/files | ORC | T-03 | 04 §1,2,10 | todo |
| T-05 | Mock families/patients/reports | ORC | T-04 | 04 §4 | todo |
| T-06 | Mock appointments/cases (state machine, counts) | ORC | T-05 | 01 §3, 04 §5 | todo |
| T-07 | Mock dispensing, stock, medicine requests | ORC | T-06 | 04 §6 | todo |
| T-08 | Mock field ops (attendance, activities, device reports, pregnant) | ORC | T-04 | 04 §7 | todo |
| T-09 | Mock dashboard + home + staff | ORC | T-06 | 04 §3,8,9 | todo |
| T-10 | Theme/tokens, shells (Auth/Admin/Field), routing + guards + 403/404 | ORC | T-00 | 05 §1–2, SH-02 | todo |
| T-11 | AuthStore, ApiClient, interceptors, SH-01 login | ORC | T-04, T-10 | SH-01 | todo |
| T-12 | Shared components (05 §4) + list/store infrastructure | ORC | T-10 | 05 §3–4 | todo |
| T-13 | SH-04 master sync + offline DB, device bridge, online status | ORC | T-11 | SH-04, 01 §10, 02 §9 | todo |
| T-20 | AD-01 Dashboard | ADM | T-09, T-12 | AD-01 | todo |
| T-21 | AD-02/03/04/24 Patients, profile, OPD card, report | ADM | T-05, T-12 | AD-02,03,04,24 | todo |
| T-22 | AD-05…AD-13 Staff lists, forms, summaries | ADM | T-09, T-12 | AD-05…13 | todo |
| T-23 | AD-14, AD-18…AD-23 Master CRUD | ADM | T-04, T-12 | AD-14,18–23 | todo |
| T-24 | AD-15 Camp activities, AD-16 Pregnant women, AD-17 Medicine log | ADM | T-07, T-08 | AD-15,16,17 | todo |
| T-30 | CO-01 Home, CO-14/15 case status, CO-16 placeholder | COU | T-09, T-12 | CO-01,14,15,16 | todo |
| T-31 | CO-02/03 Families + registration | COU | T-05 | CO-02,03 | todo |
| T-32 | CO-04/05/06/12/13 Patients, appointment, status, smart clinic, checkup | COU | T-06, T-13 | CO-04,05,06,12,13 | todo |
| T-33 | CO-07…CO-11 Attendance, activities, camp list, devices, monthly report | COU | T-08 | CO-07…11 | todo |
| T-40 | DR-01…DR-05 Doctor | DPH | T-06, T-12 | DR-01…05 | todo |
| T-41 | PH-01…PH-06 Pharmacist | DPH | T-07, T-12 | PH-01…06 | todo |
| T-42 | SH-03 My Profile | DPH | T-11 | SH-03 | todo |
| T-50 | Unit + contract/RBAC/scope tests | ORC | T-09 | 02 §8 | todo |
| T-51 | Playwright J1–J4 @ 390×844 + 1440×900, screenshots 390/768/1440 | ORC | T-20…T-42 | 07 §4 | todo |
| T-52 | Handoff pack (openapi, DDL, seed json/sql, rules, requirements, examples, onboarding) | ORC | T-02, T-09 | 06 A9 | todo |
| T-53 | Capacitor 8 config, `cap:sync`, MOBILE_BUILD.md | ORC | T-10 | 02 §10 | todo |
| T-54 | Mock-free production build check | ORC | T-11 | 00 §2 | todo |
| T-60 | Final verification, QA_REPORT.md, sync to client folder | ORC | all | 00 §2, 07 §5 | todo |
