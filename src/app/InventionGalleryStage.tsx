import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { readExtendedGalleryStats } from "./labGalleryData";
import InventorPassportView from "./InventorPassportView";
import CorkboardGalleryView from "./CorkboardGalleryView";
import FindRobotsMiniGame from "./FindRobotsMiniGame";
import WorldInventionTourView from "./WorldInventionTourView";
import RobotBuilderWorkshop from "./RobotBuilderWorkshop";
import RoboticsChampionship from "./RoboticsChampionship";
import "./invention-gallery.css";
import "./gallery-extras.css";

export const GALLERY_HUD_ARTWORK = "/assets/aistudio/1797722027843_c7a1d9b8.jpg";

type Language = "ar" | "en";
type GalleryView =
  | "hud"
  | "cards"
  | "passport"
  | "corkboard"
  | "find-robots"
  | "world-tour"
  | "robot-builder"
  | "championship";
type Tab = "all" | "puzzles" | "creative" | "archive";
type SheetPreview = { src: string; title: string; alt: string };

type Props = {
  onBack: () => void;
  onVisualVault: () => void;
  onLogicCore: () => void;
  onGarage: () => void;
  onStudio: () => void;
  onBirthday: () => void;
  onPortals: () => void;
};

const STAGE_ART = {
  vault: "/assets/aistudio/1797705483332_98bb24d4.jpg",
  logic: "/assets/aistudio/1797706967941_de417844.jpg",
  missions: "/assets/aistudio/1797706104070_e682744d.jpg",
  lanos: "/src/assets/images/car_chevrolet_lanos_realistic_1797703489699.jpg",
  lancer: "/src/assets/images/car_mitsubishi_lancer_boma_realistic_1797703489926.jpg",
  studio: "/assets/aistudio/image_4b9aa14b.png",
  birthday: "/assets/aistudio/image_8c4bda1f.png",
  characterSheet: "/assets/aistudio/Character_reference_sheet_for_boy_c2ee7969_2K_81907132.jpg",
  conceptBoard: "/assets/aistudio/Gallery_20261213_1797172375_31ac1880.jpg",
} as const;

function readLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  try {
    return window.localStorage.getItem("adham-lab-language") === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

export default function InventionGalleryStage(props: Props) {
  const [language, setLanguage] = useState<Language>(readLanguage);
  const [view, setView] = useState<GalleryView>("hud");
  const [statsTick, setStatsTick] = useState(0);
  const [tab, setTab] = useState<Tab>("all");
  const [lightbox, setLightbox] = useState<SheetPreview | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [toast, setToast] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<SVGGElement>(null);
  const drawingsRef = useRef<SVGGElement>(null);
  const badgesRef = useRef<SVGGElement>(null);
  const puzzlesRef = useRef<SVGGElement>(null);
  const roboticsRef = useRef<SVGGElement>(null);
  const botRef = useRef<SVGGElement>(null);
  const charRef = useRef<SVGGElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const toastTimerRef = useRef<number | null>(null);

  const stats = useMemo(readExtendedGalleryStats, [statsTick]);
  const refreshStats = () => setStatsTick((n) => n + 1);
  const isAr = language === "ar";
  const direction = isAr ? "rtl" : "ltr";

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightbox]);

  useEffect(() => {
    if (view !== "hud") return;
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const layers = [
      { ref: bgRef, depth: 0.02 },
      { ref: puzzlesRef, depth: 0.04 },
      { ref: roboticsRef, depth: 0.04 },
      { ref: drawingsRef, depth: 0.05 },
      { ref: badgesRef, depth: 0.05 },
      { ref: charRef, depth: 0.06 },
      { ref: botRef, depth: 0.09 },
    ];

    let rafId = 0;
    const tick = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.09;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.09;
      for (const layer of layers) {
        const el = layer.ref.current;
        if (!el) continue;
        const scale = layer.depth * 140;
        el.style.translate = `${(currentRef.current.x * scale).toFixed(2)}px ${(currentRef.current.y * scale).toFixed(2)}px`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [view]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
      toastTimerRef.current = null;
    }, 1500);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    targetRef.current.x = Math.max(-1, Math.min(1, nx));
    targetRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
  };

  const dispatchAction = (action: string, callback: () => void) => () => {
    showToast(isAr ? `تم فتح: ${action}` : `Opening: ${action}`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("adhamLabAction", { detail: { action } }));
    }
    callback();
  };

  const activateOnKey = (fn: () => void) => (event: KeyboardEvent<SVGGraphicsElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fn();
    }
  };

  const toggleLanguage = () => {
    const next: Language = language === "ar" ? "en" : "ar";
    setLanguage(next);
    try {
      localStorage.setItem("adham-lab-language", next);
    } catch {
      /* Optional storage. */
    }
  };

  const openGalleryTab = (nextTab: Tab) => {
    setTab(nextTab);
    setView("cards");
  };

  const cards = [
    {
      id: "vault",
      group: "puzzles" as const,
      image: STAGE_ART.vault,
      isCar: false,
      title: isAr ? "الخزنة البصرية" : "Visual Vault",
      kicker: isAr ? "تحدي الذاكرة · 4 مستويات" : "Pattern Recall · 4 Levels",
      metric: stats.vaultBest > 0 ? `${stats.vaultBest} PTS · ${stats.vaultLevels}/4` : `${stats.vaultLevels}/4`,
      unlocked: stats.vaultLevels > 0,
      statusLabel: stats.vaultLevels >= 4 ? (isAr ? "مكتمل" : "CLEARED") : stats.vaultLevels > 0 ? (isAr ? "قيد التقدم" : "ACTIVE") : (isAr ? "جاهز" : "READY"),
      desc: isAr ? "طابق رموز المعمل بالمسح والكشف لبناء أعلى سلسلة." : "Match lab symbol pairs using Reveal and Scan charges.",
      cta: isAr ? "افتح الخزنة البصرية" : "Open Visual Vault",
      action: props.onVisualVault,
    },
    {
      id: "logic",
      group: "puzzles" as const,
      image: STAGE_ART.logic,
      isCar: false,
      title: isAr ? "نواة المنطق" : "Logic Core",
      kicker: isAr ? "مسارات الطاقة · 4 غرف" : "Energy Pathways · 4 Chambers",
      metric: `${stats.logicCleared}/${stats.logicTotal}`,
      unlocked: stats.logicCleared > 0,
      statusLabel: stats.logicCleared >= stats.logicTotal ? (isAr ? "مكتمل" : "CLEARED") : stats.logicCleared > 0 ? (isAr ? "قيد التقدم" : "ACTIVE") : (isAr ? "جاهز" : "READY"),
      desc: isAr ? "دوّر وصلات الطاقة لفتح قلب المفاعل." : "Rotate conduit nodes to energize the core output.",
      cta: isAr ? "افتح نواة المنطق" : "Open Logic Core",
      action: props.onLogicCore,
    },
    {
      id: "missions",
      group: "puzzles" as const,
      image: STAGE_ART.missions,
      isCar: false,
      title: isAr ? "المهمات السرية" : "Secret Missions",
      kicker: isAr ? "البوابات الثلاث" : "Three Adventure Portals",
      metric: `${stats.bestShards}/10`,
      unlocked: stats.bestShards > 0,
      statusLabel: stats.bestShards >= 10 ? (isAr ? "مكتمل" : "CLEARED") : stats.bestShards > 0 ? (isAr ? "قيد التقدم" : "ACTIVE") : (isAr ? "جاهز" : "READY"),
      desc: isAr ? "بوابة الوادي وممر الرياح وورشة الضوء." : "Valley Gate, Wind Passage, and Light Workshop.",
      cta: isAr ? "افتح المهمات السرية" : "Open Secret Missions",
      action: props.onPortals,
    },
    {
      id: "garage",
      group: "creative" as const,
      image: stats.dreamCarId === "lanos" ? STAGE_ART.lanos : STAGE_ART.lancer,
      isCar: true,
      title: isAr ? "جراج أدهم" : "The Creator's Garage",
      kicker: isAr ? "ماركات السيارات" : "Car Brand Challenge",
      metric: `${stats.knownBrands}/${stats.totalBrands} · ${stats.bestGarageScore}/5`,
      unlocked: stats.knownBrands > 0 || stats.bestGarageScore > 0,
      statusLabel: stats.knownBrands >= stats.totalBrands ? (isAr ? "خبير" : "MASTERED") : stats.knownBrands > 0 ? (isAr ? "قيد التقدم" : "ACTIVE") : (isAr ? "جاهز" : "READY"),
      desc: stats.dreamCar
        ? (isAr ? `سيارة أحلامك المختارة: ${stats.dreamCar}` : `Dream car selected: ${stats.dreamCar}`)
        : (isAr ? "اكتشف علامات السيارات واختَر عربية أحلامك." : "Discover car brands and pick your dream ride."),
      cta: isAr ? "افتح الجراج" : "Open Garage",
      action: props.onGarage,
    },
    {
      id: "studio",
      group: "creative" as const,
      image: STAGE_ART.studio,
      isCar: false,
      title: isAr ? "مصنع الألوان" : "Color Forge Studio",
      kicker: isAr ? "رسم ومكعبات" : "Drawing & Blocks",
      metric: isAr ? "مفتوح" : "READY",
      unlocked: true,
      statusLabel: isAr ? "مفتوح" : "OPEN",
      desc: isAr ? "لوّن الحيوانات وابنِ أشكالك بالمكعبات." : "Color creatures and design block mosaics.",
      cta: isAr ? "افتح مصنع الألوان" : "Open Color Forge",
      action: props.onStudio,
    },
    {
      id: "birthday",
      group: "creative" as const,
      image: STAGE_ART.birthday,
      isCar: false,
      title: isAr ? "عيد ميلاد أدهم 11" : "Happy 11th Birthday",
      kicker: isAr ? "المرحلة الخاصة" : "Special Event Stage",
      metric: `${stats.birthdaySparks}/11`,
      unlocked: stats.birthdaySparks === 11,
      statusLabel: stats.birthdaySparks === 11 ? (isAr ? "مكتمل" : "CLEARED") : stats.birthdaySparks > 0 ? (isAr ? "قيد التقدم" : "ACTIVE") : (isAr ? "خاص" : "EVENT"),
      desc: isAr ? "اجمع 11 شرارة مضيئة لفتح مفاجأة عيد الميلاد." : "Collect all 11 glowing sparks to unlock the birthday surprise.",
      cta: isAr ? "افتح مرحلة العيد" : "Open Birthday Stage",
      action: props.onBirthday,
    },
  ];

  const unlockedCount = cards.filter((card) => card.unlocked).length;
  const visibleCards = tab === "all" ? cards : cards.filter((card) => card.group === tab);

  const sheets: Array<SheetPreview & { desc: string }> = [
    {
      src: STAGE_ART.characterSheet,
      title: isAr ? "المرجع الرسمي لشخصية أدهم" : "Master Character Reference Sheet",
      alt: isAr ? "ورقة مرجع شخصية أدهم المعتمدة" : "Approved Adham Master Character Reference Sheet",
      desc: isAr ? "الهوية البصرية المعتمدة والألوان والتعبيرات والحركات الأساسية." : "Canonical palette, expressions, outfits, and animation key poses.",
    },
    {
      src: STAGE_ART.conceptBoard,
      title: isAr ? "لوحة مراحل معمل أدهم 11" : "Nine-Screen Lab Concept Board",
      alt: isAr ? "لوحة المراحل الثمانية للعبة ADHAM LAB 11" : "ADHAM LAB 11 concept board showing all stages",
      desc: isAr ? "المهمات السرية، مصنع الألوان، القائمة الرئيسية، الجراج، الخزنة البصرية، عيد الميلاد، المعرض، نواة المنطق." : "Secret Missions, Color Forge, Main Hub, Creator's Garage, Visual Vault, Birthday 11, Invention Gallery, and Logic Core.",
    },
  ];

  return (
    <section className="gallery-stage" dir={direction} aria-labelledby="invention-gallery-title">
      <header className="gallery-topbar">
        <button type="button" className="gallery-btn" onClick={props.onBack}>
          {isAr ? "← العودة للمعمل" : "← Lab Hub"}
        </button>
        <div className="gallery-heading">
          <small>{isAr ? "قاعة الإنجازات والملفات" : "EXHIBITION HALL · LEVEL 11"}</small>
          <h1 id="invention-gallery-title">
            {isAr ? "معرض اختراعات أدهم" : "ADHAM'S INVENTION GALLERY"}
          </h1>
        </div>
        <div className="gallery-topbar-actions">
          <button
            type="button"
            className="gallery-btn"
            onClick={() => setView(view === "hud" ? "cards" : "hud")}
          >
            {view === "hud" ? (isAr ? "بطاقات المعرض" : "Cards View") : (isAr ? "واجهة 9:16" : "9:16 Stage")}
          </button>
          <button type="button" className="gallery-btn" onClick={toggleLanguage} aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}>
            {isAr ? "EN" : "ع"}
          </button>
        </div>
      </header>

      <nav className="gx-nav-strip" aria-label={isAr ? "أقسام معرض الاختراعات" : "Invention Gallery sections"}>
        {(
          [
            { id: "hud", label: isAr ? "واجهة المعرض" : "9:16 Hall" },
            { id: "cards", label: isAr ? "الإنجازات" : "Cards" },
            { id: "passport", label: isAr ? "جواز السفر" : "Passport" },
            { id: "corkboard", label: isAr ? "لوحة الفلّين" : "Corkboard" },
            { id: "find-robots", label: isAr ? "اعثر على الروبوتات" : "Find Robots" },
            { id: "world-tour", label: isAr ? "خريطة الجولة" : "World Tour" },
            { id: "robot-builder", label: isAr ? "ورشة الروبوت" : "Robot Builder" },
            { id: "championship", label: isAr ? "بطولة الروبوتات" : "Championship" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            className="gx-nav-btn"
            aria-pressed={view === item.id}
            onClick={() => {
              refreshStats();
              setView(item.id);
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {view === "passport" && (
        <InventorPassportView
          stats={stats}
          isAr={isAr}
          onJump={(target) => {
            if (target === "vault") props.onVisualVault();
            else if (target === "logic") props.onLogicCore();
            else if (target === "missions") props.onPortals();
            else if (target === "garage") props.onGarage();
            else if (target === "birthday") props.onBirthday();
            else setView(target);
          }}
        />
      )}

      {view === "corkboard" && (
        <CorkboardGalleryView
          stats={stats}
          isAr={isAr}
          onZoomImage={(src, title, alt) => setLightbox({ src, title, alt })}
          onJump={(target) => {
            if (target === "garage") props.onGarage();
            else if (target === "studio") props.onStudio();
            else setView(target);
          }}
        />
      )}

      {view === "find-robots" && (
        <FindRobotsMiniGame isAr={isAr} onScoreSaved={refreshStats} />
      )}

      {view === "world-tour" && (
        <WorldInventionTourView
          stats={stats}
          isAr={isAr}
          onSelectStop={(id) => {
            if (id === "logic") props.onLogicCore();
            else if (id === "garage") props.onGarage();
            else if (id === "portals") props.onPortals();
            else setView(id);
          }}
        />
      )}

      {view === "robot-builder" && (
        <RobotBuilderWorkshop isAr={isAr} onSaved={refreshStats} />
      )}

      {view === "championship" && (
        <RoboticsChampionship
          isAr={isAr}
          onWon={refreshStats}
          onExit={() => {
            refreshStats();
            setView("passport");
          }}
        />
      )}

      {view === "hud" && (
        <div className="gallery-depth-wrap">
          <div
            ref={stageRef}
            id="gallery-stage"
            className="gallery-depth-stage"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {imageFailed ? (
              <div className="gallery-depth-fallback" role="img" aria-label="Adham's Invention Gallery 9:16 Scene">
                <strong>ADHAM'S INVENTION GALLERY</strong>
                <small>{isAr ? "اضغط بالأسفل لفتح بطاقات المعرض" : "Tap below to open the exhibition cards"}</small>
              </div>
            ) : (
              <svg
                className="gallery-ui-layers"
                viewBox="0 0 1080 1920"
                role="group"
                aria-label={isAr ? "واجهة معرض اختراعات أدهم المتحركة 9 إلى 16" : "Animated 9:16 Invention Gallery UI"}
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <clipPath id="clip-ig-hud">
                    <rect x="0" y="0" width="1080" height="260" />
                  </clipPath>
                  <clipPath id="clip-ig-drawings">
                    <polygon points="35,345 430,450 430,960 35,950" />
                  </clipPath>
                  <clipPath id="clip-ig-badges">
                    <polygon points="690,340 1045,270 1045,1010 690,1010" />
                  </clipPath>
                  <clipPath id="clip-ig-puzzles">
                    <polygon points="15,1010 435,1010 435,1605 15,1605" />
                  </clipPath>
                  <clipPath id="clip-ig-robotics">
                    <polygon points="620,1020 1065,1020 1065,1610 620,1610" />
                  </clipPath>
                  <clipPath id="clip-ig-bot">
                    <rect x="550" y="950" width="195" height="250" rx="30" />
                  </clipPath>
                  <clipPath id="clip-ig-character">
                    <polygon points="395,980 655,980 665,1760 390,1760" />
                  </clipPath>
                  <clipPath id="clip-ig-bottom">
                    <rect x="0" y="1765" width="1080" height="155" />
                  </clipPath>
                  <filter id="igDepthShadow" x="-12%" y="-12%" width="124%" height="128%">
                    <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#030714" floodOpacity="0.62" />
                  </filter>
                  <filter id="igDepthShadowGlow" x="-15%" y="-15%" width="130%" height="130%">
                    <feDropShadow dx="0" dy="14" stdDeviation="18" floodColor="#38bdf8" floodOpacity="0.55" />
                  </filter>
                  <filter id="igHeroShadow" x="-18%" y="-10%" width="136%" height="124%">
                    <feDropShadow dx="0" dy="22" stdDeviation="18" floodColor="#020612" floodOpacity="0.72" />
                  </filter>
                  <radialGradient id="igContactShadow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#020612" stopOpacity="0.72" />
                    <stop offset="65%" stopColor="#04091a" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#04091a" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="igEyelidL" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#D79973" />
                    <stop offset="65%" stopColor="#EFBA94" />
                    <stop offset="100%" stopColor="#E4A780" />
                  </linearGradient>
                  <linearGradient id="igEyelidR" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#CE916D" />
                    <stop offset="65%" stopColor="#EAAE88" />
                    <stop offset="100%" stopColor="#DF9F79" />
                  </linearGradient>
                </defs>

                {/* 1. الخلفية البعيدة (Parallax خفيف) */}
                <g id="layer-bg" ref={bgRef} className="ig-layer ig-layer--bg" data-depth="0.02">
                  <image
                    href={GALLERY_HUD_ARTWORK}
                    x="-18"
                    y="-24"
                    width="1116"
                    height="1968"
                    preserveAspectRatio="xMidYMid slice"
                    opacity="0.94"
                    onError={() => setImageFailed(true)}
                  />
                </g>

                {/* ذرات إضاءة هولوجرام للعمق */}
                <g id="layer-motes" aria-hidden="true">
                  <circle className="ig-mote ig-mote--slow" cx="185" cy="940" r="4" fill="#7ef9ff" style={{ animationDelay: "0s" }} />
                  <circle className="ig-mote" cx="310" cy="1180" r="3.5" fill="#c084fc" style={{ animationDelay: "1.4s" }} />
                  <circle className="ig-mote ig-mote--fast" cx="760" cy="1080" r="4" fill="#7ef9ff" style={{ animationDelay: "2.1s" }} />
                  <circle className="ig-mote ig-mote--slow" cx="890" cy="880" r="3.5" fill="#fde047" style={{ animationDelay: "0.7s" }} />
                  <circle className="ig-mote" cx="460" cy="760" r="3" fill="#7ef9ff" style={{ animationDelay: "3.2s" }} />
                  <circle className="ig-mote ig-mote--fast" cx="620" cy="640" r="3" fill="#c084fc" style={{ animationDelay: "2.7s" }} />
                </g>

                {/* 2. لوحات الرسومات الإبداعية (Creative Drawings) */}
                <g
                  id="layer-drawings"
                  ref={drawingsRef}
                  className="ig-layer ig-layer--depth-panel ig-anim-float-slow ig-panel-zone"
                  data-depth="0.05"
                  clipPath="url(#clip-ig-drawings)"
                  role="button"
                  tabIndex={0}
                  aria-label={isAr ? "افتح مصنع الألوان والرسومات" : "Open Creative Drawings studio"}
                  onClick={dispatchAction("ARTWORK", props.onStudio)}
                  onKeyDown={activateOnKey(dispatchAction("ARTWORK", props.onStudio))}
                >
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 3. لوحة الشارات والكؤوس (Badges & Trophies) */}
                <g
                  id="layer-badges"
                  ref={badgesRef}
                  className="ig-layer ig-layer--depth-panel ig-anim-float-badges ig-panel-zone"
                  data-depth="0.05"
                  clipPath="url(#clip-ig-badges)"
                  role="button"
                  tabIndex={0}
                  aria-label={isAr ? "افتح الإنجازات والشارات" : "Open Badges and Trophies"}
                  onClick={dispatchAction("ACHIEVEMENTS", () => openGalleryTab("all"))}
                  onKeyDown={activateOnKey(dispatchAction("ACHIEVEMENTS", () => openGalleryTab("all")))}
                >
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 4. منصة الألغاز المكتملة (Completed Puzzles) */}
                <g
                  id="layer-puzzles"
                  ref={puzzlesRef}
                  className="ig-layer ig-anim-pulse-glow ig-panel-zone"
                  data-depth="0.04"
                  clipPath="url(#clip-ig-puzzles)"
                  role="button"
                  tabIndex={0}
                  aria-label={isAr ? "افتح الألغاز المكتملة" : "Open Completed Puzzles"}
                  onClick={dispatchAction("PUZZLES", () => openGalleryTab("puzzles"))}
                  onKeyDown={activateOnKey(dispatchAction("PUZZLES", () => openGalleryTab("puzzles")))}
                >
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 5. منصة الاختراعات والروبوتات (Inventions & Robotics) */}
                <g
                  id="layer-robotics"
                  ref={roboticsRef}
                  className="ig-layer ig-anim-pulse-glow ig-panel-zone"
                  data-depth="0.04"
                  clipPath="url(#clip-ig-robotics)"
                  role="button"
                  tabIndex={0}
                  aria-label={isAr ? "افتح جراج الاختراعات والسيارات" : "Open Inventions and Garage"}
                  onClick={dispatchAction("ROBOTS", props.onGarage)}
                  onKeyDown={activateOnKey(dispatchAction("ROBOTS", props.onGarage))}
                >
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* ظلال التلامس الأرضية للعمق */}
                <ellipse className="ig-anim-bot-shadow" cx="655" cy="1240" rx="76" ry="22" fill="url(#igContactShadow)" aria-hidden="true" />
                <ellipse className="ig-anim-char-shadow" cx="515" cy="1742" rx="145" ry="34" fill="url(#igContactShadow)" aria-hidden="true" />

                {/* 6. الروبوت الطائر المساعد + رمش العين */}
                <g
                  id="layer-bot"
                  ref={botRef}
                  className="ig-layer ig-layer--depth-hero ig-anim-bot"
                  data-depth="0.09"
                  clipPath="url(#clip-ig-bot)"
                >
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <ellipse className="ig-bot-blink" cx="640" cy="1051" rx="12" ry="16" fill="#0B2742" />
                  <ellipse className="ig-bot-blink" cx="671" cy="1049" rx="12" ry="16" fill="#0B2742" />
                </g>

                {/* 7. الشخصية (أدهم) + التنفس + رمش العين */}
                <g
                  id="layer-character"
                  ref={charRef}
                  className="ig-layer ig-layer--depth-hero ig-anim-char"
                  data-depth="0.06"
                  clipPath="url(#clip-ig-character)"
                >
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  {/* جفن العين اليسرى */}
                  <ellipse className="ig-eye-blink" cx="516" cy="1104" rx="22" ry="16" fill="url(#igEyelidL)" />
                  <path className="ig-eye-lash" d="M 497 1106 Q 516 1114 535 1104" stroke="#2D1B14" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                  {/* جفن العين اليمنى */}
                  <ellipse className="ig-eye-blink" cx="572" cy="1099" rx="20" ry="15" fill="url(#igEyelidR)" />
                  <path className="ig-eye-lash" d="M 555 1101 Q 572 1109 589 1099" stroke="#2D1B14" strokeWidth="3" strokeLinecap="round" fill="none" />
                </g>

                {/* 8. الشريط العلوي (HUD) */}
                <g id="layer-hud" clipPath="url(#clip-ig-hud)">
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <rect
                    className="ig-btn-zone"
                    data-action="BACK TO LAB 11"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "العودة للمعمل" : "Back to Lab 11"}
                    x="15"
                    y="15"
                    width="230"
                    height="105"
                    rx="18"
                    fill="transparent"
                    onClick={dispatchAction("BACK TO LAB 11", props.onBack)}
                    onKeyDown={activateOnKey(dispatchAction("BACK TO LAB 11", props.onBack))}
                  />
                </g>

                {/* 9. مناطق الضغط الجانبية للأقسام */}
                <g id="layer-side-btns">
                  <rect
                    className="ig-btn-zone"
                    data-action="ARTWORK"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "الرسومات — مصنع الألوان" : "ARTWORK"}
                    x="0"
                    y="790"
                    width="60"
                    height="195"
                    fill="transparent"
                    onClick={dispatchAction("ARTWORK", props.onStudio)}
                    onKeyDown={activateOnKey(dispatchAction("ARTWORK", props.onStudio))}
                  />
                  <rect
                    className="ig-btn-zone"
                    data-action="PUZZLES"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "الألغاز والمهمات" : "PUZZLES"}
                    x="0"
                    y="995"
                    width="60"
                    height="185"
                    fill="transparent"
                    onClick={dispatchAction("PUZZLES", () => openGalleryTab("puzzles"))}
                    onKeyDown={activateOnKey(dispatchAction("PUZZLES", () => openGalleryTab("puzzles")))}
                  />
                  <rect
                    className="ig-btn-zone"
                    data-action="ROBOTS"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "الروبوتات والجراج" : "ROBOTS"}
                    x="1020"
                    y="790"
                    width="60"
                    height="175"
                    fill="transparent"
                    onClick={dispatchAction("ROBOTS", props.onGarage)}
                    onKeyDown={activateOnKey(dispatchAction("ROBOTS", props.onGarage))}
                  />
                  <rect
                    className="ig-btn-zone"
                    data-action="ACHIEVEMENTS"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "الإنجازات" : "ACHIEVEMENTS"}
                    x="1020"
                    y="975"
                    width="60"
                    height="235"
                    fill="transparent"
                    onClick={dispatchAction("ACHIEVEMENTS", () => openGalleryTab("all"))}
                    onKeyDown={activateOnKey(dispatchAction("ACHIEVEMENTS", () => openGalleryTab("all")))}
                  />
                </g>

                {/* 10. الشريط السفلي */}
                <g id="layer-bottom" clipPath="url(#clip-ig-bottom)">
                  <image href={GALLERY_HUD_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <rect
                    className="ig-btn-zone"
                    data-action="CELEBRATE YOUR CREATIONS"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "استعرض كل اختراعاتك وإنجازاتك" : "Celebrate Your Creations"}
                    x="230"
                    y="1790"
                    width="620"
                    height="110"
                    rx="22"
                    fill="transparent"
                    onClick={dispatchAction("CELEBRATE YOUR CREATIONS", () => openGalleryTab("all"))}
                    onKeyDown={activateOnKey(dispatchAction("CELEBRATE YOUR CREATIONS", () => openGalleryTab("all")))}
                  />
                </g>
              </svg>
            )}

            <div className={`ig-toast${toast ? " ig-toast--show" : ""}`} role="status" aria-live="polite">
              {toast}
            </div>
          </div>

          <div className="gallery-summary" role="status" aria-live="polite" aria-label={isAr ? "ملخص الإنجازات" : "Achievements summary"} style={{ width: "min(100%, 760px)", marginBottom: 0 }}>
            <div className="gallery-stat gallery-stat--gold">
              <small>{isAr ? "المراحل النشطة" : "Unlocked Wings"}</small>
              <strong>{unlockedCount}/{cards.length}</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "الخزنة البصرية" : "Visual Vault"}</small>
              <strong>{stats.vaultLevels}/4</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "نواة المنطق" : "Logic Core"}</small>
              <strong>{stats.logicCleared}/{stats.logicTotal}</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "شرارات العيد" : "Birthday Sparks"}</small>
              <strong>{stats.birthdaySparks}/11</strong>
            </div>
          </div>

          <div className="gallery-quick-actions">
            <button type="button" className="gallery-btn" onClick={() => openGalleryTab("all")}>
              {isAr ? "كل الإنجازات" : "All Wings"}
            </button>
            <button type="button" className="gallery-btn" onClick={() => openGalleryTab("archive")}>
              {isAr ? "لوحات التصميم المعتمدة" : "Design Sheets"}
            </button>
            <button type="button" className="gallery-btn gallery-btn--cta" style={{ width: "auto" }} onClick={dispatchAction("BIRTHDAY 11", props.onBirthday)}>
              {isAr ? "احتفال عيد الميلاد 11 ↗" : "Birthday 11 ↗"}
            </button>
          </div>
        </div>
      )}

      {view === "cards" && (
        <>
          <div className="gallery-summary" role="status" aria-live="polite" aria-label={isAr ? "ملخص الإنجازات" : "Achievements summary"}>
            <div className="gallery-stat gallery-stat--gold">
              <small>{isAr ? "المراحل النشطة" : "Unlocked Wings"}</small>
              <strong>{unlockedCount}/{cards.length}</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "الأختام" : "Stamps"}</small>
              <strong>{stats.unlockedStamps}/{stats.stamps.length}</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "ماركات السيارات" : "Car Brands"}</small>
              <strong>{stats.knownBrands}/{stats.totalBrands}</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "سباق التيربو" : "Turbo Best"}</small>
              <strong>{stats.highwayBest}</strong>
            </div>
            <div className="gallery-stat">
              <small>{isAr ? "اللعبة اللوحية" : "Board Best"}</small>
              <strong>{stats.marioBoardBest}</strong>
            </div>
          </div>

          <div className="gallery-tabs" role="group" aria-label={isAr ? "تصفية المعرض" : "Gallery filters"}>
            <button type="button" className="gallery-tab" aria-pressed={tab === "all"} onClick={() => setTab("all")}>
              {isAr ? "الكل" : "All"}
            </button>
            <button type="button" className="gallery-tab" aria-pressed={tab === "puzzles"} onClick={() => setTab("puzzles")}>
              {isAr ? "الألغاز والمهمات" : "Puzzles & Missions"}
            </button>
            <button type="button" className="gallery-tab" aria-pressed={tab === "creative"} onClick={() => setTab("creative")}>
              {isAr ? "الإبداع والجراج" : "Creative & Garage"}
            </button>
            <button type="button" className="gallery-tab" aria-pressed={tab === "archive"} onClick={() => setTab("archive")}>
              {isAr ? "لوحات التصميم المعتمدة" : "Design Sheets"}
            </button>
          </div>

          {tab === "archive" ? (
            <div className="gallery-sheets">
              {sheets.map((sheet) => (
                <article key={sheet.src} className="gallery-sheet-card">
                  <button
                    type="button"
                    className="gallery-sheet-zoom"
                    onClick={() => setLightbox({ src: sheet.src, title: sheet.title, alt: sheet.alt })}
                    aria-label={isAr ? `تكبير: ${sheet.title}` : `Zoom: ${sheet.title}`}
                  >
                    <img src={sheet.src} alt={sheet.alt} referrerPolicy="no-referrer" />
                  </button>
                  <h2>{sheet.title}</h2>
                  <p>{sheet.desc}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="gallery-grid">
              {visibleCards.map((card) => (
                <article key={card.id} className={`gallery-card${card.unlocked ? " gallery-card--unlocked" : ""}`}>
                  <div className={`gallery-card__media${card.isCar ? " gallery-card__media--car" : ""}`}>
                    <img src={card.image} alt={card.title} loading="lazy" referrerPolicy="no-referrer" />
                    <div className="gallery-card__scrim" aria-hidden="true" />
                    <span className="gallery-card__status">{card.statusLabel}</span>
                  </div>
                  <div className="gallery-card__body">
                    <span className="gallery-card__kicker">{card.kicker}</span>
                    <h2>{card.title}</h2>
                    <p className="gallery-card__metric">{card.metric}</p>
                    <p className="gallery-card__desc">{card.desc}</p>
                    <button type="button" className="gallery-btn gallery-btn--cta" onClick={card.action}>
                      {card.cta}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {lightbox && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLightbox(null);
          }}
        >
          <div className="gallery-lightbox__panel">
            <div className="gallery-lightbox__head">
              <h2>{lightbox.title}</h2>
              <button type="button" className="gallery-btn" onClick={() => setLightbox(null)}>
                {isAr ? "إغلاق ×" : "Close ×"}
              </button>
            </div>
            <img src={lightbox.src} alt={lightbox.alt} referrerPolicy="no-referrer" />
          </div>
        </div>
      )}
    </section>
  );
}
