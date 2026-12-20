import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import AdhamHeroCanvas from "./AdhamHeroCanvas";
import CompanionRobot from "./CompanionRobot";
import {
  buildVaultSequenceRibbon,
  calculateMatchScore,
  calculateVaultStars,
  countMatches,
  createVaultDeck,
  findUnmatchedPair,
  getVaultLevel,
  loadVaultProgress,
  saveVaultProgress,
  VAULT_LEVELS,
  VAULT_SYMBOLS,
  type VaultCard,
  type VaultSymbolId,
} from "../game/visualVaultRules";
import "./visual-vault.css";

type Language = "ar" | "en";
type VaultView = "hud" | "board";

const VISUAL_VAULT_IMAGE = "/assets/aistudio/1797705483332_98bb24d4.jpg";
const HUD_GRID_COLS = 5;
const HUD_GRID_ROWS = 5;
const HUD_START_X = 335;
const HUD_START_Y = 665;
const HUD_CELL_W = 114;
const HUD_CELL_H = 114;
const HUD_GAP = 12;

// 5x5 target patterns that rotate as Adham clears rounds on the 9:16 holographic HUD.
const HUD_PATTERNS: readonly (readonly number[])[] = [
  [0, 6, 12, 18, 24],
  [2, 6, 8, 12, 16, 18, 22],
  [1, 3, 10, 12, 14, 21, 23],
  [0, 4, 6, 8, 12, 16, 18, 20, 24],
];

type Props = {
  onBack: () => void;
  onSoundEvent?: (kind: "tap" | "collect" | "complete") => void;
  previewOnly?: boolean;
};

function readLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  try {
    return window.localStorage.getItem("adham-lab-language") === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

function VaultSymbolIcon({ id }: { id: VaultSymbolId }) {
  const meta = VAULT_SYMBOLS.find((item) => item.id === id) ?? VAULT_SYMBOLS[0];
  return (
    <svg viewBox="0 0 48 48" width="38" height="38" fill="none" stroke={meta.accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {id === "triangle" && <><polygon points="24,6 42,38 6,38" fill="rgb(186 41 226 / 20%)" /><polygon points="24,15 33,33 15,33" /></>}
      {id === "diamond" && <><polygon points="24,5 41,24 24,43 7,24" fill="rgb(176 249 255 / 20%)" /><circle cx="24" cy="24" r="5" fill={meta.accent} /></>}
      {id === "hexagon" && <><polygon points="24,5 40,14 40,34 24,43 8,34 8,14" fill="rgb(100 220 169 / 18%)" /><circle cx="24" cy="24" r="6" /></>}
      {id === "orbit" && <><circle cx="24" cy="24" r="9" fill="rgb(126 166 255 / 24%)" /><ellipse cx="24" cy="24" rx="19" ry="7" transform="rotate(-24 24 24)" /></>}
      {id === "star" && <polygon points="24,5 29.6,17.2 43,18.6 33,27.8 35.8,41 24,34.4 12.2,41 15,27.8 5,18.6 18.4,17.2" fill="rgb(255 198 107 / 22%)" />}
      {id === "shield" && <><path d="M24 5 39 11v12c0 10-6.8 16.5-15 20C15.8 39.5 9 33 9 23V11L24 5z" fill="rgb(242 119 196 / 20%)" /><path d="M18 25l4 4 8-10" /></>}
      {id === "bolt" && <polygon points="27,4 11,26 23,26 20,44 37,21 25,21" fill="rgb(255 216 107 / 22%)" />}
      {id === "robot" && <><rect x="9" y="13" width="30" height="24" rx="8" fill="rgb(139 242 255 / 18%)" /><path d="M24 6v7" /><circle cx="18" cy="24" r="3" fill={meta.accent} /><circle cx="30" cy="24" r="3" fill={meta.accent} /><path d="M18 32h12" /></>}
    </svg>
  );
}

export default function VisualVaultStage({ onBack, onSoundEvent, previewOnly = false }: Props) {
  const [language, setLanguage] = useState<Language>(readLanguage);
  const [view, setView] = useState<VaultView>("hud");
  const [imageFailed, setImageFailed] = useState(false);

  // Classic 4-level memory matching state
  const [level, setLevel] = useState<number>(4);
  const [seed, setSeed] = useState<number>(11);
  const [deck, setDeck] = useState<VaultCard[]>(() => createVaultDeck(4, 11));
  const [selected, setSelected] = useState<number[]>([]);
  const [studying, setStudying] = useState<boolean>(true);
  const [peeking, setPeeking] = useState<boolean>(false);
  const [revealsLeft, setRevealsLeft] = useState<number>(getVaultLevel(4).reveals);
  const [scansLeft, setScansLeft] = useState<number>(getVaultLevel(4).scans);
  const [combo, setCombo] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [mistakes, setMistakes] = useState<number>(0);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [savedProgress, setSavedProgress] = useState(() => (previewOnly ? { bestScore: 0, clearedLevels: [] } : loadVaultProgress()));

  // 9:16 5x5 holographic HUD state
  const [hudRound, setHudRound] = useState<number>(0);
  const [hudSelected, setHudSelected] = useState<Set<number>>(() => new Set());
  const [hudScanned, setHudScanned] = useState<Set<number>>(() => new Set());
  const [hudRevealing, setHudRevealing] = useState<boolean>(false);
  const [hudMatches, setHudMatches] = useState<number>(4);
  const [hudScore, setHudScore] = useState<number>(2450);
  const [hudCombo, setHudCombo] = useState<number>(3);
  const [hudNotice, setHudNotice] = useState<string>("");
  const [hudToast, setHudToast] = useState<string>("");

  const depthStageRef = useRef<HTMLDivElement>(null);
  const bgLayerRef = useRef<SVGGElement>(null);
  const ringLayerRef = useRef<SVGGElement>(null);
  const gridLayerRef = useRef<SVGGElement>(null);
  const comboLayerRef = useRef<SVGGElement>(null);
  const botLeftLayerRef = useRef<SVGGElement>(null);
  const botRightLayerRef = useRef<SVGGElement>(null);
  const charLayerRef = useRef<SVGGElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const lockRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const hudPattern = HUD_PATTERNS[hudRound % HUD_PATTERNS.length];
  const levelConfig = getVaultLevel(level);
  const ribbon = useMemo(() => buildVaultSequenceRibbon(level), [level]);
  const matches = countMatches(deck);
  const allMatched = matches === levelConfig.pairs;
  const stars = calculateVaultStars(mistakes, levelConfig.pairs);
  const direction = language === "ar" ? "rtl" : "ltr";

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (view !== "board") return;
    clearPendingTimer();
    if (!studying) return;
    timerRef.current = window.setTimeout(() => {
      setStudying(false);
      setStatusMessage(
        language === "ar"
          ? "ابدأ باختيار أي بطاقتين متطابقتين من الخزنة."
          : "Select any two matching symbols from the vault.",
      );
    }, levelConfig.studyMs);
    return clearPendingTimer;
  }, [view, studying, levelConfig.studyMs, level, seed, language]);

  // Smooth per-layer parallax motion for the 9:16 clipPath-sliced SVG stage
  useEffect(() => {
    if (view !== "hud") return;
    const stage = depthStageRef.current;
    if (!stage || typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const layers = [
      { ref: bgLayerRef, depth: 0.02 },
      { ref: ringLayerRef, depth: 0.03 },
      { ref: charLayerRef, depth: 0.04 },
      { ref: gridLayerRef, depth: 0.06 },
      { ref: comboLayerRef, depth: 0.08 },
      { ref: botLeftLayerRef, depth: 0.09 },
      { ref: botRightLayerRef, depth: 0.09 },
    ];

    let rafId = 0;
    const tickDepth = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.09;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.09;
      for (const layer of layers) {
        const el = layer.ref.current;
        if (!el) continue;
        const scale = layer.depth * 150;
        el.style.translate = `${(currentRef.current.x * scale).toFixed(2)}px ${(currentRef.current.y * scale).toFixed(2)}px`;
      }
      rafId = window.requestAnimationFrame(tickDepth);
    };
    rafId = window.requestAnimationFrame(tickDepth);
    return () => window.cancelAnimationFrame(rafId);
  }, [view]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showHudToast = (msg: string) => {
    setHudToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setHudToast("");
      toastTimerRef.current = null;
    }, 1500);
  };

  const handleDepthPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const stage = depthStageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    targetRef.current.x = Math.max(-1, Math.min(1, nx));
    targetRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handleDepthPointerLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
  };

  const toggleHudCell = (index: number) => {
    onSoundEvent?.("tap");
    setHudSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleHudReveal = () => {
    onSoundEvent?.("tap");
    setHudRevealing(true);
    setHudScanned(new Set(hudPattern));
    showHudToast(language === "ar" ? "تم تفعيل: REVEAL" : "REVEAL ACTIVATED");
    setHudNotice(
      language === "ar"
        ? `تم كشف النمط (${hudPattern.length} خلايا) — اضغطها ثم اضغط تأكيد!`
        : `Pattern revealed (${hudPattern.length} cells) — select them and tap Submit!`,
    );
    clearPendingTimer();
    timerRef.current = window.setTimeout(() => {
      setHudRevealing(false);
      setHudScanned(new Set());
    }, 2200);
  };

  const handleHudScan = () => {
    onSoundEvent?.("collect");
    showHudToast(language === "ar" ? "تم تفعيل: SCAN" : "SCAN ACTIVATED");
    const unpicked = hudPattern.filter((cell) => !hudSelected.has(cell));
    const hints = unpicked.slice(0, 2);
    if (hints.length === 0) {
      setHudNotice(language === "ar" ? "كل خلايا النمط محددة بالفعل — اضغط تأكيد!" : "All pattern cells are selected — tap Submit!");
      return;
    }
    setHudScanned(new Set(hints));
    setHudNotice(
      language === "ar"
        ? `الماسح أضاء لك ${hints.length} خلايا من النمط باللون الذهبي.`
        : `Scanner highlighted ${hints.length} pattern cells in gold.`,
    );
  };

  const handleHudSubmit = () => {
    const exactMatch =
      hudSelected.size === hudPattern.length &&
      hudPattern.every((cell) => hudSelected.has(cell));

    if (exactMatch) {
      const nextCombo = Math.min(hudCombo + 1, 5);
      const pts = calculateMatchScore(nextCombo);
      const nextScore = hudScore + pts;
      const nextMatches = hudMatches < 8 ? hudMatches + 1 : 8;
      setHudCombo(nextCombo);
      setHudScore(nextScore);
      setHudMatches(nextMatches);
      setHudSelected(new Set());
      setHudScanned(new Set());
      setHudRound((prev) => prev + 1);
      onSoundEvent?.("complete");
      showHudToast(language === "ar" ? `تطابق كامل! +${pts} نقطة` : `SUBMIT: +${pts} PTS`);
      if (!previewOnly) {
        const updated = {
          bestScore: Math.max(savedProgress.bestScore, nextScore),
          clearedLevels: Array.from(new Set([...savedProgress.clearedLevels, 4])).sort((a, b) => a - b),
        };
        setSavedProgress(updated);
        saveVaultProgress(updated);
      }
      setHudNotice(
        language === "ar"
          ? `تطابق كامل! +${pts} نقطة · جاهز للنمط التالي!`
          : `Perfect recall! +${pts} PTS · Next pattern ready!`,
      );
    } else {
      setHudCombo(1);
      onSoundEvent?.("tap");
      showHudToast(language === "ar" ? "تم تفعيل: SUBMIT" : "SUBMIT CHECKED");
      setHudNotice(
        language === "ar"
          ? `حدد نفس خلايا النمط (${hudPattern.length} خلايا). جرّب زر اكشف أو مسح!`
          : `Select the ${hudPattern.length} pattern cells. Try Reveal or Scan!`,
      );
    }
  };

  const activateOnKey = (fn: () => void) => (event: KeyboardEvent<SVGGElement | SVGRectElement>) => {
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
      /* Language toggle remains available without storage. */
    }
  };

  const startLevel = (nextLevel: number, nextSeed = seed + 1) => {
    clearPendingTimer();
    lockRef.current = false;
    const cfg = getVaultLevel(nextLevel);
    setLevel(nextLevel);
    setSeed(nextSeed);
    setDeck(createVaultDeck(nextLevel, nextSeed));
    setSelected([]);
    setStudying(true);
    setPeeking(false);
    setRevealsLeft(cfg.reveals);
    setScansLeft(cfg.scans);
    setCombo(0);
    setScore(0);
    setMistakes(0);
    setSubmitted(false);
    setStatusMessage(
      language === "ar"
        ? "احفظ أماكن الرموز قبل ما تقفل الخزنة."
        : "Study the sequence before the vault seals.",
    );
  };

  const handleTileClick = (index: number) => {
    if (studying || peeking || lockRef.current || allMatched) return;
    const target = deck[index];
    if (!target || target.matched || selected.includes(index)) return;

    onSoundEvent?.("tap");
    const nextSelected = [...selected, index];
    setSelected(nextSelected);
    setDeck((prev) => prev.map((card) => (card.index === index ? { ...card, revealed: true } : card)));

    if (nextSelected.length < 2) return;

    const [firstIdx, secondIdx] = nextSelected;
    const firstCard = deck[firstIdx];
    const secondCard = deck[secondIdx];
    if (!firstCard || !secondCard) return;

    if (firstCard.symbol === secondCard.symbol) {
      const nextCombo = combo + 1;
      const points = calculateMatchScore(nextCombo);
      const nextScore = score + points;
      const nextDeck = deck.map((card) =>
        card.index === firstIdx || card.index === secondIdx
          ? { ...card, matched: true, revealed: true, scanned: false }
          : card,
      );
      setDeck(nextDeck);
      setSelected([]);
      setCombo(nextCombo);
      setScore(nextScore);
      const finished = countMatches(nextDeck) === levelConfig.pairs;
      onSoundEvent?.(finished ? "complete" : "collect");
      setStatusMessage(
        finished
          ? (language === "ar" ? "رائع! فتحت كل أزواج الخزنة البصرية. اضغط تأكيد لحفظ النتيجة." : "Vault unlocked! Tap Submit to lock your score.")
          : (language === "ar" ? `تطابق رائع! +${points} نقطة (سلسلة ×${nextCombo})` : `Match! +${points} PTS (COMBO ×${nextCombo})`),
      );
      if (finished && !previewOnly) {
        const updated = {
          bestScore: Math.max(savedProgress.bestScore, nextScore),
          clearedLevels: Array.from(new Set([...savedProgress.clearedLevels, level])).sort((a, b) => a - b),
        };
        setSavedProgress(updated);
        saveVaultProgress(updated);
      }
    } else {
      lockRef.current = true;
      setCombo(0);
      setMistakes((prev) => prev + 1);
      setStatusMessage(
        language === "ar" ? "قريب جدًا! ركّز وحاول زوج تاني." : "Close! Focus and try another pair.",
      );
      timerRef.current = window.setTimeout(() => {
        setDeck((prev) =>
          prev.map((card) =>
            card.index === firstIdx || card.index === secondIdx
              ? { ...card, revealed: false }
              : card,
          ),
        );
        setSelected([]);
        lockRef.current = false;
      }, 650);
    }
  };

  const handleReveal = () => {
    if (revealsLeft <= 0 || studying || peeking || allMatched) return;
    clearPendingTimer();
    onSoundEvent?.("tap");
    setRevealsLeft((prev) => prev - 1);
    setPeeking(true);
    setStatusMessage(language === "ar" ? "كشف سريع لمدة ثانيتين — ركّز!" : "Quick reveal for 2 seconds — focus!");
    timerRef.current = window.setTimeout(() => setPeeking(false), 2000);
  };

  const handleScan = () => {
    if (scansLeft <= 0 || allMatched) return;
    const pair = findUnmatchedPair(deck);
    if (!pair) return;
    onSoundEvent?.("collect");
    setScansLeft((prev) => prev - 1);
    setDeck((prev) =>
      prev.map((card) => ({
        ...card,
        scanned: card.index === pair[0] || card.index === pair[1],
      })),
    );
    setStatusMessage(
      language === "ar" ? "الماسح حدد لك زوجًا متطابقًا باللون الذهبي." : "Scanner highlighted a matching pair in gold.",
    );
  };

  const handleSubmit = () => {
    if (!allMatched) {
      setStatusMessage(
        language === "ar"
          ? `متبقي ${levelConfig.pairs - matches} أزواج لفتح الخزنة.`
          : `${levelConfig.pairs - matches} pairs remaining to unlock the vault.`,
      );
      return;
    }
    setSubmitted(true);
    onSoundEvent?.("complete");
    if (!previewOnly) {
      const updated = {
        bestScore: Math.max(savedProgress.bestScore, score),
        clearedLevels: Array.from(new Set([...savedProgress.clearedLevels, level])).sort((a, b) => a - b),
      };
      setSavedProgress(updated);
      saveVaultProgress(updated);
    }
  };

  const hudCells = useMemo(() => {
    const list: Array<{ index: number; x: number; y: number }> = [];
    for (let r = 0; r < HUD_GRID_ROWS; r += 1) {
      for (let c = 0; c < HUD_GRID_COLS; c += 1) {
        list.push({
          index: r * HUD_GRID_COLS + c,
          x: HUD_START_X + c * (HUD_CELL_W + HUD_GAP),
          y: HUD_START_Y + r * (HUD_CELL_H + HUD_GAP),
        });
      }
    }
    return list;
  }, []);

  if (view === "hud") {
    return (
      <section className="vault-stage" dir={direction} aria-labelledby="visual-vault-title">
        <header className="vault-topbar">
          <button type="button" className="vault-back" onClick={onBack}>
            {language === "ar" ? "← العودة للمعمل" : "← Lab Hub"}
          </button>
          <div className="vault-heading">
            <small>{language === "ar" ? "المستوى 04 · 9:16" : "LEVEL 04 · 9:16"}</small>
            <h1 id="visual-vault-title">{language === "ar" ? "الخزنة البصرية" : "VISUAL VAULT"}</h1>
          </div>
          <div className="vault-topbar-actions">
            <button type="button" className="vault-lang-btn" onClick={() => setView("board")}>
              {language === "ar" ? "لوحة المطابقة الكاملة" : "Full Match Grid"}
            </button>
            <button type="button" className="vault-lang-btn" onClick={toggleLanguage} aria-label={language === "ar" ? "Switch to English" : "التبديل إلى العربية"}>
              {language === "ar" ? "EN" : "ع"}
            </button>
          </div>
        </header>

        <div className="vault-depth-wrap">
          <div
            ref={depthStageRef}
            id="vault-stage"
            className="vault-depth-stage"
            onPointerMove={handleDepthPointerMove}
            onPointerLeave={handleDepthPointerLeave}
          >
            {imageFailed ? (
              <div className="vault-depth-fallback" role="img" aria-label="Visual Vault 9:16 Stage">
                <strong>VISUAL VAULT</strong>
                <small>Level 04 - Pattern Recall</small>
              </div>
            ) : (
              <svg
                className="vault-ui-layers"
                viewBox="0 0 1080 1920"
                role="group"
                aria-label={language === "ar" ? "واجهة الخزنة البصرية المتحركة 9 إلى 16" : "Animated 9:16 Visual Vault HUD"}
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <clipPath id="clip-vv-hud">
                    <rect x="0" y="0" width="1080" height="275" />
                  </clipPath>
                  <clipPath id="clip-vv-grid">
                    <polygon points="330,450 960,400 960,1430 330,1370" />
                  </clipPath>
                  <clipPath id="clip-vv-bot-left">
                    <rect x="20" y="1060" width="130" height="200" rx="24" />
                  </clipPath>
                  <clipPath id="clip-vv-bot-right">
                    <rect x="945" y="1010" width="135" height="210" rx="24" />
                  </clipPath>
                  <clipPath id="clip-vv-combo">
                    <rect x="815" y="885" width="190" height="145" rx="20" />
                  </clipPath>
                  <clipPath id="clip-vv-char">
                    <polygon points="110,940 355,940 365,1760 110,1760" />
                  </clipPath>
                  <clipPath id="clip-vv-ring">
                    <ellipse cx="540" cy="1530" rx="340" ry="150" />
                  </clipPath>
                  <clipPath id="clip-vv-bottom-btns">
                    <rect x="0" y="1760" width="1080" height="160" />
                  </clipPath>
                </defs>

                {/* 1. الخلفية البعيدة (Parallax خفيف) */}
                <g id="layer-bg" ref={bgLayerRef} className="vv-layer" data-depth="0.02">
                  <image
                    href={VISUAL_VAULT_IMAGE}
                    x="-18"
                    y="-24"
                    width="1116"
                    height="1968"
                    preserveAspectRatio="xMidYMid slice"
                    opacity="0.95"
                    onError={() => setImageFailed(true)}
                  />
                </g>

                {/* 2. منصة الطاقة الأرضية */}
                <g
                  id="layer-ring"
                  ref={ringLayerRef}
                  className="vv-layer vv-anim-ring"
                  data-depth="0.03"
                  clipPath="url(#clip-vv-ring)"
                >
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 3. شبكة الهولوجرام والأيقونات + شبكة التفاعل 5×5 */}
                <g
                  id="layer-grid"
                  ref={gridLayerRef}
                  className="vv-layer vv-anim-float-grid"
                  data-depth="0.06"
                  clipPath="url(#clip-vv-grid)"
                >
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <g id="vault-grid-5x5" aria-label={language === "ar" ? "شبكة الهولوجرام 5 في 5" : "5x5 holographic grid"}>
                    {hudCells.map(({ index, x, y }) => {
                      const isSelected = hudSelected.has(index);
                      const isScanned = hudScanned.has(index) || (hudRevealing && hudPattern.includes(index));
                      return (
                        <rect
                          key={index}
                          x={x}
                          y={y}
                          width={HUD_CELL_W}
                          height={HUD_CELL_H}
                          rx={12}
                          className="vv-cell-hit"
                          data-cell={index}
                          data-selected={isSelected ? "true" : "false"}
                          data-scanned={isScanned ? "true" : "false"}
                          role="button"
                          tabIndex={0}
                          aria-label={language === "ar" ? `خلية ${index + 1}` : `Cell ${index + 1}`}
                          aria-pressed={isSelected}
                          onClick={() => toggleHudCell(index)}
                          onKeyDown={activateOnKey(() => toggleHudCell(index))}
                        />
                      );
                    })}
                  </g>
                </g>

                {/* 4. شارة COMBO x3 */}
                <g
                  id="layer-combo"
                  ref={comboLayerRef}
                  className="vv-layer vv-anim-combo"
                  data-depth="0.08"
                  clipPath="url(#clip-vv-combo)"
                >
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 5. الروبوتان المساعدان */}
                <g
                  id="layer-bot-left"
                  ref={botLeftLayerRef}
                  className="vv-layer vv-anim-bot-left"
                  data-depth="0.09"
                  clipPath="url(#clip-vv-bot-left)"
                >
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>
                <g
                  id="layer-bot-right"
                  ref={botRightLayerRef}
                  className="vv-layer vv-anim-bot-right"
                  data-depth="0.09"
                  clipPath="url(#clip-vv-bot-right)"
                >
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 6. الشخصية (أدهم) */}
                <g
                  id="layer-character"
                  ref={charLayerRef}
                  className="vv-layer vv-anim-char"
                  data-depth="0.04"
                  clipPath="url(#clip-vv-char)"
                >
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 7. شريط المرحلة العلوي (HUD) */}
                <g id="layer-hud" clipPath="url(#clip-vv-hud)">
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                </g>

                {/* 8. الأزرار السفلية (REVEAL / SCAN / SUBMIT) */}
                <g id="layer-bottom-btns" clipPath="url(#clip-vv-bottom-btns)">
                  <image href={VISUAL_VAULT_IMAGE} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
                  <g
                    id="btn-reveal"
                    className="vv-btn-zone"
                    data-action="REVEAL"
                    role="button"
                    tabIndex={0}
                    aria-label={language === "ar" ? "اكشف النمط" : "Reveal pattern"}
                    onClick={handleHudReveal}
                    onKeyDown={activateOnKey(handleHudReveal)}
                  >
                    <rect className="vv-btn-zone__rect" x="210" y="1775" width="205" height="95" rx="20" fill="transparent" stroke="transparent" />
                  </g>
                  <g
                    id="btn-scan"
                    className="vv-btn-zone"
                    data-action="SCAN"
                    role="button"
                    tabIndex={0}
                    aria-label={language === "ar" ? "مسح تلميح" : "Scan hint"}
                    onClick={handleHudScan}
                    onKeyDown={activateOnKey(handleHudScan)}
                  >
                    <rect className="vv-btn-zone__rect" x="435" y="1775" width="205" height="95" rx="20" fill="transparent" stroke="transparent" />
                  </g>
                  <g
                    id="btn-submit"
                    className="vv-btn-zone"
                    data-action="SUBMIT"
                    role="button"
                    tabIndex={0}
                    aria-label={language === "ar" ? "تأكيد النمط" : "Submit pattern"}
                    onClick={handleHudSubmit}
                    onKeyDown={activateOnKey(handleHudSubmit)}
                  >
                    <rect className="vv-btn-zone__rect" x="660" y="1775" width="205" height="95" rx="20" fill="transparent" stroke="transparent" />
                  </g>
                </g>
              </svg>
            )}

            <div className={`vv-toast${hudToast ? " vv-toast--show" : ""}`} role="status" aria-live="polite">
              {hudToast}
            </div>
          </div>

          <div className="vault-depth-stats" role="status" aria-live="polite">
            <span>{language === "ar" ? "النقاط:" : "SCORE:"} <strong>{hudScore.toLocaleString("en-US")}</strong></span>
            <span>{language === "ar" ? "المطابقات:" : "MATCHES:"} <strong>{hudMatches}/8</strong></span>
            <span>{language === "ar" ? "السلسلة:" : "COMBO:"} <strong>×{hudCombo}</strong></span>
          </div>

          <p className="vault-depth-hint" role="status" aria-live="polite">
            {hudNotice || (language === "ar"
              ? `اضغط «اكشف» أو «مسح» لرؤية النمط على شبكة 5×5، ثم حدد الخلايا (${hudSelected.size}/${hudPattern.length}) واضغط «تأكيد».`
              : `Tap Reveal or Scan to see the pattern on the 5×5 grid, select cells (${hudSelected.size}/${hudPattern.length}), then tap Submit.`)}
          </p>

          <div className="vault-quick-actions">
            <button type="button" className="vault-action-btn vault-action-btn--reveal" onClick={handleHudReveal}>
              {language === "ar" ? "اكشف" : "REVEAL"}
            </button>
            <button type="button" className="vault-action-btn vault-action-btn--scan" onClick={handleHudScan}>
              {language === "ar" ? "مسح" : "SCAN"}
            </button>
            <button type="button" className="vault-action-btn vault-action-btn--submit" onClick={handleHudSubmit}>
              {language === "ar" ? "تأكيد" : "SUBMIT"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const robotMessage = allMatched
    ? (language === "ar" ? "عبقري يا أدهم!" : "BRILLIANT, ADHAM!")
    : studying || peeking
      ? (language === "ar" ? "ركّز في الأماكن" : "STUDY THE GRID")
      : combo >= 2
        ? (language === "ar" ? `سلسلة ×${combo}!` : `COMBO ×${combo}!`)
        : (language === "ar" ? "دوّر على المتطابقين" : "MATCH THE PAIRS");

  return (
    <section className="vault-stage" dir={direction} aria-labelledby="visual-vault-title">
      <header className="vault-topbar">
        <button type="button" className="vault-back" onClick={onBack}>
          {language === "ar" ? "← العودة للمعمل" : "← Lab Hub"}
        </button>
        <div className="vault-heading">
          <small>{language === "ar" ? levelConfig.ar : levelConfig.en}</small>
          <h1 id="visual-vault-title">{language === "ar" ? "الخزنة البصرية" : "VISUAL VAULT"}</h1>
        </div>
        <div className="vault-topbar-actions">
          <button type="button" className="vault-lang-btn" onClick={() => setView("hud")}>
            {language === "ar" ? "واجهة 9:16" : "9:16 HUD"}
          </button>
          <button type="button" className="vault-lang-btn" onClick={toggleLanguage} aria-label={language === "ar" ? "Switch to English" : "التبديل إلى العربية"}>
            {language === "ar" ? "EN" : "ع"}
          </button>
        </div>
      </header>

      <div className="vault-hud-bar">
        <div className="vault-metrics" role="status" aria-live="polite">
          <span className="vault-metric vault-metric--gold">
            <span>{language === "ar" ? "النجوم" : "Stars"}</span>
            <strong>{stars}/3</strong>
          </span>
          <span className="vault-metric">
            <span>{language === "ar" ? "التطابقات" : "Matches"}</span>
            <strong>{matches}/{levelConfig.pairs}</strong>
          </span>
          <span className="vault-metric">
            <span>{language === "ar" ? "النقاط" : "Score"}</span>
            <strong>{score.toLocaleString("en-US")}</strong>
          </span>
          {combo >= 2 && (
            <span className="vault-metric vault-metric--combo">
              <span>{language === "ar" ? "سلسلة" : "Combo"}</span>
              <strong>×{combo}</strong>
            </span>
          )}
        </div>

        <div className="vault-levels" role="group" aria-label={language === "ar" ? "اختيار المستوى" : "Select level"}>
          {VAULT_LEVELS.map((entry) => {
            const cleared = savedProgress.clearedLevels.includes(entry.level);
            return (
              <button
                key={entry.level}
                type="button"
                className="vault-level-btn"
                aria-pressed={level === entry.level}
                onClick={() => startLevel(entry.level, seed + 3)}
              >
                {language === "ar" ? `م${entry.level}` : `L${entry.level}`}{cleared ? " ★" : ""}
              </button>
            );
          })}
        </div>
      </div>

      <div className="vault-ribbon" aria-label={language === "ar" ? "رموز الخزنة" : "Vault symbol sequence"}>
        <span className="vault-ribbon__label">
          {studying ? (language === "ar" ? "ادرس التسلسل" : "STUDY THE SEQUENCE") : (language === "ar" ? "رموز هذا المستوى" : "ACTIVE SYMBOLS")}
        </span>
        {ribbon.map((symbolId) => {
          const meta = VAULT_SYMBOLS.find((item) => item.id === symbolId)!;
          return (
            <span className="vault-ribbon__item" key={symbolId}>
              <VaultSymbolIcon id={symbolId} />
              <span>{language === "ar" ? meta.ar : meta.en}</span>
            </span>
          );
        })}
      </div>

      <div className="vault-layout">
        <aside className="vault-companion" aria-label={language === "ar" ? "أدهم والروبوت" : "Adham and companion robot"}>
          <div className="vault-companion__hero">
            <AdhamHeroCanvas mode={allMatched ? "champion" : "explorer"} expression={allMatched ? "excited" : studying ? "thinking" : "curious"} assetAvailable />
          </div>
          <CompanionRobot message={robotMessage} />
          <p className="vault-companion__status" role="status" aria-live="polite">
            {statusMessage || (language === "ar" ? "احفظ أماكن الرموز قبل ما تقفل الخزنة." : "Study the symbols before the vault seals.")}
          </p>
        </aside>

        <div className="vault-board-panel">
          <div
            className="vault-grid"
            role="grid"
            aria-label={language === "ar" ? "شبكة الخزنة البصرية" : "Visual Vault grid"}
            style={{ gridTemplateColumns: `repeat(${levelConfig.columns}, minmax(0, 1fr))` }}
          >
            {deck.map((card) => {
              const isFaceUp = studying || peeking || card.matched || card.revealed || selected.includes(card.index);
              const meta = VAULT_SYMBOLS.find((item) => item.id === card.symbol)!;
              const tileLabel = isFaceUp
                ? (language === "ar" ? meta.ar : meta.en)
                : (language === "ar" ? `بطاقة ${card.index + 1} مغلقة` : `Hidden tile ${card.index + 1}`);
              return (
                <button
                  key={`${level}-${seed}-${card.index}`}
                  type="button"
                  className={`vault-tile${isFaceUp ? " vault-tile--open" : ""}${card.matched ? " vault-tile--matched" : ""}${card.scanned && !card.matched ? " vault-tile--scanned" : ""}`}
                  onClick={() => handleTileClick(card.index)}
                  disabled={card.matched}
                  aria-label={tileLabel}
                  aria-pressed={selected.includes(card.index) || card.matched}
                >
                  {isFaceUp ? (
                    <>
                      <VaultSymbolIcon id={card.symbol} />
                      <span className="vault-tile__label">{language === "ar" ? meta.ar : meta.en}</span>
                    </>
                  ) : (
                    <>
                      <span className="vault-tile__mark" aria-hidden="true">?</span>
                      <span className="vault-tile__label">{card.scanned ? (language === "ar" ? "مسح" : "SCAN") : `#${card.index + 1}`}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="vault-controls">
            <button type="button" className="vault-action-btn vault-action-btn--reveal" onClick={handleReveal} disabled={revealsLeft <= 0 || studying || peeking || allMatched}>
              {language === "ar" ? `اكشف (${revealsLeft})` : `REVEAL (${revealsLeft})`}
            </button>
            <button type="button" className="vault-action-btn vault-action-btn--scan" onClick={handleScan} disabled={scansLeft <= 0 || allMatched}>
              {language === "ar" ? `مسح (${scansLeft})` : `SCAN (${scansLeft})`}
            </button>
            <button type="button" className="vault-action-btn vault-action-btn--submit" onClick={handleSubmit}>
              {language === "ar" ? "تأكيد" : "SUBMIT"}
            </button>
            <button type="button" className="vault-action-btn" onClick={() => startLevel(level, seed + 1)}>
              {language === "ar" ? "إعادة" : "RESET"}
            </button>
          </div>

          {(submitted || allMatched) && (
            <div className="vault-victory" role="status">
              <h2>
                {language === "ar"
                  ? `فتحت الخزنة البصرية! (${stars}/3 نجوم)`
                  : `Visual Vault Unlocked! (${stars}/3 Stars)`}
              </h2>
              <p>
                {language === "ar"
                  ? `النتيجة: ${score} نقطة · أفضل نتيجة محفوظة: ${Math.max(savedProgress.bestScore, score)}`
                  : `Score: ${score} PTS · Best Saved: ${Math.max(savedProgress.bestScore, score)}`}
              </p>
              <div className="vault-controls">
                <button type="button" className="vault-action-btn vault-action-btn--reveal" onClick={() => startLevel(level, seed + 7)}>
                  {language === "ar" ? "العب نفس المستوى" : "Replay Level"}
                </button>
                <button
                  type="button"
                  className="vault-action-btn vault-action-btn--submit"
                  onClick={() => startLevel(level < 4 ? level + 1 : 1, seed + 11)}
                >
                  {language === "ar" ? (level < 4 ? "المستوى التالي" : "ابدأ من المستوى 1") : (level < 4 ? "Next Level" : "Play From Level 1")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
