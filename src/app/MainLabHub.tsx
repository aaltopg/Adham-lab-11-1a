import { useEffect, useRef, useState } from "react";
import AnimatedMainMenuStage from "./AnimatedMainMenuStage";
import type { HomeScreenProps } from "./HomeScreen";
import "./main-lab-hub.css";

export type HubDestination = "secret-missions" | "visual-vault" | "logic-core" | "color-forge" | "garage" | "birthday-11";
type Language = "ar" | "en";
type HubCopy = {
  profileRole: string; profileName: string; level: string; title: string; subtitle: string; play: string; resume: string;
  sound: string; mute: string; fullscreen: string; exitFullscreen: string; visualVault: string; colorForge: string;
  logicCore: string; gallery: string; missions: string; birthday: string; comingSoon: string; open: string;
  home: string; lab: string; inventory: string; store: string; achievements: string; robot: string; settings: string;
  saved: string; openChapters: string; chapters: string; close: string; chapterPrefix: string;
};

const copy: Record<Language, HubCopy> = {
  ar: {
    profileRole: "المستكشف والمخترع", profileName: "أدهم · 11", level: "المستوى 11", title: "أهلاً يا أدهم",
    subtitle: "معملك جاهز. اختار بوابتك وابدأ تصنع مغامرتك.", play: "ابدأ المغامرة", resume: "كمّل المغامرة", sound: "♪ صوت", mute: "♪ صامت", fullscreen: "⛶ ملء", exitFullscreen: "↙ خروج",
    visualVault: "الخزنة البصرية", colorForge: "مصنع الألوان", logicCore: "نواة المنطق", gallery: "المعرض", missions: "المهمات السرية", birthday: "المرحلة الخاصة", comingSoon: "قريبًا", open: "فتح",
    home: "المعمل", lab: "المهمات", inventory: "الجراج", store: "الاحتفال", achievements: "الإنجازات", robot: "جاهز يا أدهم؟", settings: "الإعدادات", saved: "إنجازاتك المحفوظة", openChapters: "فصول المغامرة", chapters: "الفصول", close: "إغلاق", chapterPrefix: "الفصل",
  },
  en: {
    profileRole: "EXPLORER · INVENTOR", profileName: "ADHAM · 11", level: "LEVEL 11", title: "WELCOME, ADHAM",
    subtitle: "Your lab is ready. Choose a portal and create your next adventure.", play: "PLAY", resume: "RESUME", sound: "♪ SOUND", mute: "♪ MUTED", fullscreen: "⛶ FULLSCREEN", exitFullscreen: "↙ EXIT",
    visualVault: "VISUAL VAULT", colorForge: "COLOR FORGE", logicCore: "LOGIC CORE", gallery: "GALLERY", missions: "SECRET MISSIONS", birthday: "SPECIAL STAGE", comingSoon: "COMING SOON", open: "OPEN",
    home: "HOME", lab: "LAB", inventory: "INVENTORY", store: "CELEBRATION", achievements: "ACHIEVEMENTS", robot: "READY, ADHAM?", settings: "SETTINGS", saved: "SAVED ACHIEVEMENTS", openChapters: "ADVENTURE CHAPTERS", chapters: "CHAPTERS", close: "CLOSE", chapterPrefix: "CHAPTER",
  },
};

export function getHubDestinationAction(destination: HubDestination, props: HomeScreenProps): (() => void) | null {
  switch (destination) {
    case "secret-missions": return props.onPortals;
    case "garage": return props.onGarage;
    case "color-forge": return props.onStudio;
    case "birthday-11": return props.onBirthday;
    case "visual-vault": return props.onVisualVault ?? null;
    case "logic-core": return props.onLogicCore ?? null;
  }
}

type AchievementSnapshot = { knownBrands: number; bestGarageScore: number; dreamCar: string | null };
const EMPTY_SNAPSHOT: AchievementSnapshot = { knownBrands: 0, bestGarageScore: 0, dreamCar: null };
function readAchievementSnapshot(): AchievementSnapshot {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  try {
    const rawBrands: unknown = JSON.parse(localStorage.getItem("adham-garage-known-brands") ?? "[]");
    const knownBrands = Array.isArray(rawBrands) ? new Set(rawBrands.filter(item => ["chevrolet", "mitsubishi", "alfa", "kia", "daewoo"].includes(String(item)))).size : 0;
    const savedScore = Number(localStorage.getItem("adham-garage-best-score") ?? 0);
    const bestGarageScore = Number.isInteger(savedScore) && savedScore >= 0 && savedScore <= 5 ? savedScore : 0;
    const savedDream = localStorage.getItem("adham-dream-car");
    return { knownBrands, bestGarageScore, dreamCar: savedDream === "lanos" ? "شيفروليه لانوس" : savedDream === "lancer" ? "ميتسوبيشي لانسر بومة" : null };
  } catch { return EMPTY_SNAPSHOT; }
}

const chapters = ["مغامرة البلورات", "ممر الرياح", "ورشة الضوء", "رسالة العائلة"] as const;
export function getChapterAction(index: number, props: HomeScreenProps): (() => void) | null {
  if (!Number.isInteger(index) || index < 0 || index >= chapters.length) return null;
  if (index === 3 && props.canOpenEnding !== true) return null;
  return () => props.onChapter(index);
}
export function getPrimaryHubAction(props: HomeScreenProps): () => void { return props.hasCheckpoint ? props.onResume : props.onStart; }
function readLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  try { return window.localStorage.getItem("adham-lab-language") === "en" ? "en" : "ar"; } catch { return "ar"; }
}

