<p align="center">
  <img src="./public/logo-banner.svg" alt="PranaTPL Logo" width="420" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-09090B?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-09090B?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8_strict-2563EB?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-09090B?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Firebase-Firestore_asia--south1-D97706?style=flat-square&logo=firebase&logoColor=white" alt="Firebase Firestore Mumbai" />
  <img src="https://img.shields.io/badge/Compute-Vercel_bom1-09090B?style=flat-square&logo=vercel&logoColor=white" alt="Vercel Mumbai bom1" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/SMS_Protocol-31B_%2F_51_Chars-DC2626?style=flat-square" alt="31-Byte 51-Char SMS Protocol" />
  <img src="https://img.shields.io/badge/NRCeS_FHIR-R4_IG_v6.5.0-059669?style=flat-square" alt="NRCeS HL7 FHIR R4 IG v6.5.0" />
  <img src="https://img.shields.io/badge/Privacy-DPDP_Sec_7(f)_%26_6-09090B?style=flat-square" alt="DPDP Act 2023" />
  <img src="https://img.shields.io/badge/Good_Samaritan-MV_Act_Sec_134A-059669?style=flat-square" alt="MV Act Section 134A" />
  <img src="https://img.shields.io/badge/Accessibility-GIGW_3.0_%2F_WCAG_AA-2563EB?style=flat-square" alt="GIGW 3.0 WCAG 2.1 AA" />
  <img src="https://img.shields.io/badge/Tests-Vitest_36%2F36-059669?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 36/36 Passing" />
</p>

<p align="center">
  Offline-resilient pre-hospital trauma triage and capability-weighted hospital routing platform.
</p>

<p align="center">
  <a href="#system-overview">Overview</a> |
  <a href="#workspaces">Workspaces</a> |
  <a href="#core-technical-capabilities">Architecture</a> |
  <a href="#local-development--verification">Local Setup</a> |
  <a href="#cloud-deployment-india-residency">Deployment</a> |
  <a href="#post-pilot-sovereign-governance--attribution">Governance</a>
</p>

---

## System Overview

Road crash mortality in India is growing deadlier: per the Road Safety Hackathon 2027 Theme 3 brief, national crash severity reached **36.3 deaths per 100 accidents in 2024** (up from **21.6 in 2005**). In Odisha, statewide crash severity has reached **50.7 deaths per 100 crashes** (MoRTH reports). Secondary inter-hospital transfer delays and nearest-hospital routing that ignores live emergency department readiness compound these fatalities, wasting critical minutes inside the Golden Hour along high-speed corridors such as NH-16.

PranaTPL resolves these gaps in one deterministic Next.js 15 App Router system backed by Firebase Firestore (`asia-south1`, Mumbai) and serverless compute pinned to Mumbai (`bom1`), surviving total cellular data loss with a 51-character GSM-7 SMS packet and zero-network QR handoff.

### Hackathon Rule Alignment (Theme, Users & Post-Pilot Plan)

- **Theme (Rule 05):** **Theme 3: Emergency Care that Saves Crash Victims** (covering emergency alerts, ambulance routing, first-responder tools, trauma-care readiness, and a crash-detection-ready 31-byte wire protocol).
- **Road users protected:** Primarily two-wheeler riders (`44.5%` of fatalities in 2022 and `44.8%` in 2023, MoRTH), pedestrians, three-wheeler and car occupants, and highway crash victims along rural and National Highway corridors.
- **Who uses and deploys it (Rule 04):** Bystanders and Good Samaritans (`/triage`), 108/112 ERSS dispatchers (`/dispatch`), hospital ER nodal officers (`/hospital`), and state health/transport agencies (NHM Odisha, OCAC/OSDC, MoRTH) for post-pilot operation.
- **Honest reporting & reproducibility (Rules 02 & 03):** Every demo flow executes directly from this repository (`npm test`, `npm run typecheck`, `npm run build`, `/diagnostics`). Limitations at night, in rain, on rural dead-zone roads, and heuristic model assumptions are disclosed explicitly below and inside `/diagnostics`.

---

## Workspaces

