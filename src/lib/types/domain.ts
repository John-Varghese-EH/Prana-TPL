export type LanguageCode = "en" | "hi" | "or" | "bn" | "te" | "ta" | "mr" | "kn" | "ml";

export type AvpuLevel = 0 | 1 | 2 | 3; // 0=Alert, 1=Voice, 2=Pain, 3=Unresponsive
export type BleedingLevel = 0 | 1 | 2 | 3; // 0=None, 1=Moderate, 2=Severe, 3=Massive
export type HeadInjuryLevel = 0 | 1 | 2; // 0=None, 1=Suspected, 2=Severe
export type VehicleClass = 0 | 1 | 2 | 3 | 4; // 0=Pedestrian, 1=Two-Wheeler, 2=Three-Wheeler, 3=Car, 4=Heavy Vehicle

export type ErCapacityStatus = "GREEN" | "AMBER" | "RED";
export type IncidentStatus = "NEW" | "TRIAGED" | "DISPATCHED" | "ARRIVED" | "CLOSED";
export type TraumaProfileKey = "HEAD_NEURO" | "HEMORRHAGE" | "MODERATE";
export type AmbulanceType = "TYPE_D_ALS" | "TYPE_C_BLS";
export type TelemetrySource = "HUMAN_MANUAL" | "IMU_SENSOR";
export type WeatherCondition = "CLEAR" | "MONSOON_RAIN";
export type TimeOfDayCondition = "DAY" | "NIGHT";

export interface TriagePayload {
  avpu: AvpuLevel;
  airwayCompromise: boolean;
  bleeding: BleedingLevel;
  headInjury: HeadInjuryLevel;
  helmetWorn: boolean;
  victimCount: number; // 1 to 7
  vehicleClass: VehicleClass;
  unconscious: boolean;
  entrapped: boolean;
}

export interface PranaSmsPacket {
  version: number; // 0x01
  incidentId: number; // uint32
  lat: number; // decimal degrees
  lon: number; // decimal degrees
  timestampSec: number; // UTC Unix seconds
  peakImpactG10: number | null; // 0.1g units (0-254) or null when 0xFF unmeasured
  deltaVKmh: number | null; // km/h (0-254) or null when 0xFF unmeasured
  tiltDeg: number | null; // degrees (0-180) or null when 0xFF unmeasured
  classifierConfidence: number; // 0-255 (255 = human bystander verified)
  triage: TriagePayload;
  reporterHashBytes: Uint8Array; // 5 bytes
  rahVeerOptIn: boolean;
  flags: number; // bit 0: rahVeerOptIn
  crc16?: number;
}

export interface DecodedSmsResult {
  packet: PranaSmsPacket;
  rawPacket: string;
  byteLength: number;
  computedCrc16: number;
  packetCrc16: number;
  crcHex: string;
  bitmask: number;
  bitmaskHex: string;
  bytes: number[];
  isStaleEpoch: boolean;
  telemetrySource: TelemetrySource;
}

export interface HospitalFacility {
  id: string;
  name: string;
  shortName: string;
  city: string;
  level: "Level 1 Trauma Center" | "Level 1 Apex Public" | "Level 1 Private Tertiary" | "Level 2 District" | "Level 2 District/State" | "Primary/CHC";
  ownership: "PUBLIC" | "PRIVATE";
  lat: number;
  lon: number;
  tplScore: number; // 0..1
  pmRahatEmpaneled: boolean;
  has24x7Ct: boolean;
  hasNeurosurgery: boolean;
  hasBloodBank: boolean;
  baseQueueMin: number;
  totalTraumaBeds: number;
  phone: string;
}

export interface HospitalLiveStatus {
  hospitalId: string;
  status: ErCapacityStatus;
  ctOperational: boolean;
  bloodBankReady: boolean;
  availableTraumaBeds: number;
  lastHeartbeatAt: number; // UTC ms
  updatedBy?: string;
}

export interface MergedHospital extends HospitalFacility {
  liveStatus: HospitalLiveStatus;
  isStale: boolean; // true if Date.now() - lastHeartbeatAt > 30 minutes
  isHeartbeatStale?: boolean;
}

