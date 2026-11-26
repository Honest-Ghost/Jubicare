# Jubicare Prototype — Antigravity Multi-Agent Kit

Everything an Antigravity multi-agent run needs to build a **complete, demo-ready prototype** of the Jubicare rebuild: one responsive **Angular** app (admin + counsellor + doctor + pharmacist) running on an **in-app mock backend**, plus a **Backend Handoff Pack** so your PHP + MySQL developer can build the real API after the client approves.

## Files

| File | Purpose |
|---|---|
| `00_MASTER_PROMPT.md` | **Paste this into the Manager/orchestrator agent.** Rules, definition of done, phases |
| `01_PRODUCT_SPEC.md` | Roles, workflow, state machines, every screen (SH/AD/CO/DR/PH IDs) with fields & behaviour |
| `02_ARCHITECTURE_AND_STANDARDS.md` | Angular stack, repo layout, mock-backend design, clean-code and security rules |
| `03_DATA_MODEL.md` | MySQL/MariaDB DDL + invariants (mock tables mirror it; exported for the PHP developer) |
| `04_API_CONTRACT.md` | Every endpoint, envelopes, errors, RBAC matrix, PHP implementation notes |
| `05_UI_UX_SPEC.md` | Design tokens, shells, patterns, component inventory, accessibility, performance |
| `06_AGENT_PLAYBOOK.md` | 9 agents, file ownership, phase gates, copy-paste prompt per agent |
| `07_SEED_AND_QA.md` | Seed data, option lists, 4 end-to-end journeys, acceptance checklist, demo script |

## How to run it

1. Create an empty project folder, add these eight files under `docs/` and open the folder as the workspace in Antigravity.
2. In the Manager, start a new task with: *"Read `docs/00_MASTER_PROMPT.md` and follow it exactly."* (or paste its contents).
3. Review the **plan artifact** it produces (`docs/TASKS.md`): every screen ID and endpoint group should map to a task and an owner. Approve it.
4. Let Phase 0 finish, then Phases 1–3 run in parallel. At each gate (`06 §2`) check the diff against the docs using the review checklist in `06 §7`.
5. If your Antigravity version supports workspace-level rules or standing instructions, also register `02_ARCHITECTURE_AND_STANDARDS.md` §5 and §7 there; otherwise the master prompt already tells every agent to read it.
6. Finish by running the commands in `00 §2` yourself and walking the demo script in `07 §6`.

## Decisions baked in (change them in the docs before running if you disagree)
- **Parity only** — no features beyond the original app. Ambiguities are logged in `docs/ASSUMPTIONS.md`.
- **Angular + Material + Tailwind**, signals/standalone; **mock backend inside the app** (HTTP interceptor + IndexedDB) so swapping to PHP means changing `apiBaseUrl` only.
- **Contract-first**: Zod schemas → generated `openapi.yaml`; business rules written as documented pure functions (the PHP developer's reference).
- **Case = Appointment** in the data model; Patient ID = row ID (starts 1618001); IDs are strings in JSON.
- Capacitor is **configured, not built** (APK optional).

## Intentionally not in the prototype
Real authentication/storage, SMS/WhatsApp APIs (only a `wa.me` link), real Bluetooth protocols (mock bridge), full offline sync (offline *search* only), Nutrition Growth (placeholder page), i18n, dark mode.

## Known open questions to take back to the client (also seeded into `ASSUMPTIONS.md`)
Smart Clinic/Checkup behaviour · Nutrition Growth · how pregnant women are registered · Unique Code structure · Employment/Income/Activity-type option lists · Pharmacist screens (inferred) · meaning of "Applicable" and "Send Prescription" · Camp List vs Activities · full-number national ID display in the Patient Report (hardening recommended).