| Route | Role | Key Capabilities |
| :--- | :--- | :--- |
| `/` | Operational Hub | Video hero with live interactive routing & SMS preview, 3-step operational flow, workspace launcher |
| `/triage` | Field Responder / Bystander PWA | High-contrast dark mode, 8 corridor languages, hands-free voice triage (BHASHINI-ready), offline 51-char SMS, QR handoff, dual-track privacy |
| `/dispatch` | 108 / 112 Dispatch Command | Live Leaflet corridor map (OSRM + 15-pt Bezier fallback), environmental multipliers, SMS webhook / TRAI DLT split panel, Secondary IHT escalation |
| `/hospital` | Receiving ER Console | 2-tap capacity heartbeat (`GREEN`/`AMBER`/`RED`, CT, Blood, beds), atomic Accept Arrival (`TMS 2.0` ID), Redirect Referral, standby checklist, PM-RAHAT 24h/48h clocks, FHIR R4 & eDAR JSON exports |
| `/board` | Operations Wallboard | Aggregate trauma bed KPIs, accessible `CT`/`Blood` readiness pills, 30-minute stale-heartbeat watchdog |
| `/diagnostics` | Engineering Verification Console | Live 18-assertion browser test runner, 31-byte SMS hex inspector & bit-flip tester, 8-item failure-mode matrix, OSDC / NIC MeghRaj blueprint & unit economics |
| `/legal` | Legal, Privacy & Compliance Hub | DPDP Act 2023 Section 7(f) notice, MV Act Section 134A note, medical disclaimer, terms, Apache 2.0 license & attributions |

---

## Core Technical Capabilities

- **31-Byte / 51-Char GSM-7 SMS Protocol (`src/lib/codec/smsProtocol.ts`):** Packs protocol version, incident ID, coordinates (`1e-7` deg), live UTC Unix epoch, sensor kinematics (`0xFF` sentinel when unmeasured in manual bystander entry), 16-bit clinical triage bitmask, salted reporter hash, Rah-Veer opt-in bit, and `CRC-16/CCITT-FALSE` into 31 big-endian bytes Base64-encoded as `PRANA1|<44 chars>` (109 chars remaining in one GSM-7 segment). Rejects single-character corruption with `ChecksumMismatchError` and flags epochs older than 24 hours (`isStaleEpoch`).
- **Capability-Capped Survival Router (`src/lib/routing/survivalEngine.ts`):** Classifies incidents into `HEAD_NEURO`, `HEMORRHAGE`, and `MODERATE` tiers with injury-specific capability ceilings (`tplRequired`), Level-1 overtriage dampening (`gammaOvertriage = 0.85`), live ER surge penalties (`AMBER: +15m`, `RED: +45m`), PM-RAHAT cashless priority (`+15m` friction when non-empanelled), and AIS-125 ambulance tiering (`TYPE_D_ALS`, `TYPE_C_BLS`, optional `TYPE_A_MFR` tag, `TYPE_B_PTV` excluded).
- **Multilingual Voice & Offline Handoff:** Supports 8 corridor languages (`en`, `or`, `hi`, `bn`, `te`, `ta`, `mr`, `kn`), deterministic keyword parsing (`src/lib/triage/voiceParser.ts`), a typed `BhashiniPipelineAdapter` slot (`NEXT_PUBLIC_BHASHINI_API_URL`), and zero-network QR code handoff (`errorCorrectionLevel: "M"`).
- **Dual-Track Statutory Privacy:** Track A (default, zero PII) generates an MV Act Section 134A (G.S.R. 594(E)) Proof-of-Aid receipt using only a salted SHA-256 hash. Track B (explicit opt-in) collects optional Name/Mobile strictly client-side under DPDP Act 2023 Section 6 consent to produce a printable MoRTH Rah-Veer acknowledgement form without embedding PII in the SMS broadcast.
- **Clinical Interoperability:** Generates deterministic NRCeS ABDM HL7 FHIR R4 IG v6.5.0 `DocumentBundle` JSON (`Composition`, zero-PII `Patient`, `EMER` `Encounter`, LOINC/SNOMED `Observation` entries with `dataAbsentReason: "not-performed"` for manual kinematics, and STAT `ServiceRequest` orders) alongside `MoRTH-eDAR-PreReport-v1.0` JSON.

---

## Verified NH-16 Routing Matrix (Monsoon Rain 1.35x + Night 1.15x)

| Crash Profile (`20.1720, 85.6890`) | Naive Nearest | PranaTPL Optimal | AIS-125 Class | Outcome |
| :--- | :--- | :--- | :--- | :--- |
| Severe Head / Neuro Trauma | CHC Jatni (+75m transfer) | **AIIMS Bhubaneswar** | `TYPE_D_ALS` | Eliminates secondary transfer |
| Active / Massive Hemorrhage | CHC Jatni (+60m transfer) | **DHH Khordha** | `TYPE_D_ALS` | Blood bank ready, PM-RAHAT, anti-overtriage |
| Moderate Trauma / Limb Fracture | CHC Jatni | **DHH Khordha** | `TYPE_C_BLS` | Preserves Level-1 apex capacity |

---

## Local Development & Verification

```bash
npm install
cp .env.local.example .env.local
npm test
npm run typecheck
npm run build
npm run dev
```

Automated verification suite:
- **Unit & Integration Tests:** `8/8` Vitest files (`36/36` assertions passing, including a 120-scenario NH-16 corridor simulation benchmark and simulated `t_pickup` invariance check)
- **Live Browser Diagnostics (`/diagnostics`):** `18/18` real-function checks executing client-side

