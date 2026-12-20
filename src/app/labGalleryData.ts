import { loadVaultProgress } from "../game/visualVaultRules";
import { loadClearedChambers, LOGIC_CHAMBERS } from "../game/logicCoreRules";
import { CAR_BRANDS } from "./carBrandCatalog";

export const CORKBOARD_ARTWORK = "/assets/aistudio/Gallery_20261220_1797771060_2400a3d1.jpg";
export const GALLERY_ROBOTS_BEST_KEY = "adham-found-robots-best";
export const CUSTOM_ROBOT_KEY = "adham-custom-robot";
export const CHAMPIONSHIP_TROPHY_KEY = "adham-championship-trophy";

export type CustomRobotConfig = {
  name: string;
  head: "round" | "visor" | "antenna";
  body: "classic" | "jet" | "rover";
  primary: string;
  accent: string;
  eyes: "cyan" | "gold" | "mint";
  wings: boolean;
  dragonColor: string;
};

export const DEFAULT_CUSTOM_ROBOT: CustomRobotConfig = {
  name: "بوت-11",
  head: "visor",
  body: "classic",
  primary: "#38bdf8",
  accent: "#a855f7",
  eyes: "cyan",
  wings: true,
  dragonColor: "#14b8a6",
};

export type LabStamp = {
  id: string;
  titleAr: string;
  titleEn: string;
  metric: string;
  unlocked: boolean;
  color: string;
};

export type ExtendedGalleryStats = {
  vaultBest: number;
  vaultLevels: number;
  logicCleared: number;
  logicTotal: number;
  birthdaySparks: number;
  knownBrands: number;
  totalBrands: number;
  bestGarageScore: number;
  dreamCarId: "lanos" | "lancer" | null;
  dreamCar: string | null;
  bestShards: number;
  highwayBest: number;
  marioBoardBest: number;
  robotsFoundBest: number;
  championshipWon: boolean;
  hasCustomRobot: boolean;
  stamps: LabStamp[];
  unlockedStamps: number;
  creatorRankAr: string;
  creatorRankEn: string;
};

const VALID_CAR_IDS = new Set(CAR_BRANDS.map((b) => b.id));

export function loadCustomRobot(): CustomRobotConfig {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_ROBOT;
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_ROBOT_KEY) ?? "null") as Partial<CustomRobotConfig> | null;
    if (!raw || typeof raw !== "object") return DEFAULT_CUSTOM_ROBOT;
    return {
      name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 18) : DEFAULT_CUSTOM_ROBOT.name,
      head: raw.head === "round" || raw.head === "visor" || raw.head === "antenna" ? raw.head : DEFAULT_CUSTOM_ROBOT.head,
      body: raw.body === "classic" || raw.body === "jet" || raw.body === "rover" ? raw.body : DEFAULT_CUSTOM_ROBOT.body,
      primary: typeof raw.primary === "string" ? raw.primary : DEFAULT_CUSTOM_ROBOT.primary,
      accent: typeof raw.accent === "string" ? raw.accent : DEFAULT_CUSTOM_ROBOT.accent,
      eyes: raw.eyes === "cyan" || raw.eyes === "gold" || raw.eyes === "mint" ? raw.eyes : DEFAULT_CUSTOM_ROBOT.eyes,
      wings: Boolean(raw.wings),
      dragonColor: typeof raw.dragonColor === "string" ? raw.dragonColor : DEFAULT_CUSTOM_ROBOT.dragonColor,
    };
  } catch {
    return DEFAULT_CUSTOM_ROBOT;
  }
}

export function saveCustomRobot(config: CustomRobotConfig, previewOnly = false): void {
  if (previewOnly || typeof window === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_ROBOT_KEY, JSON.stringify(config));
  } catch {
    /* Optional local save */
  }
}

