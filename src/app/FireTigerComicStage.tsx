import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { NarratorVoice } from "./useNarrator";
import "./fire-tiger-comic.css";

export const FIRE_TIGER_COMIC_ARTWORK = "/assets/aistudio/1797745498782_795c326d.jpg";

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
  onJumpToStep: (targetStep: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onChoose: (index: number) => void;
  onRestart: () => void;
  onPlayGame: () => void;
};

type PanelMeta = {
  id: number;
  label: string;
  targetStep: number;
  polygon: string;
  focusViewBox: string;
  activeForSteps: readonly number[];
};

const PANELS: readonly PanelMeta[] = [
  {
    id: 1,
    label: "المشهد 1: الطيارة وقعت",
    targetStep: 0,
    polygon: "111,0 763,0 763,198 111,329",
    focusViewBox: "111 0 652 329",
    activeForSteps: [0],
  },
  {
    id: 2,
    label: "المشهد 2: النمر الناري",
    targetStep: 1,
    polygon: "111,333 763,202 763,520 111,622",
    focusViewBox: "111 200 652 415",
    activeForSteps: [1],
  },
  {
    id: 3,
    label: "المشهد 3: نفس هادي",
    targetStep: 2,
    polygon: "111,626 763,524 763,830 111,926",
    focusViewBox: "111 524 652 396",
    activeForSteps: [2, 3],
  },
  {
    id: 4,
    label: "المشهد 4: طارت فوق ممر الرياح",
    targetStep: 4,
    polygon: "111,930 763,834 763,1145 111,1145",
    focusViewBox: "111 834 652 311",
    activeForSteps: [4],
  },
];

const FULL_PAGE_VIEWBOX = "111 0 652 1145";
const STEP_LABELS = ["بداية الضيق", "طاقة النمر", "لحظة الهدوء", "أثر النفس الهادي", "فوق ممر الرياح"] as const;
const BREATH_PHASES = [
  { count: "1", text: "شهيق بالراحة..." },
  { count: "2", text: "اثبت لحظة..." },
  { count: "3", text: "زفير هادي..." },
] as const;

