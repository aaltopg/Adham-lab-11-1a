import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { fetchVoiceoverManifest, readRecordingFiles, recordingFor, type RecordingFiles, type RecordingLine } from "./storyRecordings";

export type NarratorVoice = "Puck" | "Fenrir" | "Kore" | "Charon" | "Zephyr";

const MAX_BLOB_CACHE = 40;
const TTS_COOLDOWN_KEY = "adham-tts-cooldown-until";
const ttsBlobUrlCache = new Map<string, string>();
let ttsCooldownUntil = 0;

function readTtsCooldownUntil(): number {
  if (typeof window === "undefined") return ttsCooldownUntil;
  try {
    const stored = Number(window.sessionStorage.getItem(TTS_COOLDOWN_KEY) ?? 0);
    if (Number.isFinite(stored) && stored > ttsCooldownUntil) {
      ttsCooldownUntil = stored;
    }
  } catch {
    /* sessionStorage optional */
  }
  return ttsCooldownUntil;
}

function setTtsCooldownSeconds(seconds: number): void {
  const clamped = Math.max(30, Math.min(seconds, 24 * 60 * 60));
  ttsCooldownUntil = Date.now() + clamped * 1000;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(TTS_COOLDOWN_KEY, String(ttsCooldownUntil));
    } catch {
      /* sessionStorage optional */
    }
  }
}

function getCachedBlobUrl(key: string): string | null {
  const hit = ttsBlobUrlCache.get(key);
  if (!hit) return null;
  ttsBlobUrlCache.delete(key);
  ttsBlobUrlCache.set(key, hit);
  return hit;
}

function setCachedBlobUrl(key: string, url: string): void {
  if (ttsBlobUrlCache.has(key)) ttsBlobUrlCache.delete(key);
  ttsBlobUrlCache.set(key, url);
  while (ttsBlobUrlCache.size > MAX_BLOB_CACHE) {
    const oldestKey = ttsBlobUrlCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestUrl = ttsBlobUrlCache.get(oldestKey);
    ttsBlobUrlCache.delete(oldestKey);
    if (oldestUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(oldestUrl);
    }
  }
}

function signalNarration(playing: boolean) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("adham-narration", { detail: playing }));
  }
}

type OfflineArabicVoice = { index: number; lang: string };
let offlineArabicVoicePromise: Promise<OfflineArabicVoice | null> | null = null;

function getOfflineArabicVoice(): Promise<OfflineArabicVoice | null> {
  if (!offlineArabicVoicePromise) {
    const check = TextToSpeech.getSupportedVoices().then(({ voices }) => {
      const arabicVoices = voices
        .map((voice, index) => ({ voice, index }))
        .filter(({ voice }) => voice.localService && /^ar(?:[-_]|$)/i.test(voice.lang));
      const selected = arabicVoices.find(({ voice }) => /^ar[-_]EG/i.test(voice.lang)) ?? arabicVoices[0];
      return selected ? { index: selected.index, lang: selected.voice.lang } : null;
    }).catch(() => null);
    offlineArabicVoicePromise = check.then((voice) => {
      if (!voice) offlineArabicVoicePromise = null;
      return voice;
    });
  }
  return offlineArabicVoicePromise;
}

