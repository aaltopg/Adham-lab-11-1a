import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import AdhamHeroCanvas from "./AdhamHeroCanvas";
import CompanionRobot from "./CompanionRobot";
import {
  getEnergizedTiles,
  getHintTileIndex,
  getLogicChamber,
  isChamberSolved,
  loadClearedChambers,
  LOGIC_CHAMBERS,
  rotateLogicTile,
  saveClearedChambers,
  type LogicTile,
} from "../game/logicCoreRules";
import type { Direction } from "../game/circuitRules";
import "./logic-core.css";

export const LOGIC_CORE_ARTWORK = "/assets/aistudio/1797706967941_de417844.jpg";

type Language = "ar" | "en";
type LogicView = "hud" | "puzzle";

type Props = {
  onBack: () => void;
  onSoundEvent?: (kind: "tap" | "collect" | "complete") => void;
  previewOnly?: boolean;
};

type ParallaxEntry = {
  ref: { current: SVGGElement | null };
  depth: number;
};

function readLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  try {
    return window.localStorage.getItem("adham-lab-language") === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

function formatSideLabel(side: Direction, isAr: boolean): string {
  if (!isAr) return side;
  switch (side) {
    case "W":
      return "يسار";
    case "E":
      return "يمين";
    case "N":
      return "أعلى";
    case "S":
      return "أسفل";
  }
}

function ConduitGlyph({ kind, energized, solved }: { kind: LogicTile["kind"]; energized: boolean; solved: boolean }) {
  const stroke = solved ? "#64DCA9" : energized ? "#B0F9FF" : "#5B7AA6";
  const nodeColor = solved ? "#FFC66B" : energized ? "#FFC66B" : "#7D95BC";
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="logic-tile__svg">
      <g stroke={stroke} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        {kind === "elbow" && <path d="M32 6 V32 H58" />}
        {kind === "straight" && <path d="M32 6 V58" />}
        {kind === "tee" && <path d="M32 6 V58 M32 32 H58" />}
        {kind === "cross" && <path d="M32 6 V58 M6 32 H58" />}
      </g>
      <circle cx="32" cy="32" r="6" fill={nodeColor} stroke="#070B14" strokeWidth="2.5" />
    </svg>
  );
}

