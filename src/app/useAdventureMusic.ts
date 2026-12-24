import { useCallback, useEffect, useRef, useState } from "react";

const MUSIC_SRC = "/assets/audio/super-dodo-inspired-calm-theme.mp3";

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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const narrating = useRef(false);

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio(MUSIC_SRC);
      audio.loop = true;
      audio.preload = "auto";
      audio.addEventListener("playing", () => setPlaying(true));
      audio.addEventListener("pause", () => setPlaying(false));
      audio.addEventListener("ended", () => setPlaying(false));
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const applyVolume = useCallback(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = Math.max(0, Math.min(1, volumeRef.current * .72 * (narrating.current ? .3 : 1)));
  }, []);

  const start = useCallback(() => {
    active.current = true;
    if (!enabledRef.current || volumeRef.current <= 0 || document.hidden) return;
    const audio = getAudio();
    applyVolume();
    void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [applyVolume, getAudio]);

  const stop = useCallback(() => {
    active.current = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try { localStorage.setItem("adham-music", next ? "on" : "off"); } catch { /* Storage is optional. */ }
    if (!next) {
      audioRef.current?.pause();
      setPlaying(false);
    } else if (active.current) {
      start();
    }
  }, [start]);

  const changeVolume = useCallback((value: number) => {
    const next = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : volumeRef.current;
    volumeRef.current = next;
    setVolume(next);
    applyVolume();
    try { localStorage.setItem("adham-music-volume", String(next)); } catch { /* Storage is optional. */ }
    if (next === 0) {
      audioRef.current?.pause();
      setPlaying(false);
    } else if (active.current && enabledRef.current && audioRef.current?.paused) {
      start();
    }
  }, [applyVolume, start]);

  useEffect(() => {
    const narration = (event: Event) => {
      narrating.current = Boolean((event as CustomEvent<boolean>).detail);
      applyVolume();
    };
    const visibility = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) audio.pause();
      else if (active.current && enabledRef.current && volumeRef.current > 0) start();
    };
    const pagehide = () => {
      active.current = false;
      audioRef.current?.pause();
      setPlaying(false);
    };
    const syncPreferences = (event: StorageEvent) => {
      if (event.key === "adham-music") {
        const nextEnabled = event.newValue !== "off";
        enabledRef.current = nextEnabled;
        setEnabled(nextEnabled);
        if (!nextEnabled) {
          audioRef.current?.pause();
          setPlaying(false);
        } else if (active.current) start();
      }
      if (event.key === "adham-music-volume") {
        const stored = event.newValue === null ? .65 : Number(event.newValue);
        const next = Number.isFinite(stored) ? Math.max(0, Math.min(1, stored)) : .65;
        volumeRef.current = next;
        setVolume(next);
        applyVolume();
        if (next === 0) {
          audioRef.current?.pause();
          setPlaying(false);
        } else if (active.current && enabledRef.current && audioRef.current?.paused) start();
      }
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pagehide);
    window.addEventListener("storage", syncPreferences);
    window.addEventListener("adham-narration", narration);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pagehide);
      window.removeEventListener("storage", syncPreferences);
      window.removeEventListener("adham-narration", narration);
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [applyVolume, start]);

  return { enabled, playing, volume, changeVolume, start, stop, toggle };
}