export function useNarrator(lines?: readonly RecordingLine[], silent = false, defaultVoice: NarratorVoice = "Puck") {
  const isAndroidNative = Capacitor.getPlatform() === "android";
  const browserReady = !silent && typeof window !== "undefined";
  const speechAvailable = browserReady && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const [files, setFiles] = useState<RecordingFiles>({});
  const [recordingStatus, setRecordingStatus] = useState<"idle" | "loading" | "ready" | "unavailable">("idle");
  const available = browserReady || Object.keys(files).length > 0;
  const [enabled, setEnabled] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "speaking" | "paused" | "error">("idle");
  const [nativeVoiceMissing, setNativeVoiceMissing] = useState(false);
  const [voice, setVoiceState] = useState<NarratorVoice>(defaultVoice);
  const enabledRef = useRef(true);
  const voiceRef = useRef<NarratorVoice>(defaultVoice);
  const generation = useRef(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const hasLines = Boolean(lines?.length);

  useEffect(() => {
    voiceRef.current = defaultVoice;
    setVoiceState(defaultVoice);
  }, [defaultVoice]);

  const setVoice = (next: NarratorVoice) => {
    voiceRef.current = next;
    setVoiceState(next);
  };

  useEffect(() => {
    if (!hasLines) return;
    let active = true;
    setRecordingStatus("loading");
    void fetchVoiceoverManifest().then(value => {
      if (!active) return;
      const next = readRecordingFiles(value);
      setFiles(next);
      setRecordingStatus(Object.keys(next).length ? "ready" : "unavailable");
    }).catch(() => { if (active) setRecordingStatus("unavailable"); });
    return () => { active = false; };
  }, [hasLines]);

  const abortTtsRequest = () => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
  };

  const stop = () => {
    generation.current++;
    abortTtsRequest();
    stopAudio();
    if (isAndroidNative) void TextToSpeech.stop().catch(() => undefined);
    if (speechAvailable) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    signalNarration(false);
    setStatus("idle");
  };

  const playAudioUrl = (source: string, id: number, onFallback: () => void) => {
    stopAudio();
    if (speechAvailable) window.speechSynthesis.cancel();
    const audio = new Audio(source);
    audio.preload = "auto";
    audio.volume = 1;
    audioRef.current = audio;
    let settled = false;
    const failed = () => {
      if (settled || id !== generation.current) return;
      settled = true;
      stopAudio();
      onFallback();
    };
    audio.onended = () => {
      if (id === generation.current && !settled) {
        settled = true;
        stopAudio();
        signalNarration(false);
        setStatus("idle");
      }
    };
    audio.onerror = failed;
    setStatus("speaking");
    signalNarration(true);
    void audio.play().catch(failed);
  };

  const speakSynthetic = (text: string, id?: number) => {
    if (!speechAvailable) { signalNarration(false); setStatus("error"); return; }
    stopAudio();
    const synth = window.speechSynthesis;
    const runId = id ?? ++generation.current;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar-EG";
    const voices = synth.getVoices();
    const preferredVoice =
      voices.find(v => /^ar[-_]EG/i.test(v.lang)) ??
      voices.find(v => /^ar\b/i.test(v.lang));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
      utterance.lang = preferredVoice.lang;
    }
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.onstart = () => { if (runId === generation.current) { signalNarration(true); setStatus("speaking"); } };
    utterance.onend = () => { if (runId === generation.current) { utteranceRef.current = null; signalNarration(false); setStatus("idle"); } };
    utterance.onerror = () => { if (runId === generation.current) { utteranceRef.current = null; signalNarration(false); setStatus("error"); } };
    utteranceRef.current = utterance;
    setStatus("speaking");
    signalNarration(true);
    synth.speak(utterance);
  };

  const speakOnAndroid = (text: string, id: number) => {
    stopAudio();
    void TextToSpeech.stop().catch(() => undefined);
    setStatus("loading");
    void (async () => {
      const localVoice = await getOfflineArabicVoice();
      if (id !== generation.current) return;
      if (!localVoice) {
        setNativeVoiceMissing(true);
        signalNarration(false);
        setStatus("error");
        return;
      }
      setNativeVoiceMissing(false);
      setStatus("speaking");
      signalNarration(true);
      try {
        await TextToSpeech.speak({ text, lang: localVoice.lang, rate: 0.9, pitch: 1, volume: 1, voice: localVoice.index });
        if (id === generation.current) {
          signalNarration(false);
          setStatus("idle");
        }
      } catch {
        if (id === generation.current) {
          signalNarration(false);
          setStatus("error");
        }
      }
    })();
  };

  const speakEgyptianTts = (text: string, id: number, voiceOverride?: NarratorVoice) => {
    if (isAndroidNative) {
      speakOnAndroid(text, id);
      return;
    }
    const selectedVoice = voiceOverride ?? voiceRef.current;
    const cacheKey = `${selectedVoice}:${text}`;
    const cachedUrl = getCachedBlobUrl(cacheKey);
    if (cachedUrl) {
      playAudioUrl(cachedUrl, id, () => speakSynthetic(text, id));
      return;
    }

    if (Date.now() < readTtsCooldownUntil()) {
      speakSynthetic(text, id);
      return;
    }

    abortTtsRequest();
    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setStatus("loading");

    void fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice: selectedVoice }),
      signal: controller.signal,
    }).then(async response => {
      if (response.status === 429) {
        const retryHeader = Number(response.headers.get("Retry-After") ?? 0);
        let retrySeconds = Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : 0;
        if (!retrySeconds) {
          try {
            const payload = (await response.json()) as { retryAfterSeconds?: unknown };
            const bodyRetry = Number(payload?.retryAfterSeconds ?? 0);
            if (Number.isFinite(bodyRetry) && bodyRetry > 0) retrySeconds = bodyRetry;
          } catch {
            /* Ignore JSON parse errors */
          }
        }
        setTtsCooldownSeconds(retrySeconds || 300);
        throw new Error("TTS rate limited");
      }
      if (!response.ok) throw new Error(`TTS HTTP ${response.status}`);
      const blob = await response.blob();
      if (!blob.size) throw new Error("Empty TTS audio blob");
      if (id !== generation.current) return;
      const objectUrl = URL.createObjectURL(blob);
      setCachedBlobUrl(cacheKey, objectUrl);
      playAudioUrl(objectUrl, id, () => speakSynthetic(text, id));
    }).catch((err: unknown) => {
      if (id !== generation.current) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      speakSynthetic(text, id);
    }).finally(() => {
      if (ttsAbortRef.current === controller) ttsAbortRef.current = null;
    });
  };

  const speak = (text: string, force = false, voiceOverride?: NarratorVoice) => {
    if (silent || (!enabledRef.current && !force) || !text) return;
    const id = ++generation.current;
    abortTtsRequest();

    const source = lines ? recordingFor(text, lines, files) : null;
    if (source) {
      playAudioUrl(source, id, () => speakEgyptianTts(text, id, voiceOverride));
      return;
    }
    speakEgyptianTts(text, id, voiceOverride);
  };

  const toggle = (text: string) => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    if (next) speak(text);
    else stop();
  };

  const pauseOrResume = () => {
    if (!available) return;
    if (status === "paused") {
      if (audioRef.current) void audioRef.current.play().catch(() => { stopAudio(); signalNarration(false); setStatus("error"); });
      else if (speechAvailable) window.speechSynthesis.resume();
      signalNarration(true); setStatus("speaking");
    } else if (status === "speaking") {
      if (audioRef.current) audioRef.current.pause();
      else if (speechAvailable) window.speechSynthesis.pause();
      signalNarration(false); setStatus("paused");
    }
  };

  useEffect(() => () => {
    generation.current++;
    abortTtsRequest();
    stopAudio();
    if (speechAvailable) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    signalNarration(false);
  }, [speechAvailable]);

  useEffect(() => {
    const stopWhenHidden = () => {
      if (document.visibilityState === "hidden" && status !== "idle") stop();
    };
    document.addEventListener("visibilitychange", stopWhenHidden);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      window.removeEventListener("pagehide", stop);
    };
  }, [status]);

  return { available, enabled, status, nativeVoiceMissing, recordingStatus, voice, setVoice, speak, stop, toggle, pauseOrResume };
}