---

## Cloud Deployment (India Residency)

1. **Vercel (`bom1` - Mumbai):** `vercel.json` pins serverless functions to `["bom1"]`. Set all `NEXT_PUBLIC_FIREBASE_*` variables plus optional `SMS_WEBHOOK_SECRET`, `NEXT_PUBLIC_SMS_GATEWAY_NUMBER`, `NEXT_PUBLIC_BHASHINI_API_URL`, and `NEXT_PUBLIC_GITHUB_URL` in project settings.
2. **Firebase Firestore (`asia-south1` - Mumbai):** Create a Firestore database in `asia-south1` and deploy `firestore.rules` to enforce field allowlists, immutable identity/telemetry fields, monotonic status progression, and default-deny access.
3. Clients use `persistentLocalCache` with `persistentMultipleTabManager()` so multi-tab sessions and offline PWAs continue cleanly without persistence conflicts.

---

## Live Cellular SMS Bridge Setup

Configure `capcom6/android-sms-gateway` (or compatible bridge) to forward inbound SMS events (`sms:received`) to:

```text
POST https://<deployment-host>/api/sms/webhook
Header: x-webhook-secret: <SMS_WEBHOOK_SECRET>
```

The endpoint extracts the 51-char `PRANA1|...` token via regex, validates CRC-16 (HTTP `422` on mismatch), hashes `phoneNumber` with SHA-256 (never stored or returned), runs survival routing, and responds with HTTP `201`.

---

## Evidence Context (Published Data & Reproducible Simulation)

- **Hackathon Theme 3 & MoRTH National Data:** India crash severity rose to **36.3 deaths per 100 accidents in 2024** (up from **21.6 in 2005**). MoRTH *Road Accidents in India* reports **1,68,491** fatalities in 2022 (**44.5%** two-wheelers) and **1,72,890** in 2023 (**44.8%** two-wheelers).
- **Odisha Context:** Odisha's statewide crash severity reached **50.7 deaths per 100 crashes** (MoRTH reports). State health department reviews report **108 Emergency Medical Ambulance Service** average response times improved to **under 20 minutes** overall (down from ~30 min), though rural/remote pockets remain longer.
- **Peer-Reviewed Indian Trauma Literature (PubMed / PMC):**
  - Published Indian tertiary/rural RTA studies report only **8% to 20.6%** of crash victims arriving within the 60-minute Golden Hour (**79% to 92%** arrive after 60 minutes), with median total injury-to-hospital delays often reaching **~156 to 180 minutes** driven by informal transport and secondary CHC/PHC referral cascades.
  - Component audits report initial first medical contact averaging **~25 +/- 16 min**, and secondary transfer audits (including AIIMS/AITSC-aligned studies) document missing en-route stabilization and documentation during inter-hospital referrals.
- **Reproducible 120-Scenario NH-16 Simulation (`tests/sensitivityBenchmark.test.ts`):**
  - Evaluated **40 evenly sampled points** along the Khordha-to-Bhubaneswar NH-16 corridor (`lat 20.155-20.285`, `lon 85.625-85.825`) across all 3 trauma profiles in **Monsoon Rain (1.35x) + Night (1.15x)** via `npm test`:
    - **`HEAD_NEURO`:** Rerouted past naive nearest in **27/40 points (67.5%)**, saving an average **`+57.3 min`** in modeled time-to-definitive-care (range **`-1.5m` to `+87.2m`**).
    - **Apex capacity preserved (AIIMS BBSR avoided):** **21/40 (52.5%)** on `HEMORRHAGE` and **40/40 (100%)** on `MODERATE`.
    - **Dynamic CT-offline diversion:** Verified safe rerouting to another CT-operational hospital when apex status is forced to `RED` / CT offline.
  - *Transparency note:* This is a **deterministic software simulation** using seeded facility data and heuristic parameters, **not** a clinical trial or human-subject study. Live EMT/bystander usability trials remain planned for the 90-day pilot.

---

## Model Assumptions & Known Operational Boundaries

