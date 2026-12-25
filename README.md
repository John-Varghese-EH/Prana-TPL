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
  <img src="https://img.shields.io/badge/Tests-Vitest_31%2F31-059669?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 31/31 Passing" />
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

Road crash mortality in India is compounded by secondary inter-hospital transfer delays and nearest-hospital routing that ignores live emergency department readiness. On high-speed corridors such as NH-16 in Odisha (50.7 deaths per 100 crashes, with severe secondary referral delays), routing an unresponsive head-trauma patient to a facility without a 24x7 CT scanner or neurosurgery team wastes critical minutes inside the Golden Hour.

PranaTPL resolves these gaps in one deterministic Next.js 15 App Router system backed by Firebase Firestore (`asia-south1`, Mumbai) and serverless compute pinned to Mumbai (`bom1`), surviving total cellular data loss with a 51-character GSM-7 SMS packet and zero-network QR handoff.

---

## Workspaces

| Route | Role | Key Capabilities |
| :--- | :--- | :--- |
| `/` | Operational Hub | Video hero with live interactive routing & SMS preview, 3-step operational flow, workspace launcher |
| `/triage` | Field Responder / Bystander PWA | High-contrast dark mode, 8 corridor languages, hands-free voice triage (BHASHINI-ready), offline 51-char SMS, QR handoff, dual-track privacy |
| `/dispatch` | 108 / 112 Dispatch Command | Live Leaflet corridor map (OSRM + 15-pt Bezier fallback), environmental multipliers, SMS webhook / TRAI DLT split panel, Secondary IHT escalation |
| `/hospital` | Receiving ER Console | 2-tap capacity heartbeat (`GREEN`/`AMBER`/`RED`, CT, Blood, beds), atomic Accept Arrival (`TMS 2.0` ID), Redirect Referral, standby checklist, PM-RAHAT 24h/48h clocks, FHIR R4 & eDAR JSON exports |
| `/board` | Operations Wallboard | Aggregate trauma bed KPIs, accessible `CT`/`Blood` readiness pills, 30-minute stale-heartbeat watchdog |
| `/diagnostics` | Engineering Verification Console | Live 18-assertion browser test runner, 31-byte SMS hex inspector & bit-flip tester, failure-mode matrix, OSDC / NIC MeghRaj blueprint & unit economics |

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
- **Unit & Integration Tests:** `7/7` Vitest files (`31/31` assertions passing)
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

## Known Operational Boundaries

- Static weather (`1.35x`) and night (`1.15x`) multipliers do not detect localized waterlogging or unmapped roadblocks; state deployments migrate to self-hosted Valhalla/OSRM with live edge penalties.
- Direct SMS to `112` is restricted for BSNL subscribers in several states; inbound P2P SMS targets a carrier-neutral 10-digit Virtual Long Code (`NEXT_PUBLIC_SMS_GATEWAY_NUMBER`).
- ER capacity heartbeats older than 30 minutes trigger a `STALE` watchdog warning on `/board` and `/dispatch` and dampen live bed confidence toward baseline TPL.
- Public OSRM enforces 1 req/s rate limits; `/api/osrm` applies a 10-minute route cache, 3000ms timeout, and automatic 15-waypoint Bezier fallback.

---

## Post-Pilot Sovereign Governance & Attribution

- **Migration Target:** Containerized Next.js (`output: "standalone"`) on Odisha State Data Centre (OSDC - OCAC) / NIC MeghRaj with PostgreSQL 16 + PostGIS, Redis/Socket.IO, Jasmin SMPP v3.4 trunk, self-hosted OSRM/Valhalla, and 108/112 ERSS WDT integration.
- **Open Standards & Dependencies:** OpenStreetMap / OSRM, Leaflet, Next.js, React, Firebase v11, Tailwind CSS, Vitest, Lucide icons, `qrcode`, NRCeS ABDM HL7 FHIR R4 IG v6.5.0, LOINC, SNOMED CT, CoERS Trauma Preparedness Level (TPL) framework, and MoRTH eDAR / PM-RAHAT guidelines.
