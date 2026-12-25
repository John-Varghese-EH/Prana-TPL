import type { TriagePayload } from "@/lib/types/domain";

export interface VoiceParseResult {
  patch: Partial<TriagePayload>;
  matchedLabels: string[];
}

function includesAny(text: string, terms: readonly string[]): boolean {
  return terms.some((term) => text.includes(term));
}

export function parseClinicalVoiceTranscript(rawTranscript: string): VoiceParseResult {
  const text = rawTranscript.toLowerCase().trim();
  const patch: Partial<TriagePayload> = {};
  const matchedLabels: string[] = [];

  if (!text) return { patch, matchedLabels };

  // Consciousness / AVPU
  if (
    includesAny(text, [
      "unconscious",
      "unresponsive",
      "not waking",
      "passed out",
      "behosh",
      "बेहोश",
      "ଅଚେତ",
      "achet",
      "sanjna nahi",
      "अचेत",
    ])
  ) {
    patch.avpu = 3;
    patch.unconscious = true;
    matchedLabels.push("Unresponsive (AVPU-U)");
  } else if (
    includesAny(text, ["pain only", "groaning", "dard par", "pain response"])
  ) {
    patch.avpu = 2;
    patch.unconscious = false;
    matchedLabels.push("Pain Response (AVPU-P)");
  } else if (
    includesAny(text, ["alert", "talking", "awake", "hosh", "होश", "ସଚେତ"])
  ) {
    patch.avpu = 0;
    patch.unconscious = false;
    matchedLabels.push("Alert (AVPU-A)");
  }

  // Airway compromise
  if (
    includesAny(text, [
      "not breathing",
      "no breathing",
      "airway blocked",
      "choking",
      "gasping",
      "saans nahi",
      "सांस नहीं",
      "ଶ୍ୱାସ",
      "shwas",
    ])
  ) {
    patch.airwayCompromise = true;
    matchedLabels.push("Airway Compromised");
  } else if (includesAny(text, ["breathing normal", "airway clear", "breathing fine"])) {
    patch.airwayCompromise = false;
    matchedLabels.push("Airway Clear");
  }

  // Bleeding severity
  if (
    includesAny(text, [
      "massive bleeding",
      "spurting",
      "heavy blood loss",
      "bahut khoon",
      "बहुत खून",
      "ଅଧିକ ରକ୍ତ",
    ])
  ) {
    patch.bleeding = 3;
    matchedLabels.push("Massive Bleeding");
  } else if (
    includesAny(text, [
      "heavy bleeding",
      "severe bleeding",
      "bleeding",
      "khoon",
      "rakta",
      "blood",
      "खून",
      "ରକ୍ତ",
      "রক্ত",
      "రక్తం",
      "இரத்தம்",
      "रक्त",
    ])
  ) {
    patch.bleeding = 2;
    matchedLabels.push("Severe Bleeding");
  } else if (includesAny(text, ["no bleeding", "no blood", "minor cut"])) {
    patch.bleeding = 0;
    matchedLabels.push("No Bleeding");
  }

  // Head / spine injury
  if (
    includesAny(text, [
      "head injury",
      "skull",
      "neck injury",
      "spine",
      "sar mein chot",
      "sir chot",
      "सिर",
      "ମୁଣ୍ଡ",
      "munda",
    ])
  ) {
    patch.headInjury = 2;
    matchedLabels.push("Severe Head/Spine Injury");
  }

  // Helmet status
  if (
    includesAny(text, [
      "no helmet",
      "without helmet",
      "bina helmet",
      "bina helmat",
      "बिना हेलमेट",
      "ହେଲମେଟ ନାହିଁ",
    ])
  ) {
    patch.helmetWorn = false;
    matchedLabels.push("No Helmet");
  } else if (
    includesAny(text, ["helmet", "helmat", "हेलमेट", "ହେଲମେଟ"])
  ) {
    patch.helmetWorn = true;
    matchedLabels.push("Helmet Worn");
  }

  // Vehicle class
  if (
    includesAny(text, [
      "bike",
      "motorcycle",
      "scooter",
      "two wheeler",
      "two-wheeler",
      "scooty",
      "ବାଇକ",
      "बाइक",
    ])
  ) {
    patch.vehicleClass = 1;
    matchedLabels.push("Two-Wheeler");
  } else if (includesAny(text, ["auto", "rickshaw", "three wheeler", "three-wheeler"])) {
    patch.vehicleClass = 2;
    matchedLabels.push("Three-Wheeler");
  } else if (includesAny(text, ["car", "sedan", "suv", "van"])) {
    patch.vehicleClass = 3;
    matchedLabels.push("Car");
  } else if (includesAny(text, ["truck", "bus", "lorry", "heavy vehicle", "trailer"])) {
    patch.vehicleClass = 4;
    matchedLabels.push("Heavy Vehicle");
  } else if (includesAny(text, ["pedestrian", "walking", "hit a person"])) {
    patch.vehicleClass = 0;
    matchedLabels.push("Pedestrian");
  }

  // Entrapment
  if (
    includesAny(text, [
      "trapped",
      "entrapped",
      "stuck inside",
      "pinned",
      "phasa",
      "फंसा",
      "ଫସି",
    ])
  ) {
    patch.entrapped = true;
    matchedLabels.push("Victim Entrapped");
  }

  return { patch, matchedLabels };
}
