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

## Brand Mark Design Rationale

The **PranaTPL** emblem uses pure negative-space geometry inside an optical G3 Clinical Crimson squircle:

- **Universal Medical Cross**: Instant emergency recognition under stress in under 50ms across English, Hindi, and Odia without language barriers.
- **Unbroken Lifeline Pulse Cutout**: Carves a single clean cardiac waveform directly through the horizontal axis of the cross, fusing life-force (*Prana*) with decisive trauma intervention.
- **Zero-Clutter Optical Scale**: Eliminates overlapping strokes and decorative dots so the silhouette remains unmistakable from a 16px favicon to a 440px dispatch console header.

## Why PranaTPL Stands Out

Most emergency dispatch apps fail in the exact conditions where road trauma is deadliest: degraded 4G signal along highway corridors, nearest-hospital routing that triggers secondary inter-hospital transfers, and manual voice handoffs that lose golden-hour minutes before CT or Blood Bank teams are alerted.

PranaTPL solves all three as one deterministic full-stack system:

- **31-Byte / 51-Character GSM-7 SMS Protocol**: Packs protocol version, incident ID, high-precision GPS (`1e-7` deg), UTC timestamp, crash kinematics, a 16-bit clinical triage bitmask, salted reporter hash, Rah-Veer opt-in flag, and CRC-16/CCITT-FALSE checksum into a single 51-character `PRANA1|...` SMS payload (109 characters remaining inside one standard GSM-7 segment). Any single-character corruption raises `ChecksumMismatchError`.
- **Capability-Weighted Survival Optimization**: Instead of dispatching to the nearest building, PranaTPL computes expected time to definitive care (`T_def = t_drive + t_queue + delta_t_transfer`) and survival probability `S` across 9 real NH-16 facilities using live ER capacity status, CT/Blood Bank readiness, PM-RAHAT cashless empanelment, monsoon rain (`x1.35`), and night (`x1.15`) multipliers, alongside AIS-125 ambulance assignment (`Type D ALS` vs `Type C BLS`).
- **Live Road Geometry with Deterministic Fallback**: Proxies the public OSRM routing API (`/api/osrm`) with caching and automatically falls back to Haversine road-curvature (`x1.28`) estimation if OSRM is unreachable or the client is offline.
- **Standards & Legal Readiness**: Generates HL7 FHIR R4 message `Bundle` JSON (anonymous trauma ID, `Encounter`, `Observation`, STAT `ServiceRequest` standby orders) and eDAR police pre-report JSON with explicit `DPDP Act 2023 Section 7(f) - Medical Emergency` metadata and salted SHA-256 reporter hashing.
- **Zero-Data Offline Resilience**: Ships a PWA manifest, lightweight app-shell service worker, offline local queue with automatic sync on reconnect, and multi-device Firestore real-time `onSnapshot` listeners with `persistentLocalCache`.

## Architecture

```text
src/
├── app/
│   ├── page.tsx                  # Operational hub switcher
│   ├── triage/page.tsx           # Field Triage PWA (Obsidian dark mode, EN/HI/OR)
│   ├── dispatch/page.tsx         # 108/112 Dispatch Command & NH-16 Leaflet map
│   ├── hospital/page.tsx         # Receiving ER Console & 2-tap capacity heartbeat
│   ├── diagnostics/page.tsx      # 31-byte SMS inspector & 3-scenario matrix
│   └── api/
│       ├── osrm/route.ts         # OSRM driving route proxy with offline fallback
│       ├── sms/decode/route.ts   # Binary SMS decoder & CRC-16 validator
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

## Verification

```bash
npm test
npm run typecheck
npm run build
```

All three verification checks cover binary SMS round-tripping and corruption rejection, NH-16 survival routing scenarios, FHIR R4 / eDAR schema integrity, strict TypeScript compilation, and production Next.js bundling.
