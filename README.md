<p align="center">
  <img src="./public/logo-banner.svg" alt="PranaTPL Logo" width="420" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-09090B?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-09090B?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8_strict-2563EB?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-09090B?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Firebase-Firestore_v11-D97706?style=flat-square&logo=firebase&logoColor=white" alt="Firebase Firestore" />
  <img src="https://img.shields.io/badge/SMS_Protocol-31B_%2F_51_Chars-DC2626?style=flat-square" alt="31-Byte SMS Protocol" />
  <img src="https://img.shields.io/badge/HL7_FHIR-R4_Bundle-059669?style=flat-square" alt="HL7 FHIR R4" />
  <img src="https://img.shields.io/badge/Compliance-DPDP_Sec_7(f)-09090B?style=flat-square" alt="DPDP Act 2023 Section 7(f)" />
  <img src="https://img.shields.io/badge/Tests-Vitest_11%2F11-059669?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 11/11 Passing" />
</p>

<p align="center">
  Offline-resilient pre-hospital trauma dispatch and capability-weighted hospital routing platform.
</p>

---

## Why PranaTPL Stands Out

Most emergency dispatch apps fail in the exact conditions where road trauma is deadliest: degraded 4G signal along highway corridors, nearest-hospital routing that triggers secondary inter-hospital transfers, and manual voice handoffs that lose golden-hour minutes before CT or Blood Bank teams are alerted.

PranaTPL solves all three as one deterministic full-stack system:

- **31-Byte / 51-Character GSM-7 SMS Protocol**: Packs protocol version, incident ID, high-precision GPS (`1e-7` deg), UTC timestamp, crash kinematics, a 16-bit clinical triage bitmask, salted reporter hash, Rah-Veer opt-in flag, and CRC-16/CCITT-FALSE checksum into a single 51-character `PRANA1|...` SMS payload (109 characters remaining inside one standard GSM-7 segment). Includes offline QR handoff and `POST /api/sms/webhook` ingress with optional timing-safe `SMS_WEBHOOK_SECRET` verification.
- **8 Clinical Triage Languages**: Field Triage (`/triage`) supports English, Hindi, Odia, Tamil, Malayalam, Telugu, Kannada, and Bengali with persistent language preference and zero login friction for bystanders.
- **Capability-Weighted Survival Optimization**: Computes expected time to definitive care (`T_def = t_drive + t_queue + delta_t_transfer`) and survival probability `S` across 9 real NH-16 facilities using live ER capacity status, CT/Blood Bank readiness, PM-RAHAT cashless empanelment, monsoon rain (`x1.35`), and night (`x1.15`) multipliers, alongside AIS-125 ambulance assignment (`Type D ALS` vs `Type C BLS`) and a 1-click arm-and-confirm dispatch lock.
- **Live Road Geometry with Bezier Fallback**: Proxies the public OSRM routing API (`/api/osrm`) with bounded caching (`500` entries, HTTPS-only origin validation) and falls back to a smooth 15-waypoint quadratic Bezier arterial curve if OSRM is unreachable or the client is offline.
- **Standards, Auth & Legal Readiness**: Generates HL7 FHIR R4 message `Bundle` JSON (anonymous trauma ID, `Encounter`, `Observation`, STAT `ServiceRequest` standby orders) and eDAR police pre-report JSON with explicit `DPDP Act 2023 Section 7(f) - Medical Emergency` metadata, hardened Firestore rules (monotonic status progression, field allowlists, default-deny catch-all), HTTP security headers, and optional Firebase Email/Password + Google Sign-In operator auth (`/login`).
- **Zero-Data Offline Resilience**: Ships a PWA manifest, app-shell service worker, offline local queue with monotonic reconciliation on reconnect, and multi-device Firestore real-time `onSnapshot` listeners with `persistentLocalCache`.

## Architecture

