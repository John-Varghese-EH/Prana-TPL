import { describe, expect, it } from "vitest";
import { parseClinicalVoiceTranscript } from "@/lib/triage/voiceParser";

describe("Multilingual Clinical Voice Triage Parser", () => {
  it("parses English critical trauma phrases accurately", () => {
    const result = parseClinicalVoiceTranscript(
      "Victim is unconscious, not breathing, heavy bleeding with head injury, no helmet on a bike and trapped inside"
    );
    expect(result.patch.avpu).toBe(3);
    expect(result.patch.unconscious).toBe(true);
    expect(result.patch.airwayCompromise).toBe(true);
    expect(result.patch.bleeding).toBe(2);
    expect(result.patch.headInjury).toBe(2);
    expect(result.patch.helmetWorn).toBe(false);
    expect(result.patch.vehicleClass).toBe(1);
    expect(result.patch.entrapped).toBe(true);
    expect(result.matchedLabels.length).toBeGreaterThanOrEqual(6);
  });

  it("parses Hindi and transliterated bystander phrases", () => {
    const result = parseClinicalVoiceTranscript("behosh hai, khoon beh raha hai, bina helmat");
    expect(result.patch.avpu).toBe(3);
    expect(result.patch.unconscious).toBe(true);
    expect(result.patch.bleeding).toBe(2);
    expect(result.patch.helmetWorn).toBe(false);
  });

  it("parses Odia Unicode and transliterated phrases", () => {
    const result = parseClinicalVoiceTranscript("ଅଚେତ ଅଛନ୍ତି, ଅଧିକ ରକ୍ତ ବାହାରୁଛି, ବାଇକ ଦୁର୍ଘଟଣା");
    expect(result.patch.avpu).toBe(3);
    expect(result.patch.unconscious).toBe(true);
    expect(result.patch.bleeding).toBe(3);
    expect(result.patch.vehicleClass).toBe(1);
  });

  it("returns empty patch safely for unrelated speech", () => {
    const result = parseClinicalVoiceTranscript("testing microphone check one two");
    expect(Object.keys(result.patch)).toHaveLength(0);
    expect(result.matchedLabels).toHaveLength(0);
  });
});
