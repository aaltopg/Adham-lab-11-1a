import { useEffect, useRef, useState } from "react";

// An original, looping chiptune. Notes are MIDI pitches, with rests marked by zero.
const melody = [
  76, 0, 79, 81, 79, 0, 76, 74,  72, 76, 0, 77, 76, 74, 72, 0,
  69, 0, 72, 76, 79, 76, 72, 71,  74, 77, 0, 76, 74, 71, 67, 0,
];
const chords = [[48, 55, 60, 64], [53, 60, 65, 69], [45, 52, 57, 60], [43, 50, 55, 59]];
const frequency = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

export function useAdventureMusic() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem("adham-music") !== "off"; } catch { return true; }
  });
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(() => {
    try {
      const stored = localStorage.getItem("adham-music-volume");
      const value = stored === null ? .65 : Number(stored);
      return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : .65;
    } catch { return .65; }
  });
  const volumeRef = useRef(volume);
  const enabledRef = useRef(enabled);
  const active = useRef(false);
  const context = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const narrating = useRef(false);
  const timer = useRef<number | null>(null);

  const stopAudio = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    const ctx = context.current;
    context.current = null;
    masterRef.current = null;
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => undefined);
    setPlaying(false);
  };
  const startAudio = () => {
    if (!enabledRef.current || volumeRef.current <= 0 || document.hidden || context.current || typeof AudioContext === "undefined") return;
    try {
      const ctx = new AudioContext();
      context.current = ctx;
      const master = ctx.createGain();
      master.gain.value = volumeRef.current * .24 * (narrating.current ? .28 : 1);
      masterRef.current = master;
      master.connect(ctx.destination);
      let step = 0;
      let next = ctx.currentTime + .04;
      const duration = 60 / 116 / 2;
      const note = (pitch: number, time: number, length: number, type: OscillatorType, volume: number) => {
        if (!pitch) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = frequency(pitch);
        gain.gain.setValueAtTime(.0001, time);
        gain.gain.exponentialRampToValueAtTime(volume, time + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, time + length);
        osc.connect(gain); gain.connect(master);
        osc.start(time); osc.stop(time + length + .01);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      };
      const schedule = () => {
        while (next < ctx.currentTime + .15) {
          const i = step % melody.length;
          const chord = chords[Math.floor(i / 8)];
          note(melody[i], next, duration * .83, "square", .18);
          note(chord[1 + (i % 3)], next, duration * .65, "sine", .09);
          if (i % 2 === 0) note(chord[(i % 4) === 0 ? 0 : 1], next, duration * 1.55, "triangle", .22);
          next += duration; step++;
        }
      };
      void ctx.resume().then(() => { if (context.current === ctx) setPlaying(true); }).catch(() => {
        if (context.current === ctx) stopAudio();
      });
      schedule();
      timer.current = window.setInterval(schedule, 80);
    } catch { stopAudio(); }
  };
  const start = () => { active.current = true; startAudio(); };
  const stop = () => { active.current = false; stopAudio(); };
  const toggle = () => {
    const next = !enabledRef.current;
    enabledRef.current = next; setEnabled(next);
    try { localStorage.setItem("adham-music", next ? "on" : "off"); } catch { /* Storage is optional. */ }
    if (!next) stopAudio();
    else if (active.current) startAudio();
  };
  const changeVolume = (value: number) => {
    const next = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : volumeRef.current;
    volumeRef.current = next;
    setVolume(next);
    const ctx = context.current;
    if (next === 0) stopAudio();
    else if (ctx && masterRef.current) masterRef.current.gain.setTargetAtTime(next * .24 * (narrating.current ? .28 : 1), ctx.currentTime, .08);
    else if (active.current && enabledRef.current) startAudio();
    try { localStorage.setItem("adham-music-volume", String(next)); } catch { /* Storage is optional. */ }
  };
  useEffect(() => {
    const narration = (event: Event) => {
      narrating.current = Boolean((event as CustomEvent<boolean>).detail);
      const ctx = context.current;
      const gain = masterRef.current?.gain;
      if (ctx && gain) gain.setTargetAtTime(volumeRef.current * .24 * (narrating.current ? .28 : 1), ctx.currentTime, .08);
    };
    const visibility = () => {
      const ctx = context.current;
      if (!ctx) return;
      if (document.hidden) void ctx.suspend().catch(() => undefined);
      else if (active.current && enabledRef.current && volumeRef.current > 0) void ctx.resume().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", visibility);
    const pagehide = () => { active.current = false; stopAudio(); };
    const syncPreferences = (event: StorageEvent) => {
      if (event.key === "adham-music") {
        const nextEnabled = event.newValue !== "off";
        enabledRef.current = nextEnabled; setEnabled(nextEnabled);
        if (!nextEnabled) stopAudio(); else if (active.current) startAudio();
      }
      if (event.key === "adham-music-volume") {
        const stored = event.newValue === null ? .65 : Number(event.newValue);
        const next = Number.isFinite(stored) ? Math.max(0, Math.min(1, stored)) : .65;
        volumeRef.current = next; setVolume(next);
        if (next === 0) stopAudio();
        else if (masterRef.current && context.current) masterRef.current.gain.setTargetAtTime(next * .24 * (narrating.current ? .28 : 1), context.current.currentTime, .08);
        else if (active.current && enabledRef.current) startAudio();
      }
    };
    window.addEventListener("pagehide", pagehide);
    window.addEventListener("storage", syncPreferences);
    window.addEventListener("adham-narration", narration);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pagehide);
      window.removeEventListener("storage", syncPreferences);
      window.removeEventListener("adham-narration", narration);
      if (timer.current !== null) window.clearInterval(timer.current);
      const ctx = context.current;
      if (ctx && ctx.state !== "closed") void ctx.close().catch(() => undefined);
    };
  }, []);
  return { enabled, playing, volume, changeVolume, start, stop, toggle };
}
