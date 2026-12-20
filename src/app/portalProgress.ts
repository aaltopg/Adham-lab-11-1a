import type { PortalIndex } from "./PortalScreen";

export type PortalProgress = { portal: PortalIndex; step: number; choice: number | null; savedAt?: number };
const KEY = "adham-lab-11-comic-progress";
const CHANGE_EVENT = "adham:portal-progress-change";

function isPortalIndex(value: unknown): value is PortalIndex {
  return value === 0 || value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function isPortalProgress(value: unknown): value is PortalProgress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const progress = value as Record<string, unknown>;
  return isPortalIndex(progress.portal)
    && typeof progress.step === "number" && Number.isInteger(progress.step) && progress.step >= 0 && progress.step <= 4
    && (progress.choice === null || progress.choice === 0 || progress.choice === 1)
    && (progress.savedAt === undefined || (typeof progress.savedAt === "number" && Number.isFinite(progress.savedAt) && progress.savedAt >= 0 && progress.savedAt <= Date.now() + 60_000))
    && (progress.step < 3 || progress.choice !== null);
}

export function loadPortalProgress(): PortalProgress | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return isPortalProgress(value) ? value : null;
  } catch { return null; }
}

export function savePortalProgress(value: PortalProgress) {
  if (!isPortalProgress(value)) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...value, savedAt: Date.now() }));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch { return false; }
}

export function clearPortalProgress() {
  try { localStorage.removeItem(KEY); window.dispatchEvent(new Event(CHANGE_EVENT)); } catch { /* Storage may be unavailable. */ }
}

export function subscribePortalProgress(listener: (progress: PortalProgress | null) => void) {
  const sync = (event: StorageEvent) => {
    try {
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (event.key === KEY || event.key === null) listener(loadPortalProgress());
    } catch { /* Storage may be unavailable in a restricted browser. */ }
  };
  const syncSameTab = () => listener(loadPortalProgress());
  window.addEventListener("storage", sync);
  window.addEventListener(CHANGE_EVENT, syncSameTab);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener(CHANGE_EVENT, syncSameTab);
  };
}
