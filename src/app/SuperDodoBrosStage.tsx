import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { NarratorVoice } from "./useNarrator";
import "./super-dodo-bros.css";

export const SUPER_DODO_ARTWORK = "/assets/aistudio/1797744144772_44573e26.jpg";

type VoiceOption = { id: NarratorVoice; label: string };

type ChoiceItem = { label: string; reply: string };

type Props = {
  title: string;
  step: number;
  choice: number | null;
  currentText: string;
  choices: readonly ChoiceItem[];
  tipText: string;
  narratorAvailable: boolean;
  narratorEnabled: boolean;
  narratorStatus: "idle" | "loading" | "speaking" | "paused" | "error";
  narratorVoice: NarratorVoice;
  voiceOptions: readonly VoiceOption[];
  musicEnabled: boolean;
  previewOnly?: boolean;
  onBackToPortals: () => void;
  onSwitchToComic: () => void;
  onToggleMusic: () => void;
  onToggleNarrator: () => void;
  onPauseOrResume: () => void;
  onReplay: () => void;
  onStop: () => void;
  onSelectVoice: (voice: NarratorVoice) => void;
  onSpeakTip: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onChoose: (index: number) => void;
  onRestart: () => void;
  onPlayGame: () => void;
  onPlayBoardGame?: () => void;
};

const STEP_LABELS = ["بداية المغامرة", "سرّ الفطر الأزرق", "اختار طريقتك", "نتيجة اختيارك", "وقت التحدي"] as const;

