export type VaultSymbolId =
  | "triangle"
  | "diamond"
  | "hexagon"
  | "orbit"
  | "star"
  | "shield"
  | "bolt"
  | "robot";

export type VaultSymbolMeta = {
  id: VaultSymbolId;
  ar: string;
  en: string;
  accent: string;
};

export const VAULT_SYMBOLS: readonly VaultSymbolMeta[] = [
  { id: "triangle", ar: "بلورة المثلث", en: "Prism Triangle", accent: "#BA29E2" },
  { id: "diamond", ar: "ماسة الطاقة", en: "Energy Diamond", accent: "#B0F9FF" },
  { id: "hexagon", ar: "سداسي النواة", en: "Core Hexagon", accent: "#64DCA9" },
  { id: "orbit", ar: "مدار الكوكب", en: "Orbital Ring", accent: "#7EA6FF" },
  { id: "star", ar: "نجمة المعمل", en: "Lab Star", accent: "#FFC66B" },
  { id: "shield", ar: "درع أدهم", en: "A11 Shield", accent: "#F277C4" },
  { id: "bolt", ar: "شرارة البرق", en: "Power Bolt", accent: "#FFD86B" },
  { id: "robot", ar: "وجه الروبوت", en: "Bot Companion", accent: "#8BF2FF" },
] as const;

export type VaultCard = {
  index: number;
  symbol: VaultSymbolId;
  matched: boolean;
  revealed: boolean;
  scanned: boolean;
};

export type VaultLevelConfig = {
  level: number;
  pairs: number;
  columns: number;
  studyMs: number;
  reveals: number;
  scans: number;
  ar: string;
  en: string;
};

export const VAULT_LEVELS: readonly VaultLevelConfig[] = [
  { level: 1, pairs: 4, columns: 4, studyMs: 3200, reveals: 3, scans: 2, ar: "المستوى 01 · بداية الذاكرة", en: "LEVEL 01 · MEMORY WARMUP" },
  { level: 2, pairs: 6, columns: 4, studyMs: 3600, reveals: 2, scans: 2, ar: "المستوى 02 · صفوف البلورات", en: "LEVEL 02 · CRYSTAL GRID" },
  { level: 3, pairs: 6, columns: 4, studyMs: 2600, reveals: 2, scans: 1, ar: "المستوى 03 · مسح سريع", en: "LEVEL 03 · RAPID RECALL" },
  { level: 4, pairs: 8, columns: 4, studyMs: 4200, reveals: 2, scans: 2, ar: "المستوى 04 · استدعاء الأنماط", en: "LEVEL 04 · PATTERN RECALL" },
] as const;

export type VaultSavedProgress = {
  bestScore: number;
  clearedLevels: number[];
};

export const VAULT_STORAGE_KEY = "adham-visual-vault-progress";

export function getVaultLevel(level: number): VaultLevelConfig {
  return VAULT_LEVELS.find((entry) => entry.level === level) ?? VAULT_LEVELS[VAULT_LEVELS.length - 1];
}

export function deterministicShuffle<T>(items: readonly T[], seed: number): T[] {
  const result = [...items];
  let state = (seed >>> 0) || 11042026;
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

export function createVaultDeck(level: number, seed = 11): VaultCard[] {
  const config = getVaultLevel(level);
  const picked = VAULT_SYMBOLS.slice(0, config.pairs).map((symbol) => symbol.id);
  const doubled = [...picked, ...picked];
  const shuffled = deterministicShuffle(doubled, seed * 97 + config.level * 131);
  return shuffled.map((symbol, index) => ({
    index,
    symbol,
    matched: false,
    revealed: false,
    scanned: false,
  }));
}

export function buildVaultSequenceRibbon(level: number): VaultSymbolId[] {
  const config = getVaultLevel(level);
  return VAULT_SYMBOLS.slice(0, Math.min(config.pairs, 6)).map((symbol) => symbol.id);
}

export function findUnmatchedPair(deck: readonly VaultCard[]): [number, number] | null {
  const seen = new Map<VaultSymbolId, number>();
  for (const card of deck) {
    if (card.matched) continue;
    const first = seen.get(card.symbol);
    if (first !== undefined) return [first, card.index];
    seen.set(card.symbol, card.index);
  }
  return null;
}

export function countMatches(deck: readonly VaultCard[]): number {
  return Math.floor(deck.filter((card) => card.matched).length / 2);
}

export function calculateMatchScore(combo: number): number {
  const multiplier = Math.max(1, Math.min(combo, 5));
  return 100 * multiplier;
}

export function calculateVaultStars(mistakes: number, pairs: number): 1 | 2 | 3 {
  if (mistakes <= Math.max(2, Math.floor(pairs / 3))) return 3;
  if (mistakes <= pairs) return 2;
  return 1;
}

export function loadVaultProgress(): VaultSavedProgress {
  if (typeof window === "undefined") return { bestScore: 0, clearedLevels: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) ?? "{}") as Partial<VaultSavedProgress>;
    const bestScore = Number.isFinite(raw.bestScore) && (raw.bestScore ?? 0) >= 0 ? Math.floor(Number(raw.bestScore)) : 0;
    const clearedLevels = Array.isArray(raw.clearedLevels)
      ? Array.from(new Set(raw.clearedLevels.filter((v): v is number => Number.isInteger(v) && v >= 1 && v <= 4))).sort((a, b) => a - b)
      : [];
    return { bestScore, clearedLevels };
  } catch {
    return { bestScore: 0, clearedLevels: [] };
  }
}

export function saveVaultProgress(progress: VaultSavedProgress): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify({
      bestScore: Math.max(0, Math.floor(progress.bestScore)),
      clearedLevels: Array.from(new Set(progress.clearedLevels)).sort((a, b) => a - b),
    }));
  } catch {
    /* Progress remains playable when storage is unavailable. */
  }
}