- **Heuristic readiness parameters (uncalibrated):** Logistic curve constants (`k`, `tau`, `beta`), transfer penalties (`+75m` neuro, `+60m` hemorrhage), and rain (`1.35x`) / night (`1.15x`) multipliers are illustrative heuristic parameters, not yet fitted to a peer-reviewed Indian trauma registry. UI readouts are explicitly labeled **Readiness Index / Modeled Odds (heuristic)**, not clinical mortality guarantees.
- **Ambulance pickup time (`t_pickup`) simulated toggle & AIS-140 roadmap:** Default routing evaluates *Crash to Hospital* (`t_drive + t_queue + Δt_transfer`). `/dispatch` now includes an optional **Simulate 108 Pickup (`t_pickup`)** toggle using seeded NH-16 staging posts to show the full equation `t_pickup + t_drive + t_queue + Δt_transfer` and honest Golden Hour readiness decay (hospital ranking delta remains invariant). Production replaces simulated staging pins with live AIS-140 GPS fleet telemetry.
- **Deliberate human-first capture:** Although the 31-byte SMS wire format reserves `peakImpactG10`, `deltaVKmh`, and `tiltDeg` (encoded as `0xFF` sentinels when unmeasured), the live PWA intentionally relies on human triage taps to prevent false-positive 108/112 alert floods from potholes, speed breakers, and dropped phones.
- **ER heartbeat compliance & adoption:** Busy ER staff may skip updates during surges. Beyond the automated 30-minute `STALE` watchdog (which dampens live bed weight back to baseline TPL), pilot deployments tie active heartbeat freshness to PM-RAHAT cashless referral routing, trigger diversion prompts after unacknowledged alerts, and retain 108 voice-radio fallback.
- **Carrier & dead-zone behavior:** Direct SMS to `112` is restricted for BSNL subscribers in several states; inbound P2P SMS targets a carrier-neutral 10-digit Virtual Long Code (`NEXT_PUBLIC_SMS_GATEWAY_NUMBER`), with offline scannable QR handoff for arriving EMTs.
- **Routing API resilience:** Public OSRM enforces 1 req/s rate limits; `/api/osrm` applies a 10-minute route cache (live responses only, `no-store` on fallbacks), 3000ms timeout, and automatic 15-waypoint Bezier fallback.
- **Pending field validation:** All 9 NH-16 hospital profiles are seeded baseline records. Real-world validation still planned for the pilot includes timed bystander usability trials (English/Odia/Hindi), live physical SIM SMS forwarding to `/api/sms/webhook`, and structured ER/108 clinician sign-off.

---

## 90-Day Single-Corridor Pilot Plan & Illustrative Cost

| Item | 90-Day Estimate (INR) | Notes |
| :--- | :---: | :--- |
| 10-digit Virtual Long Code + DLT registration | Rs 6,000 - 12,000 | Carrier-neutral inbound SMS across Jio/Airtel/Vi/BSNL |
| Cloud hosting & managed database (`bom1` / `asia-south1`) | Rs 8,000 - 18,000 | Standalone container + PostGIS / Firestore |
| Self-hosted OSRM / Valhalla instance | Rs 6,000 - 12,000 | Eliminates public 1 req/s rate limit |
| Field onboarding & 108 / ER tablet briefing | Rs 10,000 - 20,000 | Zero new victim hardware required |
| **Total 90-Day Corridor Pilot** | **Rs 30,000 - 62,000** | Software-only pilot on existing smartphones and ER screens |

*Illustrative planning estimate only; actual procurement costs vary by state telecom and hosting contracts.*

**Scalability & Multi-State Cost:** Steady-state recurring cost is **~Rs. 60,000 / district / year** (~Rs. 5,000/mo for compute, DLT SMS, and OSM/OSRM; Rs. 0 citizen hardware CAPEX). Any Indian state can replace the `NH16_HOSPITALS` registry in `src/lib/data/nh16Hospitals.ts` with its own ABDM HFR JSON or CSV export matching the `HospitalFacility` schema (`id, lat, lon, tplScore, CT/Blood/Neuro, beds`) with zero routing, SMS, FHIR, or UI code changes.

---

## Post-Pilot Sovereign Governance, Credits & License

- **Migration Target:** Containerized Next.js (`output: "standalone"`) on Odisha State Data Centre (OSDC - OCAC) / NIC MeghRaj with PostgreSQL 16 + PostGIS, Redis/Socket.IO, Jasmin SMPP v3.4 trunk, self-hosted OSRM/Valhalla, and 108/112 ERSS WDT integration.
- **Open Standards & Data Sources:** MoRTH *Road Accidents in India* (2022, 2023), CoERS Trauma Preparedness Level (TPL) framework, MoRTH eDAR & PM-RAHAT guidelines, MV Act Section 134A (G.S.R. 594(E)), DPDP Act 2023 Section 6 & Section 7(f), NRCeS ABDM HL7 FHIR R4 IG v6.5.0, LOINC, SNOMED CT, AIS-125 ambulance standards, and TRAI DLT guidelines.
- **Open-Source Software & Map Credits:** OpenStreetMap contributors, CARTO basemap tiles, OSRM, Leaflet, Next.js, React, Firebase v11, Tailwind CSS, Vitest, Lucide icons, `qrcode`, and `capcom6/android-sms-gateway` (optional bridge).
- **License:** Apache License, Version 2.0 (see [LICENSE](./LICENSE)).