export default function MainLabHub(props: HomeScreenProps) {
  const [snapshot, setSnapshot] = useState(readAchievementSnapshot);
  const [language, setLanguage] = useState<Language>(readLanguage);
  const [chapterDialogOpen, setChapterDialogOpen] = useState(false);
  const chapterTrigger = useRef<HTMLButtonElement | null>(null);
  const t = copy[language];
  const direction = language === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    const refresh = () => setSnapshot(readAchievementSnapshot());
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || ["adham-garage-known-brands", "adham-garage-best-score", "adham-dream-car"].includes(event.key)) refresh();
      if (event.key === "adham-lab-language") setLanguage(readLanguage());
    };
    const onVisibility = () => { if (!document.hidden) refresh(); };
    window.addEventListener("storage", onStorage); window.addEventListener("focus", refresh); window.addEventListener("pageshow", refresh); document.addEventListener("visibilitychange", onVisibility);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("focus", refresh); window.removeEventListener("pageshow", refresh); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);

  const changeLanguage = () => {
    const next = language === "ar" ? "en" : "ar";
    setLanguage(next);
    try { localStorage.setItem("adham-lab-language", next); } catch { /* Language switching remains available without storage. */ }
  };
  const runDestination = (destination: HubDestination) => getHubDestinationAction(destination, props)?.();
  const startOrResume = getPrimaryHubAction(props);
  const achievementsAvailable = snapshot.knownBrands > 0 || snapshot.bestGarageScore > 0 || snapshot.dreamCar;
  const achievementSummary = achievementsAvailable
    ? [
        snapshot.knownBrands > 0 ? `🚘 ${snapshot.knownBrands}/5` : "",
        snapshot.bestGarageScore > 0 ? `🏅 ${snapshot.bestGarageScore}/5` : "",
        snapshot.dreamCar ? `💙 ${snapshot.dreamCar}` : "",
      ].filter(Boolean).join(" · ")
    : undefined;
  const vaultEnabled = Boolean(props.onVisualVault);
  const logicEnabled = Boolean(props.onLogicCore);
  const galleryAction = props.onGallery ?? props.onGarage;

  const chapterDialog = chapterDialogOpen && (
    <div className="hub-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) { setChapterDialogOpen(false); chapterTrigger.current?.focus(); } }}>
      <section className="hub-chapter-dialog" role="dialog" aria-modal="true" aria-labelledby="hub-chapter-title" dir={direction}>
        <button type="button" className="hub-dialog-close" onClick={() => { setChapterDialogOpen(false); chapterTrigger.current?.focus(); }} aria-label={t.close}>×</button>
        <span className="hub-kicker">{t.openChapters}</span>
        <h2 id="hub-chapter-title">{t.chapters}</h2>
        <div className="hub-chapter-list">
          {chapters.map((chapter, index) => (
            <button type="button" key={chapter} disabled={index === 3 && props.canOpenEnding !== true} onClick={() => { setChapterDialogOpen(false); getChapterAction(index, props)?.(); }}>
              {`${t.chapterPrefix} 0${index + 1}`}
              <strong>{language === "ar" ? chapter : ["CRYSTAL ADVENTURE", "WIND PASSAGE", "LIGHT WORKSHOP", "FAMILY MESSAGE"][index]}</strong>
              {index === 3 && props.canOpenEnding !== true
                ? <small>{language === "ar" ? "تُفتح بعد إكمال المغامرة" : "Unlocks after completing the adventure"}</small>
                : <span aria-hidden="true">↗</span>}
            </button>
          ))}
        </div>
      </section>
    </div>
  );

  return (
    <>
      <AnimatedMainMenuStage
        language={language}
        hasCheckpoint={props.hasCheckpoint}
        soundEnabled={props.soundEnabled}
        fullscreen={props.fullscreen}
        vaultEnabled={vaultEnabled}
        logicEnabled={logicEnabled}
        galleryEnabled={Boolean(props.onGallery)}
        playLabel={props.hasCheckpoint ? t.resume : t.play}
        visualVaultLabel={t.visualVault}
        logicCoreLabel={t.logicCore}
        colorForgeLabel={t.colorForge}
        galleryLabel={t.gallery}
        homeLabel={t.home}
        labLabel={t.lab}
        inventoryLabel={t.inventory}
        storeLabel={t.store}
        achievementsLabel={t.achievements}
        comingSoonLabel={t.comingSoon}
        achievementSummary={achievementSummary}
        onPlay={startOrResume}
        onVisualVault={props.onVisualVault}
        onColorForge={() => runDestination("color-forge")}
        onLogicCore={props.onLogicCore}
        onGallery={galleryAction}
        onLab={() => runDestination("secret-missions")}
        onInventory={() => runDestination("garage")}
        onStore={() => runDestination("birthday-11")}
        onAchievements={props.onGallery}
        onOpenChapters={() => setChapterDialogOpen(true)}
        onToggleLanguage={changeLanguage}
        onToggleFullscreen={props.onFullscreen}
        onToggleSound={props.onSound}
      />
      {chapterDialog}
    </>
  );
}
