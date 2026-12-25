# PranaTPL

Offline-resilient pre-hospital trauma triage and capability-weighted hospital routing platform for emergency medical services.

## System Overview

Road crash mortality in India is compounded by secondary inter-hospital transfer delays and nearest-hospital routing that ignores live emergency department readiness. On high-speed corridors such as NH-16 in Odisha (50.7 deaths per 100 crashes, with severe secondary referral delays), routing an unresponsive head-trauma patient to a facility without a 24x7 CT scanner or neurosurgery team wastes critical minutes inside the Golden Hour.

PranaTPL connects four synchronized operational surfaces on a single Next.js 15 App Router codebase backed by Firebase Firestore (`asia-south1`) and serverless compute pinned to Mumbai (`bom1`):

- `/triage`: High-contrast dark-mode offline PWA for bystanders and EMTs (8 Indian languages, hands-free voice triage, QR handoff, dual-track statutory privacy).
- `/dispatch`: Live 108/112 command console comparing nearest-hospital vs. capability-weighted routing over OSRM with automatic 15-waypoint Bezier fallback, environmental multipliers, TRAI DLT P2P/A2P panel, and Secondary IHT escalation.
- `/hospital`: Receiving ER console with 2-tap capacity heartbeat, atomic arrival acceptance (`TMS 2.0` ID + clamped bed decrement), structured diversion redirection, interactive standby checklist, PM-RAHAT 24h/48h clocks, and NRCeS FHIR R4 / Police eDAR JSON exports.
- `/board`: Operations Wallboard displaying live trauma bed KPIs, `CT`/`Blood` readiness pills, and a 30-minute stale-heartbeat watchdog.
- `/diagnostics`: Interactive 18-assertion live browser verification runner, 31-byte SMS hex/bit-field inspector with bit-flip corruption testing, operational boundary matrix, and OSDC / NIC MeghRaj migration blueprint.

## Core Technical Capabilities

- **31-Byte / 51-Char GSM-7 SMS Protocol (`src/lib/codec/smsProtocol.ts`):** Packs protocol version, incident ID, coordinates, live UTC Unix epoch, sensor kinematics (`0xFF` sentinel when unmeasured in manual bystander entry), 16-bit clinical triage bitmask, salted reporter hash, Rah-Veer opt-in bit, and `CRC-16/CCITT-FALSE` into 31 big-endian bytes Base64-encoded as `PRANA1|<44 chars>`. Rejects any single-character corruption with `ChecksumMismatchError` and flags epochs older than 24 hours (`isStaleEpoch`).
- **Capability-Capped Survival Router (`src/lib/routing/survivalEngine.ts`):** Classifies incidents into `HEAD_NEURO`, `HEMORRHAGE`, and `MODERATE` tiers with injury-specific capability ceilings (`tplRequired`), Level-1 overtriage dampening (`gammaOvertriage = 0.85`), live ER surge penalties (`AMBER: +15m`, `RED: +45m`), PM-RAHAT cashless priority (`+15m` friction when non-empanelled), and AIS-125 ambulance tiering (`TYPE_D_ALS`, `TYPE_C_BLS`, optional `TYPE_A_MFR` tag, `TYPE_B_PTV` excluded).
- **Multilingual Voice & Offline Handoff:** Supports 8 corridor languages (`en`, `or`, `hi`, `bn`, `te`, `ta`, `mr`, `kn`), deterministic keyword parsing, a typed `BhashiniPipelineAdapter` slot (`NEXT_PUBLIC_BHASHINI_API_URL`), and zero-network QR code handoff (`errorCorrectionLevel: "M"`).
- **Dual-Track Statutory Privacy:** Track A (default, zero PII) generates an MV Act Section 134A (G.S.R. 594(E)) Proof-of-Aid receipt using only a salted SHA-256 hash. Track B (explicit opt-in) collects optional Name/Mobile strictly client-side under DPDP Act 2023 Section 6 consent to produce a printable MoRTH Rah-Veer acknowledgement form without embedding PII in the SMS broadcast.
- **Clinical Interoperability:** Generates deterministic NRCeS ABDM HL7 FHIR R4 IG v6.5.0 `DocumentBundle` JSON (`Composition`, zero-PII `Patient`, `EMER` `Encounter`, LOINC/SNOMED `Observation` entries with `dataAbsentReason: "not-performed"` for manual kinematics, and STAT `ServiceRequest` orders) alongside `MoRTH-eDAR-PreReport-v1.0` JSON.

## Local Development & Verification

```bash
npm install
cp .env.local.example .env.local
npm test
npm run typecheck
npm run build
npm run dev
```

## Cloud Deployment (India Residency)

1. **Vercel (`bom1` - Mumbai):** `vercel.json` pins serverless functions to `["bom1"]`. Set all `NEXT_PUBLIC_FIREBASE_*` variables plus optional `SMS_WEBHOOK_SECRET`, `NEXT_PUBLIC_SMS_GATEWAY_NUMBER`, and `NEXT_PUBLIC_BHASHINI_API_URL` in project settings.
2. **Firebase Firestore (`asia-south1` - Mumbai):** Create a Firestore database in `asia-south1` and deploy `firestore.rules` to enforce field allowlists, immutable identity/telemetry fields, monotonic status progression, and default-deny access.
3. Clients use `persistentLocalCache` with `persistentMultipleTabManager()` so multi-tab sessions and offline PWAs continue cleanly without persistence conflicts.

## Live Cellular SMS Bridge Setup

Configure `capcom6/android-sms-gateway` (or compatible bridge) to forward inbound SMS events (`sms:received`) to:

```text
POST https://<deployment-host>/api/sms/webhook
Header: x-webhook-secret: <SMS_WEBHOOK_SECRET>
```

The endpoint extracts the 51-char `PRANA1|...` token via regex, validates CRC-16 (HTTP `422` on mismatch), hashes `phoneNumber` with SHA-256 (never stored or returned), runs survival routing, and responds with HTTP `201`.

## Known Operational Boundaries

- Static weather (`1.35x`) and night (`1.15x`) multipliers do not detect localized waterlogging or unmapped roadblocks; state deployments migrate to self-hosted Valhalla/OSRM with live edge penalties.
- Direct SMS to `112` is restricted for BSNL subscribers in several states; inbound P2P SMS targets a carrier-neutral 10-digit Virtual Long Code (`NEXT_PUBLIC_SMS_GATEWAY_NUMBER`).
- ER capacity heartbeats older than 30 minutes trigger a `STALE` watchdog warning on `/board` and `/dispatch` and dampen live bed confidence toward baseline TPL.
- Public OSRM enforces 1 req/s rate limits; `/api/osrm` applies a 10-minute route cache, 3000ms timeout, and automatic 15-waypoint Bezier fallback.

## Post-Pilot Sovereign Governance & Attribution

- **Migration Target:** Containerized Next.js (`output: "standalone"`) on Odisha State Data Centre (OSDC - OCAC) / NIC MeghRaj with PostgreSQL 16 + PostGIS, Redis/Socket.IO, Jasmin SMPP v3.4 trunk, self-hosted OSRM/Valhalla, and 108/112 ERSS WDT integration.
- **Open Standards & Dependencies:** OpenStreetMap / OSRM, Leaflet, Next.js, React, Firebase v11, Tailwind CSS, Vitest, Lucide icons, `qrcode`, NRCeS ABDM HL7 FHIR R4 IG v6.5.0, LOINC, SNOMED CT, CoERS Trauma Preparedness Level (TPL) framework, and MoRTH eDAR / PM-RAHAT guidelines.