export default function LogicCoreStage({ onBack, onSoundEvent, previewOnly = false }: Props) {
  const [language, setLanguage] = useState<Language>(readLanguage);
  const [view, setView] = useState<LogicView>("hud");
  const [chamberId, setChamberId] = useState<number>(2);
  const [tiles, setTiles] = useState<LogicTile[]>(() => getLogicChamber(2).tiles.map((t) => ({ ...t })));
  const [visualRotations, setVisualRotations] = useState<number[]>(() => getLogicChamber(2).tiles.map((t) => t.rotation));
  const [moves, setMoves] = useState<number>(0);
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const [cleared, setCleared] = useState<number[]>(() => (previewOnly ? [] : loadClearedChambers()));
  const [imageFailed, setImageFailed] = useState(false);
  const [boostActive, setBoostActive] = useState(false);
  const [toast, setToast] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<SVGGElement>(null);
  const orbitRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGGElement>(null);
  const coreRef = useRef<SVGGElement>(null);
  const botRef = useRef<SVGGElement>(null);
  const charRef = useRef<SVGGElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const toastTimerRef = useRef<number | null>(null);
  const boostTimerRef = useRef<number | null>(null);

  const chamber = getLogicChamber(chamberId);
  const energized = useMemo(() => getEnergizedTiles(chamber, tiles), [chamber, tiles]);
  const solved = useMemo(() => isChamberSolved(chamber, tiles), [chamber, tiles]);
  const direction = language === "ar" ? "rtl" : "ltr";
  const isAr = language === "ar";

  useEffect(() => {
    if (view !== "hud") return;
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const layers: ParallaxEntry[] = [
      { ref: bgRef, depth: 0.02 },
      { ref: ringRef, depth: 0.03 },
      { ref: charRef, depth: 0.04 },
      { ref: orbitRef, depth: 0.05 },
      { ref: coreRef, depth: 0.07 },
      { ref: botRef, depth: 0.09 },
    ];

    let rafId = 0;
    const animate = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.09;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.09;
      for (const layer of layers) {
        const el = layer.ref.current;
        if (!el) continue;
        const scale = layer.depth * 160;
        el.style.translate = `${(currentRef.current.x * scale).toFixed(2)}px ${(currentRef.current.y * scale).toFixed(2)}px`;
      }
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(rafId);
  }, [view]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (boostTimerRef.current !== null) window.clearTimeout(boostTimerRef.current);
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

  const selectChamber = (id: number) => {
    const next = getLogicChamber(id);
    setChamberId(next.id);
    setTiles(next.tiles.map((tile) => ({ ...tile })));
    setVisualRotations(next.tiles.map((tile) => tile.rotation));
    setMoves(0);
    setHintIndex(null);
    onSoundEvent?.("tap");
  };

  const resetCurrentChamber = () => {
    selectChamber(chamberId);
    if (view === "hud") {
      showToast(isAr ? "تمت إعادة تهيئة الغرفة" : "Chamber reset");
    }
  };

  const toggleLanguage = () => {
    const next: Language = language === "ar" ? "en" : "ar";
    setLanguage(next);
    try {
      localStorage.setItem("adham-lab-language", next);
    } catch {
      /* Toggle works in memory when storage is unavailable. */
    }
  };

  const rotateAt = (index: number) => {
    if (solved) return;
    const nextTiles = tiles.map((tile, i) => (i === index ? rotateLogicTile(tile) : tile));
    const nextSolved = isChamberSolved(chamber, nextTiles);
    setTiles(nextTiles);
    setVisualRotations((prev) => prev.map((deg, i) => (i === index ? deg + 90 : deg)));
    setMoves((prev) => prev + 1);
    setHintIndex(null);

    if (nextSolved) {
      onSoundEvent?.("complete");
      if (!previewOnly && !cleared.includes(chamber.id)) {
        const updated = [...cleared, chamber.id].sort((a, b) => a - b);
        setCleared(updated);
        saveClearedChambers(updated);
      }
    } else {
      const nextEnergized = getEnergizedTiles(chamber, nextTiles);
      onSoundEvent?.(nextEnergized.size > energized.size ? "collect" : "tap");
    }
  };

  const showHint = () => {
    const index = getHintTileIndex(tiles, chamber);
    setHintIndex(index);
    onSoundEvent?.("tap");
    if (view === "hud") {
      showToast(
        index !== null
          ? (isAr ? `تلميح: دوّر القطعة ${index + 1}` : `Hint: Rotate node ${index + 1}`)
          : (isAr ? "الغرفة متصلة بالفعل!" : "Core already energized!"),
      );
    }
  };

  const triggerEnergyBoost = () => {
    setBoostActive(true);
    onSoundEvent?.("collect");
    showToast(isAr ? "تعزيز الطاقة: +100% تدفق" : "ENERGY BOOST ACTIVE");
    if (boostTimerRef.current !== null) window.clearTimeout(boostTimerRef.current);
    boostTimerRef.current = window.setTimeout(() => {
      setBoostActive(false);
      boostTimerRef.current = null;
    }, 1600);
  };

  const activateOnKey = (fn: () => void) => (event: KeyboardEvent<SVGGraphicsElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fn();
    }
  };

  const robotMessage = solved
    ? (isAr ? "المسار شغال!" : "CORE ONLINE!")
    : hintIndex !== null
      ? (isAr ? `جرّب القطعة ${hintIndex + 1}` : `TRY NODE ${hintIndex + 1}`)
      : (isAr ? "وصّل الطاقة للنواة" : "CONNECT THE PATH");

  return (
    <section className="logic-stage" dir={direction} aria-labelledby="logic-core-title">
      <header className="logic-topbar">
        <button type="button" className="logic-btn" onClick={onBack}>
          {isAr ? "← العودة للمعمل" : "← Lab Hub"}
        </button>
        <div className="logic-heading">
          <small>{isAr ? chamber.ar : chamber.en}</small>
          <h1 id="logic-core-title">{isAr ? "نواة المنطق" : "LOGIC CORE"}</h1>
        </div>
        <div className="logic-view-toggle">
          <button
            type="button"
            className="logic-btn"
            onClick={() => setView(view === "hud" ? "puzzle" : "hud")}
          >
            {view === "hud"
              ? (isAr ? "لوحة اللغز الكاملة" : "Full Puzzle")
              : (isAr ? "واجهة 9:16" : "9:16 Stage")}
          </button>
          <button
            type="button"
            className="logic-btn"
            onClick={toggleLanguage}
            aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
          >
            {isAr ? "EN" : "ع"}
          </button>
        </div>
      </header>

      {view === "hud" ? (
        <div className="logic-depth-wrap">
          <div
            ref={stageRef}
            id="logic-stage"
            className={`logic-depth-stage${boostActive ? " logic-depth-stage--boosted" : ""}`}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {imageFailed ? (
              <div className="logic-depth-stage__fallback" role="img" aria-label="LOGIC CORE 9:16 Scene">
                <strong>LOGIC CORE</strong>
                <small>{isAr ? "اضغط لفتح لغز مسارات الطاقة" : "Tap to open the energy pathway puzzle"}</small>
              </div>
            ) : (
              <svg
                className="logic-ui-layers"
                viewBox="0 0 1080 1920"
                role="group"
                aria-label={isAr ? "واجهة نواة المنطق المتحركة بنسبة 9 إلى 16" : "Animated 9:16 Logic Core HUD"}
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <clipPath id="clip-lc-hud">
                    <rect x="0" y="0" width="1080" height="335" />
                  </clipPath>
                  <clipPath id="clip-lc-orbit">
                    <ellipse cx="185" cy="495" rx="175" ry="155" transform="rotate(-18 185 495)" />
                  </clipPath>
                  <clipPath id="clip-lc-bot">
                    <rect x="815" y="340" width="265" height="320" rx="36" />
                  </clipPath>
                  <clipPath id="clip-lc-core">
                    <polygon points="340,415 885,480 950,1410 470,1510 310,960" />
                  </clipPath>
                  <clipPath id="clip-lc-gear-left">
                    <circle cx="435" cy="705" r="78" />
                  </clipPath>
                  <clipPath id="clip-lc-gear-right">
                    <circle cx="805" cy="1175" r="88" />
                  </clipPath>
                  <clipPath id="clip-lc-char">
                    <polygon points="220,760 570,990 610,1830 165,1850" />
                  </clipPath>
                  <clipPath id="clip-lc-ring">
                    <ellipse cx="565" cy="1535" rx="255" ry="140" />
                  </clipPath>
                </defs>

                {/* 1. الخلفية البعيدة (Parallax خفيف) */}
                <g id="layer-bg" ref={bgRef} className="lc-layer" data-depth="0.02">
                  <image
                    href={LOGIC_CORE_ARTWORK}
                    x="-18"
                    y="-24"
                    width="1116"
                    height="1968"
                    preserveAspectRatio="xMidYMid slice"
                    opacity="0.95"
                    onError={() => setImageFailed(true)}
                  />
                </g>

                {/* 2. الكوكب والمدار */}
                <g
                  id="layer-orbit"
                  ref={orbitRef}
                  className="lc-layer lc-anim-orbit"
                  data-depth="0.05"
                  clipPath="url(#clip-lc-orbit)"
                >
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 3. منصة الطاقة الأرضية */}
                <g
                  id="layer-ring"
                  ref={ringRef}
                  className="lc-layer lc-anim-ring"
                  data-depth="0.03"
                  clipPath="url(#clip-lc-ring)"
                >
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 4. نواة المنطق والمكعبات */}
                <g
                  id="layer-core"
                  ref={coreRef}
                  className="lc-layer lc-anim-core lc-core-hit"
                  data-depth="0.07"
                  clipPath="url(#clip-lc-core)"
                  role="button"
                  tabIndex={0}
                  aria-label={isAr ? "افتح لغز نواة المنطق الكامل" : "Open full Logic Core puzzle"}
                  onClick={() => {
                    onSoundEvent?.("tap");
                    setView("puzzle");
                  }}
                  onKeyDown={activateOnKey(() => {
                    onSoundEvent?.("tap");
                    setView("puzzle");
                  })}
                >
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <circle
                    cx="595"
                    cy="945"
                    r="235"
                    className={`lc-core-ring${hintIndex !== null ? " lc-core-ring--hint" : ""}${boostActive ? " lc-core-ring--boost" : ""}`}
                  />
                </g>

                {/* 5. التروس المتحركة */}
                <g id="layer-gear-left" className="lc-anim-gear-cw" clipPath="url(#clip-lc-gear-left)">
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>
                <g id="layer-gear-right" className="lc-anim-gear-ccw" clipPath="url(#clip-lc-gear-right)">
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 6. الروبوت المساعد */}
                <g
                  id="layer-bot"
                  ref={botRef}
                  className="lc-layer lc-anim-bot"
                  data-depth="0.09"
                  clipPath="url(#clip-lc-bot)"
                >
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 7. الشخصية */}
                <g
                  id="layer-character"
                  ref={charRef}
                  className="lc-layer lc-anim-char"
                  data-depth="0.04"
                  clipPath="url(#clip-lc-char)"
                >
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 8. شريط المرحلة العلوي (HUD) */}
                <g id="layer-hud" clipPath="url(#clip-lc-hud)">
                  <image href={LOGIC_CORE_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <rect
                    className="lc-hud-btn"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "العودة للمعمل" : "Back to lab"}
                    data-action="BACK TO LAB"
                    x="15"
                    y="20"
                    width="265"
                    height="110"
                    rx="20"
                    fill="transparent"
                    onClick={onBack}
                    onKeyDown={activateOnKey(onBack)}
                  />
                  <rect
                    className="lc-hud-btn"
                    role="button"
                    tabIndex={0}
                    aria-label={isAr ? "تعزيز الطاقة" : "Energy boost"}
                    data-action="ENERGY BOOST"
                    x="770"
                    y="20"
                    width="295"
                    height="110"
                    rx="20"
                    fill="transparent"
                    onClick={triggerEnergyBoost}
                    onKeyDown={activateOnKey(triggerEnergyBoost)}
                  />
                </g>
              </svg>
            )}

            <div className={`lc-toast${toast ? " lc-toast--show" : ""}`} role="status" aria-live="polite">
              {toast}
            </div>
          </div>

          <div className="logic-quick-actions">
            <button type="button" className="logic-btn" onClick={showHint} disabled={solved}>
              {isAr ? "تلميح" : "Hint"}
            </button>
            <button type="button" className="logic-btn" onClick={resetCurrentChamber}>
              {isAr ? "إعادة الغرفة" : "Reset"}
            </button>
            <button type="button" className="logic-btn logic-btn--primary" onClick={() => setView("puzzle")}>
              {isAr ? "افتح لغز مسارات الطاقة ↗" : "Open Full Puzzle ↗"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="logic-hud">
            <div className="logic-chambers" role="group" aria-label={isAr ? "غرف المنطق" : "Puzzle chambers"}>
              {LOGIC_CHAMBERS.map((entry) => {
                const done = cleared.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className="logic-chamber-btn"
                    aria-pressed={chamberId === entry.id}
                    onClick={() => selectChamber(entry.id)}
                  >
                    {isAr ? `غرفة ${entry.id}` : `C${entry.id}`}{done ? " ★" : ""}
                  </button>
                );
              })}
            </div>

            <div className="logic-stats" role="status" aria-live="polite">
              <span>{isAr ? "الطاقة:" : "Powered:"} <strong>{energized.size}/{tiles.length}</strong></span>
              <span>{isAr ? "الحركات:" : "Moves:"} <strong>{moves}</strong></span>
              <span>{isAr ? "المكتملة:" : "Cleared:"} <strong>{cleared.length}/{LOGIC_CHAMBERS.length}</strong></span>
            </div>
          </div>

          <div className="logic-layout">
            <aside className="logic-companion" aria-label={isAr ? "أدهم المخترع والروبوت" : "Adham inventor and robot"}>
              <div className="logic-companion__hero">
                <AdhamHeroCanvas mode={solved ? "champion" : "inventor"} expression={solved ? "excited" : "determined"} assetAvailable />
              </div>
              <CompanionRobot message={robotMessage} />
              <p role="status" aria-live="polite">
                {solved
                  ? (isAr ? "أحسنت! الطاقة وصلت لمخرج النواة." : "Energy reached the core output!")
                  : (isAr ? "اضغط على أي قطعة لتدويرها 90° وتوصيل المسار المضيء." : "Tap any conduit node to rotate 90° and align the energy pathway.")}
              </p>
            </aside>

            <div className="logic-board-shell">
              <div className="logic-io-bar">
                <span>{isAr ? `⚡ المدخل: قطعة ${chamber.entryIndex + 1} (${formatSideLabel(chamber.entrySide, true)})` : `⚡ INPUT: Node ${chamber.entryIndex + 1} (${chamber.entrySide})`}</span>
                <span>{isAr ? `◆ المخرج: قطعة ${chamber.exitIndex + 1} (${formatSideLabel(chamber.exitSide, true)})` : `◆ OUTPUT: Node ${chamber.exitIndex + 1} (${chamber.exitSide})`}</span>
              </div>

              <div
                className="logic-grid"
                role="grid"
                aria-label={isAr ? "شبكة مسارات الطاقة" : "Energy pathway grid"}
                style={{ gridTemplateColumns: `repeat(${chamber.size}, minmax(0, 1fr))` }}
                dir="ltr"
              >
                {tiles.map((tile, index) => {
                  const isLit = energized.has(index);
                  const isHint = hintIndex === index;
                  const isEntry = index === chamber.entryIndex;
                  const isExit = index === chamber.exitIndex;
                  const visualDeg = visualRotations[index] ?? tile.rotation;
                  return (
                    <button
                      key={`${chamberId}-${index}`}
                      type="button"
                      className={`logic-tile${isLit ? " logic-tile--energized" : ""}${solved && isLit ? " logic-tile--solved" : ""}${isHint ? " logic-tile--hint" : ""}`}
                      onClick={() => rotateAt(index)}
                      aria-label={
                        isAr
                          ? `قطعة ${index + 1}، دوران ${tile.rotation} درجة${isLit ? "، متصلة بالطاقة" : ""}`
                          : `Node ${index + 1}, ${tile.rotation} degrees${isLit ? ", energized" : ""}`
                      }
                    >
                      <span className="logic-tile__index" aria-hidden="true">{index + 1}</span>
                      {(isEntry || isExit) && (
                        <span className="logic-tile__badge" aria-hidden="true">
                          {isEntry ? "IN" : "OUT"}
                        </span>
                      )}
                      {isEntry && (
                        <span
                          className={`logic-port-marker logic-port-marker--in logic-port-marker--side-${chamber.entrySide}${isLit ? " logic-port-marker--active" : ""}`}
                          aria-hidden="true"
                        />
                      )}
                      {isExit && (
                        <span
                          className={`logic-port-marker logic-port-marker--out logic-port-marker--side-${chamber.exitSide}${solved ? " logic-port-marker--solved" : ""}`}
                          aria-hidden="true"
                        />
                      )}
                      <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", transform: `rotate(${visualDeg}deg)`, transition: "transform 180ms cubic-bezier(0.16, 1, 0.3, 1)" }}>
                        <ConduitGlyph kind={tile.kind} energized={isLit} solved={solved && isLit} />
                      </div>
                      <span className="logic-tile__meta" aria-hidden="true">{tile.rotation}°</span>
                    </button>
                  );
                })}
              </div>

              {!solved && hintIndex !== null && (
                <p className="logic-hint-note" role="status" aria-live="polite">
                  {isAr
                    ? `تلميح: اضغط على القطعة رقم ${hintIndex + 1} لتدويرها وتوصيل مسار الطاقة.`
                    : `Hint: Tap node ${hintIndex + 1} to rotate it onto the energy path.`}
                </p>
              )}

              <div className="logic-controls">
                <button type="button" className="logic-btn" onClick={showHint} disabled={solved}>
                  {isAr ? "تلميح" : "Hint"}
                </button>
                <button type="button" className="logic-btn" onClick={resetCurrentChamber}>
                  {isAr ? "إعادة الغرفة" : "Reset"}
                </button>
                {chamberId < LOGIC_CHAMBERS.length && (
                  <button type="button" className="logic-btn logic-btn--primary" onClick={() => selectChamber(chamberId + 1)}>
                    {isAr ? "الغرفة التالية" : "Next Chamber"}
                  </button>
                )}
              </div>

              {solved && (
                <div className="logic-victory" role="status">
                  <h2>{isAr ? "نواة المنطق تعمل بكامل طاقتها!" : "Logic Core Synchronized!"}</h2>
                  <p>
                    {isAr
                      ? `أكملت ${chamber.ar} في ${moves} حركة.`
                      : `Completed ${chamber.en} in ${moves} moves.`}
                  </p>
                  <button
                    type="button"
                    className="logic-btn logic-btn--primary"
                    onClick={() => selectChamber(chamberId < LOGIC_CHAMBERS.length ? chamberId + 1 : 1)}
                  >
                    {isAr ? (chamberId < LOGIC_CHAMBERS.length ? "انتقل للغرفة التالية" : "أعد التحدي من البداية") : (chamberId < LOGIC_CHAMBERS.length ? "Open Next Chamber" : "Restart From Chamber 1")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
