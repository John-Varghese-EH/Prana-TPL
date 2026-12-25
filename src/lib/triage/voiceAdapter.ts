"use client";

import type { LanguageCode } from "@/lib/types/domain";

export const VOICE_LOCALE_MAP: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  or: "or-IN",
  bn: "bn-IN",
  te: "te-IN",
  ta: "ta-IN",
  mr: "mr-IN",
  kn: "kn-IN",
  ml: "ml-IN",
};

export interface VoiceRecognitionCallbacks {
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}

export interface VoiceTriageProvider {
  readonly name: string;
  isSupported(): boolean;
  start(lang: LanguageCode, callbacks: VoiceRecognitionCallbacks): void;
  stop(): void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0?: { transcript?: string }; isFinal?: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export class BrowserWebSpeechProvider implements VoiceTriageProvider {
  readonly name = "BrowserWebSpeechProvider";
  private recognition: SpeechRecognitionInstance | null = null;

  isSupported(): boolean {
    return getSpeechCtor() !== null;
  }

  start(lang: LanguageCode, callbacks: VoiceRecognitionCallbacks): void {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      callbacks.onError("Voice unavailable on this browser - use tactile tiles");
      callbacks.onEnd();
      return;
    }

    this.stop();
    const rec = new Ctor();
    rec.lang = VOICE_LOCALE_MAP[lang] ?? "en-IN";
    rec.continuous = false;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let combined = "";
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const phrase = res?.[0]?.transcript ?? "";
        combined += `${phrase} `;
        if (res?.isFinal) isFinal = true;
      }
      callbacks.onTranscript(combined.trim(), isFinal);
    };

    rec.onerror = (event) => {
      callbacks.onError(
        event.error === "not-allowed"
          ? "Microphone permission denied - use tactile tiles"
          : "Voice capture interrupted - use tactile tiles"
      );
    };

    rec.onend = () => {
      this.recognition = null;
      callbacks.onEnd();
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.recognition = null;
      callbacks.onError("Voice unavailable on this browser - use tactile tiles");
      callbacks.onEnd();
    }
  }

  stop(): void {
    try {
      this.recognition?.stop();
    } catch {
      // ignore stop errors when inactive
    }
    this.recognition = null;
  }
}

/**
 * Typed adapter slot for MeitY BHASHINI ASR/TTS pipeline deployments.
 * Set NEXT_PUBLIC_BHASHINI_API_URL to route audio through state BHASHINI endpoints.
 */
export class BhashiniPipelineAdapter implements VoiceTriageProvider {
  readonly name = "BhashiniPipelineAdapter";
  private readonly endpoint: string;

  constructor(endpoint: string = process.env.NEXT_PUBLIC_BHASHINI_API_URL ?? "") {
    this.endpoint = endpoint;
  }

  isSupported(): boolean {
    return this.endpoint.length > 0;
  }

  start(_lang: LanguageCode, callbacks: VoiceRecognitionCallbacks): void {
    if (!this.endpoint) {
      callbacks.onError("BHASHINI endpoint not configured - falling back to browser speech");
      callbacks.onEnd();
      return;
    }
    callbacks.onError("BHASHINI live audio streaming requires server gateway token");
    callbacks.onEnd();
  }

  stop(): void {
    // no-op when inactive
  }
}

export function createVoiceTriageProvider(): VoiceTriageProvider {
  const bhashiniUrl = process.env.NEXT_PUBLIC_BHASHINI_API_URL;
  if (bhashiniUrl) {
    return new BhashiniPipelineAdapter(bhashiniUrl);
  }
  return new BrowserWebSpeechProvider();
}