```text
src/
├── app/
│   ├── page.tsx                  # Liquid-glass video hero & live hub
│   ├── login/page.tsx            # Operator sign-in (Email/Password + Google)
│   ├── triage/page.tsx           # Field Triage PWA (8 languages, QR handoff)
│   ├── dispatch/page.tsx         # 108/112 Dispatch Command & NH-16 map
│   ├── board/page.tsx            # Control-room live Operations Wallboard
│   ├── hospital/page.tsx         # Receiving ER Console & referral workflow
│   ├── diagnostics/page.tsx      # 31-byte SMS inspector & webhook tester
│   └── api/
│       ├── osrm/route.ts         # Bounded OSRM proxy + Bezier fallback
│       ├── sms/decode/route.ts   # Binary SMS decoder & CRC-16 validator
│       ├── sms/webhook/route.ts  # Inbound SMS webhook bridge
│       └── route-calc/route.ts   # Server-side survival routing calculation
├── components/
│   ├── layout/                   # PranaLogo, TopNav, SyncStatusBadge, PwaRegistrar
│   ├── triage/                   # TriageTileGrid, OfflineSmsDrawer, RahVeerReceipt
│   ├── dispatch/                 # NH16Map (client-only), IncidentFeed, SmsIngestModal, RouteInspector
│   └── hospital/                 # CapacityHeartbeat, TraumaBriefCard, StandardsModal
└── lib/
    ├── codec/                    # CRC-16/CCITT-FALSE & 31-byte SMS encoder/decoder
    ├── data/                     # NH-16 hospital dataset & EN/HI/OR triage strings
    ├── firebase/                 # Modular Firebase v11 init & real-time repository
    ├── routing/                  # Haversine estimator & TPL survival engine
    ├── standards/                # HL7 FHIR R4 Bundle & eDAR pre-report builders
    └── types/                    # Strict TypeScript domain interfaces
```

## Local Setup

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000`.

### Firebase Configuration (Optional for Multi-Device Cloud Sync)

1. Create a Firebase project on the Spark free tier and register a Web App.
2. Enable Cloud Firestore and deploy `firestore.rules`.
3. Fill in the `NEXT_PUBLIC_FIREBASE_*` keys inside `.env.local` (and in Vercel Project Settings for production).

Without Firebase environment variables configured, PranaTPL still runs end-to-end with real local persistence and cross-tab synchronization via `BroadcastChannel` so `/triage`, `/dispatch`, and `/hospital` stay synchronized live across browser tabs.

## Operational Walkthrough (90 Seconds)

1. **Field Triage (`/triage`)**: Switch language (`EN`, `HI`, `OR`, `TA`, `ML`, `TE`, `KN`, `BN`), toggle **Offline SMS Mode**, and generate a **51-char `PRANA1|...` SMS packet** plus a scannable **handoff QR code** and **Section 134A Rah-Veer receipt**.
2. **Dispatch Command (`/dispatch`)**: Click **Ingest SMS** to decode the packet via `/api/sms/decode` (CRC-16 verified). Toggle **Night (`x1.15`)** and **Monsoon Rain (`x1.35`)** to watch the optimal route and survival score recalculate live across the Leaflet map. Arm and confirm dispatch to send the ER pre-alert.
3. **Hospital ER Console (`/hospital`)**: Switch to the receiving hospital, flip **CT Scanner** or **Blood Bank** readiness, and test **Accept Arrival** or **Redirect Next Best**. Inspect/download the generated **HL7 FHIR R4 Bundle** and **eDAR Pre-Report** JSON.
4. **Operations Wallboard (`/board`)**: View the control-room TV layout with live KPIs, trauma bed utilization, facility readiness matrix, and heartbeat staleness alerts.
5. **Engineering Diagnostics (`/diagnostics`)**: Flip a single Base64 character to verify `ChecksumMismatchError` rejection, and click **Test `POST /api/sms/webhook`** to run a live inbound SMS bridge check (`senderStored=false`).

## Quantitative Routing Benchmark (Rain + Night)

Evaluated from `20.1720, 85.6890` (Khordha Bypass) with `alpha_weather = 1.35` and `alpha_night = 1.15`:

| Trauma Scenario | AIS-125 Unit | Nearest Facility (`T_def`) | Optimal Facility (`T_def`) | Outcome Gain |
| :--- | :--- | :--- | :--- | :--- |
| Severe Head Trauma (Unresponsive, No Helmet) | `Type D (ALS)` | CHC Jatni (lacks CT/Neuro, `+75m` transfer) | AIIMS Bhubaneswar (Level 1, CT + Neuro) | Avoids secondary transfer; >2x survival ratio |
| Active / Massive Hemorrhage | `Type D (ALS)` | CHC Jatni (no Blood Bank, `+60m` transfer) | Blood-Bank Ready Tertiary Center | Eliminates `60m` transfer delay |
| Moderate Trauma / Limb Fracture | `Type C (BLS)` | Feeder/District Hospital (`0m` transfer) | PM-RAHAT Empaneled Facility | Balances load off Level 1 apex bays |

## Verification

```bash
npm test
npm run typecheck
npm run build
```

All three verification checks cover binary SMS round-tripping and corruption rejection, NH-16 survival routing scenarios, FHIR R4 / eDAR schema integrity, strict TypeScript compilation, and production Next.js bundling.