export function readExtendedGalleryStats(): ExtendedGalleryStats {
  const vault = loadVaultProgress();
  const logicCleared = loadClearedChambers();
  let birthdaySparks = 0;
  let knownBrands = 0;
  let bestGarageScore = 0;
  let dreamCarId: "lanos" | "lancer" | null = null;
  let dreamCar: string | null = null;
  let bestShards = 0;
  let highwayBest = 0;
  let marioBoardBest = 0;
  let robotsFoundBest = 0;
  let championshipWon = false;
  let hasCustomRobot = false;

  if (typeof window !== "undefined") {
    try {
      const sparks: unknown = JSON.parse(localStorage.getItem("adham-birthday-11-sparks") ?? "[]");
      if (Array.isArray(sparks)) birthdaySparks = new Set(sparks).size;

      const brands: unknown = JSON.parse(localStorage.getItem("adham-garage-known-brands") ?? "[]");
      if (Array.isArray(brands)) {
        knownBrands = new Set(brands.map(String).filter((id) => VALID_CAR_IDS.has(id))).size;
      }

      const gScore = Number(localStorage.getItem("adham-garage-best-score") ?? 0);
      if (Number.isInteger(gScore) && gScore >= 0 && gScore <= 5) bestGarageScore = gScore;

      const dream = localStorage.getItem("adham-dream-car");
      if (dream === "lanos") {
        dreamCarId = "lanos";
        dreamCar = "Chevrolet Lanos";
      } else if (dream === "lancer") {
        dreamCarId = "lancer";
        dreamCar = "Mitsubishi Lancer";
      }

      const progressRaw: unknown = JSON.parse(localStorage.getItem("adham-lab-11-progress") ?? "{}");
      if (progressRaw && typeof progressRaw === "object" && "bestShards" in progressRaw) {
        bestShards = Number((progressRaw as { bestShards?: unknown }).bestShards ?? 0) || 0;
      }

      const hw = Number(localStorage.getItem("adham-highway-best-score") ?? 0);
      if (Number.isFinite(hw) && hw > 0) highwayBest = Math.floor(hw);

      const mb = Number(localStorage.getItem("adham-mario-board-best") ?? 0);
      if (Number.isFinite(mb) && mb > 0) marioBoardBest = Math.floor(mb);

      const rf = Number(localStorage.getItem(GALLERY_ROBOTS_BEST_KEY) ?? 0);
      if (Number.isFinite(rf) && rf > 0) robotsFoundBest = Math.floor(rf);

      championshipWon = localStorage.getItem(CHAMPIONSHIP_TROPHY_KEY) === "won";
      hasCustomRobot = Boolean(localStorage.getItem(CUSTOM_ROBOT_KEY));
    } catch {
      /* Missing localStorage returns zeroed counts. */
    }
  }

  const totalBrands = CAR_BRANDS.length;
  const stamps: LabStamp[] = [
    {
      id: "vault",
      titleAr: "بطل الذاكرة البصرية",
      titleEn: "Visual Vault",
      metric: `${vault.clearedLevels.length}/4`,
      unlocked: vault.clearedLevels.length > 0,
      color: "#38bdf8",
    },
    {
      id: "logic",
      titleAr: "عبقري المنطق",
      titleEn: "Logic Champ",
      metric: `${logicCleared.length}/${LOGIC_CHAMBERS.length}`,
      unlocked: logicCleared.length > 0,
      color: "#a855f7",
    },
    {
      id: "missions",
      titleAr: "مستكشف البوابات",
      titleEn: "Portal Explorer",
      metric: `${bestShards}/10`,
      unlocked: bestShards > 0,
      color: "#2dd4bf",
    },
    {
      id: "garage",
      titleAr: "خبير الكروم",
      titleEn: "Garage Expert",
      metric: `${knownBrands}/${totalBrands}`,
      unlocked: knownBrands >= 3 || bestGarageScore > 0,
      color: "#f59e0b",
    },
    {
      id: "highway",
      titleAr: "بطل سباق التيربو",
      titleEn: "Turbo Racer",
      metric: `${highwayBest}`,
      unlocked: highwayBest > 0,
      color: "#22c55e",
    },
    {
      id: "board",
      titleAr: "نجم اللعبة اللوحية",
      titleEn: "Board Hero",
      metric: `${marioBoardBest}`,
      unlocked: marioBoardBest > 0,
      color: "#ef4444",
    },
    {
      id: "robots",
      titleAr: "صيّاد الروبوتات",
      titleEn: "Robot Finder",
      metric: `${robotsFoundBest}/8`,
      unlocked: robotsFoundBest >= 4,
      color: "#67e8f9",
    },
    {
      id: "workshop",
      titleAr: "صانع الروبوتات",
      titleEn: "Master Builder",
      metric: hasCustomRobot ? "✓" : "0/1",
      unlocked: hasCustomRobot,
      color: "#facc15",
    },
    {
      id: "championship",
      titleAr: "كأس بطولة الروبوتات",
      titleEn: "Robotics Champ",
      metric: championshipWon ? "🥇" : "0/1",
      unlocked: championshipWon,
      color: "#fb923c",
    },
    {
      id: "birthday",
      titleAr: "شرارات عيد الميلاد 11",
      titleEn: "Creator Level 11",
      metric: `${birthdaySparks}/11`,
      unlocked: birthdaySparks === 11,
      color: "#f472b6",
    },
  ];

  const unlockedStamps = stamps.filter((s) => s.unlocked).length;
  const creatorRankAr =
    unlockedStamps >= 8
      ? "أسطورة معمل أدهم 11"
      : unlockedStamps >= 5
        ? "مخترع رئيسي · المستوى 11"
        : unlockedStamps >= 2
          ? "صانع مبدع في المعمل"
          : "مستكشف جديد · جاهز للانطلاق";
  const creatorRankEn =
    unlockedStamps >= 8
      ? "Lab 11 Legend"
      : unlockedStamps >= 5
        ? "Master Builder · Level 11"
        : unlockedStamps >= 2
          ? "Creative Maker"
          : "Junior Inventor";

  return {
    vaultBest: vault.bestScore,
    vaultLevels: vault.clearedLevels.length,
    logicCleared: logicCleared.length,
    logicTotal: LOGIC_CHAMBERS.length,
    birthdaySparks,
    knownBrands,
    totalBrands,
    bestGarageScore,
    dreamCarId,
    dreamCar,
    bestShards,
    highwayBest,
    marioBoardBest,
    robotsFoundBest,
    championshipWon,
    hasCustomRobot,
    stamps,
    unlockedStamps,
    creatorRankAr,
    creatorRankEn,
  };
}
