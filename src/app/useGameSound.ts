import { useCallback, useEffect, useRef, useState } from "react";

const SOUND_KEY = "adham-lab-sound";

export function useGameSound() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(SOUND_KEY) !== "off"; } catch { return true; }
  });
  const enabledRef = useRef(enabled);
  const contextRef = useRef<AudioContext | null>(null);
  const fireworksRef = useRef<HTMLAudioElement | null>(null);
  const closeContext = useCallback(() => {
    const context = contextRef.current;
    contextRef.current = null;
    if (context && context.state !== "closed") void context.close().catch(() => undefined);
    fireworksRef.current?.pause();
    fireworksRef.current = null;
  }, []);

  const play = useCallback((kind: "tap" | "collect" | "complete") => {
    if (!enabledRef.current) return;
    try {
      const context = contextRef.current && contextRef.current.state !== "closed" ? contextRef.current : new AudioContext();
      contextRef.current = context;
      if (context.state === "suspended") void context.resume().catch(() => undefined);
      const notes = kind === "complete" ? [523, 659, 784] : kind === "collect" ? [740, 988] : [440];
      notes.forEach((frequency, index) => {
        const start = context.currentTime + index * 0.075;
        const oscillator = context.createOscillator();
        const volume = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        volume.gain.setValueAtTime(0.001, start);
        volume.gain.exponentialRampToValueAtTime(0.045, start + 0.012);
        volume.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
        oscillator.connect(volume);
        volume.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.14);
        oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
      });
    } catch { /* Audio is optional when the browser does not support it. */ }
  }, []);

  const playFireworks = useCallback(() => {
    if (!enabledRef.current) return;
    try {
      fireworksRef.current?.pause();
      const audio = new Audio("/assets/audio/celebration-firework-sfx.mp3");
      audio.preload = "auto";
      audio.volume = 0.9;
      fireworksRef.current = audio;
      audio.addEventListener("ended", () => {
        if (fireworksRef.current === audio) fireworksRef.current = null;
      }, { once: true });
      void audio.play().catch(() => { if (fireworksRef.current === audio) fireworksRef.current = null; });
    } catch { /* Local sound effects are optional if audio is unavailable. */ }
  }, []);

  const toggle = useCallback(() => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try { localStorage.setItem(SOUND_KEY, next ? "on" : "off"); } catch { /* Storage may be unavailable. */ }
    if (next) play("tap"); else closeContext();
  }, [closeContext, play]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== SOUND_KEY) return;
      const next = event.newValue === "on";
      enabledRef.current = next;
      setEnabled(next);
      if (!next) closeContext();
    };
    const pagehide = () => closeContext();
    window.addEventListener("storage", sync);
    window.addEventListener("pagehide", pagehide);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pagehide", pagehide);
      closeContext();
    };
  }, [closeContext]);

  return { enabled, toggle, play, playFireworks };
}