export interface RoutingEnvironment {
  weather: WeatherCondition;
  timeOfDay: TimeOfDayCondition;
}

export interface AmbulanceBase {
  id: string;
  label: string;
  shortLabel: string;
  lat: number;
  lon: number;
  ambulanceType: AmbulanceType;
  simulated: true;
}

export interface PickupLegResult {
  base: AmbulanceBase;
  distanceKm: number;
  baseDriveMin: number;
  effectivePickupMin: number;
  tierMatched: boolean;
}

export interface OsrmRouteResult {
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][]; // [lat, lon][] for Leaflet
  source: "OSRM_LIVE" | "HAVERSINE_FALLBACK";
}

export interface EvaluatedHospital {
  hospital: MergedHospital;
  distanceKm: number;
  baseDriveMin: number;
  effectiveDriveMin: number;
  queueBaseMin: number;
  statusPenaltyMin: number;
  pmRahatAdminPenaltyMin: number;
  totalQueueMin: number;
  transferPenaltyMin: number;
  tDefMin: number;
  survivalScore: number;
  effectiveTplRatio: number;
  gammaOvertriage: number;
  isHeartbeatStale: boolean;
  capabilityMatch: boolean;
  mismatchReason: string | null;
  routeSource: "OSRM_LIVE" | "HAVERSINE_FALLBACK";
}

export interface SurvivalRoutingResult {
  traumaProfile: TraumaProfileKey;
  traumaProfileLabel: string;
  logisticParams: {
    k: number;
    tau: number;
    beta: number;
    tplRequired: number;
    requiredCapabilities: string[];
  };
  environment: RoutingEnvironment;
  multipliers: {
    alphaWeather: number;
    alphaNight: number;
  };
  ambulanceType: AmbulanceType;
  ambulanceLabel: string;
  ambulanceReason: string;
  dispatchMfrTag: boolean;
  excludedAmbulanceNote: string;
  pickupMin: number;
  rankedHospitals: EvaluatedHospital[];
  naiveNearest: EvaluatedHospital;
  optimal: EvaluatedHospital;
  minutesSaved: number;
  survivalGainRatio: number;
  survivalDeltaPts: number;
}

export interface IncidentRecord {
  id: string; // Firestore doc id, e.g., PRN-12345678
  incidentNumericId: number;
  createdAt: number; // UTC ms
  updatedAt: number; // UTC ms
  source: "ONLINE_PWA" | "OFFLINE_SMS" | "SMS_INGEST" | "VERIFICATION";
  lat: number;
  lon: number;
  gpsAccuracyM?: number;
  peakImpactG10: number | null;
  deltaVKmh: number | null;
  tiltDeg: number | null;
  classifierConfidence: number;
  triage: TriagePayload;
  rawSms: string;
  crcHex: string;
  rahVeerOptIn: boolean;
  reporterHashHex: string;
  status: IncidentStatus;
  assignedHospitalId?: string;
  assignedHospitalName?: string;
  ambulanceType?: AmbulanceType;
  etaMinutes?: number;
  tDefMinutes?: number;
  survivalScore?: number;
  dispatchedAt?: number;
  pmRahatWindowHours?: 24 | 48;
  hospitalAckStatus?: "PENDING" | "ACCEPTED" | "REDIRECTED";
  hospitalAckAt?: number;
  tms2TreatmentId?: string;
  edarPoliceConfirmedAt?: number;
  redirectedFrom?: string;
  redirectReason?: string;
  redirectedAt?: number;
  erStandbyChecklist?: Record<string, boolean>;
  transferType?: "PRIMARY" | "SECONDARY_IHT";
  ingestChannel?: "ONLINE_PWA" | "OFFLINE_SMS" | "SMS_GATEWAY";
  fhirBundle?: Record<string, unknown>;
  edarPreReport?: Record<string, unknown>;
  notes?: string;
}

export interface FirstAidInstruction {
  id: string;
  severity: "CRITICAL" | "URGENT" | "STANDARD";
  title: string;
  detail: string;
}