export default function SuperDodoBrosStage({
  title,
  step,
  choice,
  currentText,
  choices,
  tipText,
  narratorAvailable,
  narratorEnabled,
  narratorStatus,
  narratorVoice,
  voiceOptions,
  musicEnabled,
  previewOnly = false,
  onBackToPortals,
  onSwitchToComic,
  onToggleMusic,
  onToggleNarrator,
  onPauseOrResume,
  onReplay,
  onStop,
  onSelectVoice,
  onSpeakTip,
  onPrevious,
  onNext,
  onChoose,
  onRestart,
  onPlayGame,
  onPlayBoardGame,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const [toast, setToast] = useState("");
  const [shellsBounce, setShellsBounce] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<SVGGElement>(null);
  const tubesRef = useRef<SVGGElement>(null);
  const padRef = useRef<SVGGElement>(null);
  const titleRef = useRef<SVGGElement>(null);
  const shellsRef = useRef<SVGGElement>(null);
  const charRef = useRef<SVGGElement>(null);
  const mushRef = useRef<SVGGElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const toastTimerRef = useRef<number | null>(null);
  const bounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const layers = [
      { ref: bgRef, depth: 0.018 },
      { ref: tubesRef, depth: 0.03 },
      { ref: padRef, depth: 0.032 },
      { ref: titleRef, depth: 0.042 },
      { ref: charRef, depth: 0.05 },
      { ref: shellsRef, depth: 0.068 },
      { ref: mushRef, depth: 0.085 },
    ];

    let rafId = 0;
    const tick = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.09;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.09;
      for (const layer of layers) {
        const el = layer.ref.current;
        if (!el) continue;
        const scale = layer.depth * 170;
        el.style.translate = `${(currentRef.current.x * scale).toFixed(2)}px ${(currentRef.current.y * scale).toFixed(2)}px`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
      toastTimerRef.current = null;
    }, 2200);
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

  const handleMushroomClick = () => {
    showToast(tipText);
    onSpeakTip();
  };

  const handleShellsClick = () => {
    setShellsBounce(true);
    if (bounceTimerRef.current !== null) window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => setShellsBounce(false), 520);
    showToast("صدفات كوبا جاهزة مع دودو! 🐢✨");
  };

  const activateOnKey = (fn: () => void) => (event: KeyboardEvent<SVGGraphicsElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fn();
    }
  };

  const speakerLabel =
    step === 0
      ? "الراوي"
      : step === 1
        ? "سوبر دودو والراوي"
        : step === 2
          ? "قرارك يا بطل"
          : step === 3
            ? choices[choice ?? 0]?.label ?? "نتيجة قرارك"
            : "يلا نلعب!";

  return (
    <section className="sdb-shell" dir="rtl" aria-label={title} data-stage="super-dodo-bros">
      <header className="sdb-topbar">
        <div className="sdb-topbar__group">
          <button type="button" className="sdb-ctrl-btn" onClick={onBackToPortals}>
            ← البوابات
          </button>
          <button type="button" className="sdb-ctrl-btn" onClick={onSwitchToComic}>
            القصص المصورة
          </button>
          {onPlayBoardGame && (
            <button type="button" className="sdb-ctrl-btn sdb-ctrl-btn--board" onClick={onPlayBoardGame}>
              اللعبة اللوحية
            </button>
          )}
        </div>

        <div className="sdb-topbar__group">
          {!previewOnly && (
            <button
              type="button"
              className="sdb-ctrl-btn sdb-ctrl-btn--icon"
              aria-pressed={musicEnabled}
              aria-label={musicEnabled ? "كتم الموسيقى" : "تشغيل الموسيقى"}
              onClick={onToggleMusic}
            >
              {musicEnabled ? "♫" : "◌"}
            </button>
          )}
          {narratorAvailable && (
            <button
              type="button"
              className="sdb-ctrl-btn sdb-ctrl-btn--icon"
              aria-pressed={narratorEnabled}
              aria-label={narratorEnabled ? "إيقاف الراوي التلقائي" : "تشغيل الراوي"}
              onClick={onToggleNarrator}
            >
              {narratorEnabled ? "♪" : "✕"}
            </button>
          )}
        </div>
      </header>

      <div
        ref={stageRef}
        className="sdb-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {imageFailed ? (
          <div className="sdb-fallback" role="img" aria-label="SUPER DODO BROS">
            <strong>SUPER DODO BROS</strong>
            <small>{currentText}</small>
          </div>
        ) : (
          <svg
            className="sdb-svg"
            viewBox="0 0 1080 1920"
            role="group"
            aria-label="واجهة قصة سوبر دودو ماريو المتحركة"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <clipPath id="sdb-clip-title">
                <rect x="0" y="160" width="1080" height="515" rx="20" />
              </clipPath>
              <clipPath id="sdb-clip-tubes">
                <rect x="0" y="920" width="380" height="440" rx="24" />
              </clipPath>
              <clipPath id="sdb-clip-pad">
                <ellipse cx="835" cy="1485" rx="215" ry="135" />
              </clipPath>
              <clipPath id="sdb-clip-shells">
                <polygon points="195,1220 530,1215 565,1630 195,1630" />
              </clipPath>
              <clipPath id="sdb-clip-character">
                <polygon points="295,695 725,695 815,1625 460,1625 320,1285" />
              </clipPath>
              <clipPath id="sdb-clip-mushroom">
                <ellipse cx="775" cy="965" rx="145" ry="185" />
              </clipPath>
              <filter id="sdbDepthShadow" x="-16%" y="-12%" width="132%" height="128%">
                <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#030714" floodOpacity="0.65" />
              </filter>
              <filter id="sdbNeonGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="sdbContactShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#020612" stopOpacity="0.72" />
                <stop offset="68%" stopColor="#04091a" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#04091a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="sdbLidL" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#C15633" />
                <stop offset="100%" stopColor="#E49567" />
              </linearGradient>
              <linearGradient id="sdbLidR" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#DC7C4F" />
                <stop offset="100%" stopColor="#E6996A" />
              </linearGradient>
            </defs>

            {/* 1. خلفية القبة والمختبر */}
            <g id="dodo-layer-bg" ref={bgRef} className="sdb-layer sdb-layer--bg">
              <image
                href={SUPER_DODO_ARTWORK}
                x="-18"
                y="-24"
                width="1116"
                height="1968"
                preserveAspectRatio="xMidYMid slice"
                onError={() => setImageFailed(true)}
              />
            </g>

            {/* 2. ذرات نيون طافية للعمق */}
            <g id="dodo-layer-motes" aria-hidden="true">
              <circle className="sdb-mote" cx="170" cy="790" r="4" fill="#67e8f9" style={{ animationDelay: "0s" }} />
              <circle className="sdb-mote" cx="920" cy="720" r="3.6" fill="#fde047" style={{ animationDelay: "1.4s" }} />
              <circle className="sdb-mote" cx="890" cy="1190" r="3.8" fill="#e879f9" style={{ animationDelay: "2.3s" }} />
              <circle className="sdb-mote" cx="250" cy="1120" r="3.2" fill="#67e8f9" style={{ animationDelay: "3.1s" }} />
              <circle className="sdb-mote" cx="650" cy="660" r="3" fill="#fde047" style={{ animationDelay: "0.7s" }} />
            </g>

            {/* 3. أنابيب الطاقة اليسرى */}
            <g id="dodo-layer-tubes" ref={tubesRef} className="sdb-layer sdb-anim-tubes" clipPath="url(#sdb-clip-tubes)">
              <image href={SUPER_DODO_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
            </g>

            {/* 4. المنصة المضيئة على اليمين (تبدأ التحدي مباشرة عند الضغط) */}
            <g
              id="dodo-layer-pad"
              ref={padRef}
              className="sdb-layer sdb-anim-pad sdb-hotspot"
              clipPath="url(#sdb-clip-pad)"
              role="button"
              tabIndex={0}
              aria-label="اضغط على المنصة لبدء تحدي البلورات"
              onClick={onPlayGame}
              onKeyDown={activateOnKey(onPlayGame)}
            >
              <image href={SUPER_DODO_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
              <ellipse cx="835" cy="1485" rx="185" ry="62" fill="none" stroke="#67e8f9" strokeWidth="4" opacity="0.55" filter="url(#sdbNeonGlow)" />
            </g>

            {/* 5. شعار SUPER DODO BROS العائم */}
            <g id="dodo-layer-title" ref={titleRef} className="sdb-layer sdb-layer--depth sdb-anim-title" clipPath="url(#sdb-clip-title)">
              <image href={SUPER_DODO_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
            </g>

            {/* ظل تلامس أرضي تحت دودو */}
            <ellipse className="sdb-anim-shadow" cx="565" cy="1608" rx="225" ry="38" fill="url(#sdbContactShadow)" aria-hidden="true" />

            {/* 6. شخصية سوبر دودو (أدهم بقبعة D) + تنفس + رمش العين */}
            <g id="dodo-layer-character" ref={charRef} className="sdb-layer sdb-layer--depth sdb-anim-char" clipPath="url(#sdb-clip-character)">
              <image href={SUPER_DODO_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
              {/* جفن العين اليسرى */}
              <ellipse className="sdb-eye-blink" cx="465" cy="980" rx="30" ry="19" fill="url(#sdbLidL)" />
              <path className="sdb-eye-lash" d="M 439 983 Q 465 993 491 979" stroke="#2C1718" strokeWidth="4" strokeLinecap="round" fill="none" />
              {/* جفن العين اليمنى */}
              <ellipse className="sdb-eye-blink" cx="559" cy="966" rx="33" ry="19" fill="url(#sdbLidR)" />
              <path className="sdb-eye-lash" d="M 530 970 Q 559 981 588 965" stroke="#1E0C0A" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            </g>

            {/* 7. كومة صدفات كوبا الخضراء التفاعلية */}
            <g
              id="dodo-layer-shells"
              ref={shellsRef}
              className={`sdb-layer sdb-layer--depth sdb-hotspot${shellsBounce ? " sdb-anim-shells-bounce" : " sdb-anim-shells"}`}
              clipPath="url(#sdb-clip-shells)"
              role="button"
              tabIndex={0}
              aria-label="اضغط على صدفات كوبا"
              onClick={handleShellsClick}
              onKeyDown={activateOnKey(handleShellsClick)}
            >
              <image href={SUPER_DODO_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
            </g>

            {/* 8. الفطر الأزرق المضيء (نصيحة سوبر دودو بالمصري) */}
            <g
              id="dodo-layer-mushroom"
              ref={mushRef}
              className="sdb-layer sdb-layer--depth sdb-anim-mush sdb-hotspot"
              clipPath="url(#sdb-clip-mushroom)"
              role="button"
              tabIndex={0}
              aria-label="اضغط على الفطر الأزرق لسماع نصيحة سوبر دودو"
              onClick={handleMushroomClick}
              onKeyDown={activateOnKey(handleMushroomClick)}
            >
              <image href={SUPER_DODO_ARTWORK} x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />
              <circle cx="770" cy="940" r="88" fill="none" stroke="#67e8f9" strokeWidth="3.5" opacity="0.52" filter="url(#sdbNeonGlow)" />
            </g>
          </svg>
        )}

        {toast && (
          <div className="sdb-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        {/* بطاقة القصة التفاعلية المثبتة أسفل الشاشة حتى تظل الشخصية والشعار واضحين بالكامل */}
        <article className="sdb-story-card" aria-label="حوار القصة">
          <div className="sdb-story-card__head">
            <span className="sdb-step-tag">
              0{step + 1} / 05 · {STEP_LABELS[step] ?? title}
            </span>
            <span className="sdb-speaker">{speakerLabel}</span>
          </div>

          <p className="sdb-story-text" aria-live="polite">
            {currentText}
          </p>

          <div className="sdb-story-actions">
            {step === 2 ? (
              <div className="sdb-choice-grid">
                {choices.map((item, idx) => (
                  <button
                    key={item.label}
                    type="button"
                    className="sdb-btn sdb-btn--choice"
                    onClick={() => onChoose(idx)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="sdb-nav-row">
                <button type="button" className="sdb-btn sdb-btn--ghost" onClick={onPrevious}>
                  {step === 0 ? "← البوابات" : "← السابق"}
                </button>
                {step < 4 ? (
                  <button type="button" className="sdb-btn sdb-btn--primary" onClick={onNext}>
                    التالي →
                  </button>
                ) : (
                  <button type="button" className="sdb-btn sdb-btn--play" onClick={onPlayGame}>
                    ▶ ابدأ تحدي البلورات
                  </button>
                )}
              </div>
            )}
            {step === 4 && onPlayBoardGame && (
              <button type="button" className="sdb-btn sdb-btn--board" onClick={onPlayBoardGame}>
                تحدي اللعبة اللوحية (THE BOARD GAME)
              </button>
            )}

            <div className="sdb-audio-row">
              {narratorAvailable && (
                <>
                  <button type="button" className="sdb-mini-btn" onClick={onReplay}>
                    ↻ اسمع تاني
                  </button>
                  {(narratorStatus === "speaking" || narratorStatus === "paused") && (
                    <button type="button" className="sdb-mini-btn" onClick={onPauseOrResume}>
                      {narratorStatus === "paused" ? "▶ كمّل" : "Ⅱ وقف مؤقت"}
                    </button>
                  )}
                  {(narratorStatus === "loading" || narratorStatus === "speaking") && (
                    <button type="button" className="sdb-mini-btn" onClick={onStop}>
                      ■ إيقاف
                    </button>
                  )}
                </>
              )}
              {step === 4 && (
                <button type="button" className="sdb-mini-btn" onClick={onRestart}>
                  ↺ من الأول
                </button>
              )}
              <span className="sdb-narrator-state" role="status" aria-live="polite">
                {narratorStatus === "loading"
                  ? "بيحضّر الصوت المصري..."
                  : narratorStatus === "speaking"
                    ? "بيحكي بالمصري"
                    : narratorStatus === "paused"
                      ? "موقوف مؤقت"
                      : narratorStatus === "error"
                        ? "النص جاهز للقراءة"
                        : "المس الفطر للنصيحة"}
              </span>
            </div>
          </div>
        </article>
      </div>

      {narratorAvailable && (
        <div className="sdb-voices" role="group" aria-label="اختيار صوت الراوي المصري">
          {voiceOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`sdb-ctrl-btn${narratorVoice === option.id ? " sdb-ctrl-btn--active" : ""}`}
              aria-pressed={narratorVoice === option.id}
              onClick={() => onSelectVoice(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