export default function FireTigerComicStage({
  title,
  step,
  choice,
  currentText,
  choices,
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
  onJumpToStep,
  onPrevious,
  onNext,
  onChoose,
  onRestart,
  onPlayGame,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const [viewMode, setViewMode] = useState<"comic" | "focus">("comic");
  const [breathing, setBreathing] = useState(false);
  const [breathIdx, setBreathIdx] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<SVGGElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  const mood: "fire" | "calm" | "soar" = step >= 4 ? "soar" : step >= 2 ? "calm" : "fire";
  const activePanel = PANELS.find((p) => p.activeForSteps.includes(step)) ?? PANELS[0];
  const viewBox = viewMode === "focus" ? activePanel.focusViewBox : FULL_PAGE_VIEWBOX;

  useEffect(() => {
    if (!stageRef.current || typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    const tick = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.1;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.1;
      const el = groupRef.current;
      if (el) {
        const amp = viewMode === "focus" ? 12 : 5;
        el.style.translate = `${(currentRef.current.x * amp).toFixed(2)}px ${(currentRef.current.y * amp).toFixed(2)}px`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode]);

  useEffect(() => {
    if (!breathing || typeof window === "undefined") return;
    const timer = window.setInterval(() => {
      setBreathIdx((prev) => (prev + 1) % BREATH_PHASES.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [breathing]);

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

  const handleStartBreath = () => {
    setBreathIdx(0);
    setBreathing(true);
    onSpeakTip();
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
        ? "النمر والراوي"
        : step === 2
          ? "أدهم والنمر"
          : step === 3
            ? choices[choice ?? 0]?.label ?? "أثر اختيارك"
            : "الراوي · ممر الرياح";

  const activeBreath = BREATH_PHASES[breathIdx] ?? BREATH_PHASES[0];

  return (
    <section
      className={`ft-shell ft-shell--${mood}`}
      dir="rtl"
      aria-label={title}
      data-stage="fire-tiger-comic"
    >
      <header className="ft-topbar">
        <div className="ft-topbar__group">
          <button type="button" className="ft-ctrl-btn" onClick={onBackToPortals}>
            ← البوابات
          </button>
          <button type="button" className="ft-ctrl-btn" onClick={onSwitchToComic}>
            القصص المصورة
          </button>
          <button
            type="button"
            className={`ft-ctrl-btn${viewMode === "focus" ? " ft-ctrl-btn--active" : ""}`}
            aria-pressed={viewMode === "focus"}
            onClick={() => setViewMode((m) => (m === "comic" ? "focus" : "comic"))}
          >
            {viewMode === "focus" ? "صفحة الكوميك" : "عرض مكبّر"}
          </button>
        </div>

        <div className="ft-topbar__group">
          {!previewOnly && (
            <button
              type="button"
              className="ft-ctrl-btn ft-ctrl-btn--icon"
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
              className="ft-ctrl-btn ft-ctrl-btn--icon"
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
        className="ft-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="ft-canvas-wrap">
          {imageFailed ? (
            <div className="ft-fallback" role="img" aria-label="قصة النمر الناري">
              <strong>النمر الناري · FIRE TIGER</strong>
              <small>{currentText}</small>
            </div>
          ) : (
            <svg
              className={`ft-svg${viewMode === "focus" ? " ft-svg--focus" : ""}`}
              viewBox={viewBox}
              preserveAspectRatio="xMidYMid meet"
              role="group"
              aria-label="صفحة كوميك قصة النمر الناري التفاعلية"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="ftPanelGlow" x="-12%" y="-12%" width="124%" height="124%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <g ref={groupRef} className="ft-comic-group">
                <image
                  href={FIRE_TIGER_COMIC_ARTWORK}
                  x="0"
                  y="0"
                  width="864"
                  height="1145"
                  onError={() => setImageFailed(true)}
                />

                {viewMode === "comic" &&
                  PANELS.map((panel) => {
                    const isActive = panel.activeForSteps.includes(step);
                    const stateClass = isActive
                      ? ` ft-panel-active${mood === "calm" ? " ft-panel-active--calm" : mood === "soar" ? " ft-panel-active--soar" : ""}`
                      : "";
                    return (
                      <g
                        key={panel.id}
                        id={`ft-panel-${panel.id}`}
                        className={`ft-panel-hotspot${stateClass}`}
                        role="button"
                        tabIndex={0}
                        aria-label={panel.label}
                        aria-pressed={isActive}
                        onClick={() => onJumpToStep(panel.targetStep)}
                        onKeyDown={activateOnKey(() => onJumpToStep(panel.targetStep))}
                      >
                        <polygon className="ft-panel-dim" points={panel.polygon} />
                        <polygon className="ft-panel-border" points={panel.polygon} />
                      </g>
                    );
                  })}

                {mood === "fire" && (
                  <g aria-hidden="true">
                    <circle className="ft-particle ft-p-delay-1" cx="185" cy="540" r="8" fill="#fb923c" />
                    <circle className="ft-particle ft-p-delay-2" cx="290" cy="490" r="6" fill="#fde047" />
                    <circle className="ft-particle ft-p-delay-3" cx="560" cy="470" r="9" fill="#ef4444" />
                    <circle className="ft-particle ft-p-delay-4" cx="695" cy="390" r="7" fill="#fb923c" />
                    <circle className="ft-particle ft-p-delay-5" cx="430" cy="240" r="6" fill="#fde047" />
                    <circle className="ft-particle ft-p-delay-6" cx="640" cy="215" r="7" fill="#fb923c" />
                  </g>
                )}

                {mood === "calm" && (
                  <g aria-hidden="true">
                    <circle className="ft-particle--calm ft-p-delay-1" cx="230" cy="760" r="10" fill="#67e8f9" />
                    <circle className="ft-particle--calm ft-p-delay-3" cx="490" cy="690" r="12" fill="#fde68a" />
                    <circle className="ft-particle--calm ft-p-delay-5" cx="690" cy="730" r="9" fill="#67e8f9" />
                    <circle className="ft-particle--calm ft-p-delay-7" cx="370" cy="830" r="8" fill="#bae6fd" />
                  </g>
                )}

                {mood === "soar" && (
                  <g aria-hidden="true" strokeLinecap="round" fill="none">
                    <path className="ft-particle--soar ft-p-delay-1" d="M 160 960 Q 250 930 340 950" stroke="#e0f2fe" strokeWidth="5" />
                    <path className="ft-particle--soar ft-p-delay-4" d="M 420 910 Q 520 885 620 905" stroke="#fef08a" strokeWidth="4.5" />
                    <path className="ft-particle--soar ft-p-delay-6" d="M 270 1055 Q 375 1035 460 1050" stroke="#bae6fd" strokeWidth="4" />
                  </g>
                )}
              </g>
            </svg>
          )}
        </div>

        {viewMode === "comic" && !breathing && (
          <div className="ft-panel-hint" aria-hidden="true">
            اضغط على أي مربع (1–4) لتسمعه بالمصري
          </div>
        )}

        {breathing && (
          <div className="ft-breath-overlay" role="dialog" aria-label="تمرين نفس هادي">
            <div className="ft-breath-ring" aria-live="polite">
              <strong>{activeBreath.count} / 3</strong>
              <span>{activeBreath.text}</span>
            </div>
            <button
              type="button"
              className="ft-breath-close"
              onClick={() => setBreathing(false)}
            >
              تمام، هديت ✓
            </button>
          </div>
        )}

        <article className="ft-story-card" aria-label="حوار قصة النمر الناري">
          <div className="ft-story-card__head">
            <span className="ft-step-tag">
              0{step + 1} / 05 · {STEP_LABELS[step] ?? title}
            </span>
            <span className="ft-speaker">{speakerLabel}</span>
          </div>

          <p className="ft-story-text" aria-live="polite">
            {currentText}
          </p>

          <div className="ft-story-actions">
            {step === 2 ? (
              <div className="ft-choice-grid">
                {choices.map((item, idx) => (
                  <button
                    key={item.label}
                    type="button"
                    className="ft-btn ft-btn--choice"
                    onClick={() => onChoose(idx)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="ft-nav-row">
                <button type="button" className="ft-btn ft-btn--ghost" onClick={onPrevious}>
                  {step === 0 ? "← البوابات" : "← السابق"}
                </button>
                {step < 4 ? (
                  <button type="button" className="ft-btn ft-btn--primary" onClick={onNext}>
                    التالي →
                  </button>
                ) : (
                  <button type="button" className="ft-btn ft-btn--play" onClick={onPlayGame}>
                    ▶ ابدأ تحدي الطائرة
                  </button>
                )}
              </div>
            )}

            <div className="ft-audio-row">
              {narratorAvailable && (
                <>
                  <button type="button" className="ft-mini-btn" onClick={onReplay}>
                    ↻ اسمع تاني
                  </button>
                  {(narratorStatus === "speaking" || narratorStatus === "paused") && (
                    <button type="button" className="ft-mini-btn" onClick={onPauseOrResume}>
                      {narratorStatus === "paused" ? "▶ كمّل" : "Ⅱ وقف مؤقت"}
                    </button>
                  )}
                  {(narratorStatus === "loading" || narratorStatus === "speaking") && (
                    <button type="button" className="ft-mini-btn" onClick={onStop}>
                      ■ إيقاف
                    </button>
                  )}
                </>
              )}
              {step >= 1 && step <= 3 && (
                <button
                  type="button"
                  className="ft-mini-btn ft-mini-btn--calm"
                  onClick={handleStartBreath}
                >
                  خُد نفس هادي (3 عدّات)
                </button>
              )}
              {step === 4 && (
                <button type="button" className="ft-mini-btn" onClick={onRestart}>
                  ↺ من الأول
                </button>
              )}
              <span className="ft-narrator-state" role="status" aria-live="polite">
                {narratorStatus === "loading"
                  ? "بيحضّر الصوت..."
                  : narratorStatus === "speaking"
                    ? "بيحكي بالمصري"
                    : narratorStatus === "paused"
                      ? "موقوف مؤقت"
                      : narratorStatus === "error"
                        ? "النص جاهز"
                        : "المس أي مشهد"}
              </span>
            </div>
          </div>
        </article>
      </div>

      {narratorAvailable && (
        <div className="ft-voices" role="group" aria-label="اختيار صوت الراوي المصري">
          {voiceOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`ft-ctrl-btn${narratorVoice === option.id ? " ft-ctrl-btn--active" : ""}`}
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
