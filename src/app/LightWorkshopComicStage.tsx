import { useState, type KeyboardEvent } from "react";
import type { NarratorVoice } from "./useNarrator";
import "./light-workshop-comic.css";

export const LIGHT_WORKSHOP_CRYSTAL_ART = "/assets/aistudio/1797774789609_6d8aa128.jpg";
export const LIGHT_WORKSHOP_STEEL_ART = "/assets/aistudio/1797774907412_a1484c95.jpg";

type VoiceOption = { id: NarratorVoice; label: string };
type ChoiceItem = { label: string; reply: string };
type Edition = "workshop" | "crystal";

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

const WORKSHOP_PANELS: readonly PanelMeta[] = [
  {
    id: 1,
    label: "المشهد 1: ورشة النور والكوبري الناقص",
    targetStep: 0,
    polygon: "0,0 756,0 756,282 0,282",
    focusViewBox: "0 0 756 285",
    activeForSteps: [0],
  },
  {
    id: 2,
    label: "المشهد 2: خمس قطع للكوبري",
    targetStep: 1,
    polygon: "0,286 368,286 334,606 0,632",
    focusViewBox: "0 282 375 352",
    activeForSteps: [1],
  },
  {
    id: 3,
    label: "المشهد 3: إزاي أساعدك؟",
    targetStep: 2,
    polygon: "372,286 756,286 756,568 338,606",
    focusViewBox: "334 282 422 328",
    activeForSteps: [2],
  },
  {
    id: 4,
    label: "المشهد 4: التعاون لبناء القاعدة",
    targetStep: 3,
    polygon: "0,572 756,572 756,868 0,868",
    focusViewBox: "0 568 756 304",
    activeForSteps: [3],
  },
  {
    id: 5,
    label: "المشهد 5: عبور الكوبري وتحدي البلورات",
    targetStep: 4,
    polygon: "0,872 756,872 756,1344 0,1344",
    focusViewBox: "0 868 756 476",
    activeForSteps: [4],
  },
];

const CRYSTAL_PANELS: readonly PanelMeta[] = [
  {
    id: 1,
    label: "المشهد 1: دخول أدهم ورشة النور",
    targetStep: 0,
    polygon: "0,0 756,0 756,280 0,360",
    focusViewBox: "0 0 756 360",
    activeForSteps: [0],
  },
  {
    id: 2,
    label: "المشهد 2: الروبوت يطلب المساعدة",
    targetStep: 1,
    polygon: "392,284 756,280 756,672 426,612",
    focusViewBox: "388 278 368 396",
    activeForSteps: [1],
  },
  {
    id: 3,
    label: "المشهد 3: إزاي أساعدك؟",
    targetStep: 2,
    polygon: "416,618 756,676 756,1046 386,988",
    focusViewBox: "384 614 372 434",
    activeForSteps: [2],
  },
  {
    id: 4,
    label: "المشهد 4: تركيب القاعدة العريضة سوا",
    targetStep: 3,
    polygon: "0,708 412,664 386,988 0,1042",
    focusViewBox: "0 660 416 384",
    activeForSteps: [3],
  },
  {
    id: 5,
    label: "المشهد 5: الجسر البلوري المكتمل",
    targetStep: 4,
    polygon: "0,1042 756,1042 756,1344 0,1344",
    focusViewBox: "0 1038 756 306",
    activeForSteps: [4],
  },
];

const STEP_LABELS = ["بداية القصة", "اكتشاف الكوبري", "إزاي أساعدك؟", "تعاون وبناء", "عبور للمرصد"] as const;
const ROBOT_MOODS = [
  "🤖 قلقان",
  "🤖 محتاج مساعدة",
  "🤖 مستني اختيارك",
  "🤖 مبسوط بالتعاون",
  "🤖 فرحان بالعبور!",
] as const;

export default function LightWorkshopComicStage({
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
  const [edition, setEdition] = useState<Edition>("workshop");
  const [viewMode, setViewMode] = useState<"comic" | "focus">("comic");
  const [imageFailed, setImageFailed] = useState(false);

  const panels = edition === "workshop" ? WORKSHOP_PANELS : CRYSTAL_PANELS;
  const artwork = edition === "workshop" ? LIGHT_WORKSHOP_STEEL_ART : LIGHT_WORKSHOP_CRYSTAL_ART;
  const activePanel = panels.find((p) => p.activeForSteps.includes(step)) ?? panels[0];
  const viewBox = viewMode === "focus" ? activePanel.focusViewBox : "0 0 756 1344";

  const activateOnKey = (fn: () => void) => (event: KeyboardEvent<SVGGraphicsElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fn();
    }
  };

  return (
    <section
      className={`lw-shell${edition === "crystal" ? " lw-shell--crystal" : ""}`}
      dir="rtl"
      aria-label={title}
      data-stage="light-workshop-comic"
    >
      <header className="lw-topbar">
        <div className="lw-topbar__group">
          <button type="button" className="lw-ctrl-btn" onClick={onBackToPortals}>
            ← البوابات
          </button>
          <button type="button" className="lw-ctrl-btn" onClick={onSwitchToComic}>
            عرض النص الكلاسيكي
          </button>
          <button
            type="button"
            className={`lw-ctrl-btn${viewMode === "focus" ? " lw-ctrl-btn--active" : ""}`}
            aria-pressed={viewMode === "focus"}
            onClick={() => setViewMode((m) => (m === "comic" ? "focus" : "comic"))}
          >
            {viewMode === "focus" ? "صفحة الكوميك" : "تكبير المشهد"}
          </button>
        </div>

        <div className="lw-topbar__group">
          {!previewOnly && (
            <button
              type="button"
              className="lw-ctrl-btn lw-ctrl-btn--icon"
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
              className="lw-ctrl-btn lw-ctrl-btn--icon"
              aria-pressed={narratorEnabled}
              aria-label={narratorEnabled ? "إيقاف الراوي" : "تشغيل الراوي"}
              onClick={onToggleNarrator}
            >
              {narratorEnabled ? "♪" : "✕"}
            </button>
          )}
        </div>
      </header>

      <div className="lw-edition-bar" role="group" aria-label="اختر نسخة الكوميك">
        <button
          type="button"
          className="lw-edition-btn"
          aria-pressed={edition === "workshop"}
          onClick={() => {
            setImageFailed(false);
            setEdition("workshop");
          }}
        >
          نسخة ورشة النور والمرصد
        </button>
        <button
          type="button"
          className="lw-edition-btn"
          aria-pressed={edition === "crystal"}
          onClick={() => {
            setImageFailed(false);
            setEdition("crystal");
          }}
        >
          نسخة الجسر البلوري المضيء
        </button>
      </div>

      <div className="lw-stage">
        <div className="lw-canvas-wrap">
          {imageFailed ? (
            <div style={{ padding: 24, textAlign: "center" }}>
              <strong>ورشة النور · مكارم الأخلاق</strong>
              <p>{currentText}</p>
            </div>
          ) : (
            <svg
              className="lw-svg"
              viewBox={viewBox}
              preserveAspectRatio="xMidYMid meet"
              role="group"
              aria-label="صفحة كوميك ورشة النور التفاعلية"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="lwPanelGlow" x="-12%" y="-12%" width="124%" height="124%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <image
                href={artwork}
                x="0"
                y="0"
                width="756"
                height="1344"
                onError={() => setImageFailed(true)}
              />

              {viewMode === "comic" &&
                panels.map((panel) => {
                  const isActive = panel.activeForSteps.includes(step);
                  return (
                    <g
                      key={panel.id}
                      className={`lw-panel-hotspot${isActive ? " lw-panel-active" : ""}`}
                      role="button"
                      tabIndex={0}
                      aria-label={panel.label}
                      aria-pressed={isActive}
                      onClick={() => onJumpToStep(panel.targetStep)}
                      onKeyDown={activateOnKey(() => onJumpToStep(panel.targetStep))}
                    >
                      <polygon className="lw-panel-dim" points={panel.polygon} />
                      <polygon className="lw-panel-border" points={panel.polygon} />
                    </g>
                  );
                })}

              {step >= 3 && (
                <g aria-hidden="true">
                  <circle className="lw-spark" cx="195" cy="1120" r="6" fill="#67e8f9" />
                  <circle className="lw-spark" cx="380" cy="1090" r="7" fill="#fde047" style={{ animationDelay: "0.7s" }} />
                  <circle className="lw-spark" cx="565" cy="1135" r="6" fill="#c084fc" style={{ animationDelay: "1.4s" }} />
                </g>
              )}
            </svg>
          )}
        </div>

        <article className="lw-story-card" aria-label="حوار قصة ورشة النور">
          <div className="lw-story-card__head">
            <span className="lw-step-tag">
              0{step + 1} / 05 · {STEP_LABELS[step] ?? title}
            </span>
            <span className="lw-robot-mood" aria-live="polite">
              {ROBOT_MOODS[step] ?? ROBOT_MOODS[0]}
            </span>
          </div>

          <p className="lw-story-text" aria-live="polite">
            {step === 3 && choice !== null ? `${choices[choice]?.label ?? ""} · ${currentText}` : currentText}
          </p>

          {step === 2 ? (
            <div className="lw-choice-grid">
              {choices.map((item, idx) => (
                <button
                  key={item.label}
                  type="button"
                  className="lw-btn lw-btn--choice"
                  onClick={() => onChoose(idx)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="lw-nav-row">
              <button type="button" className="lw-btn lw-btn--ghost" onClick={onPrevious}>
                {step === 0 ? "← البوابات" : "← السابق"}
              </button>
              {step < 4 ? (
                <button type="button" className="lw-btn lw-btn--primary" onClick={onNext}>
                  التالي →
                </button>
              ) : (
                <button type="button" className="lw-btn lw-btn--play" onClick={onPlayGame}>
                  ▶ ركّب الجسر الآن
                </button>
              )}
            </div>
          )}

          <div className="lw-audio-row">
            {narratorAvailable && (
              <>
                <button type="button" className="lw-mini-btn" onClick={onReplay}>
                  ↻ اسمع تاني
                </button>
                {(narratorStatus === "speaking" || narratorStatus === "paused") && (
                  <button type="button" className="lw-mini-btn" onClick={onPauseOrResume}>
                    {narratorStatus === "paused" ? "▶ كمّل" : "Ⅱ وقف"}
                  </button>
                )}
                {(narratorStatus === "loading" || narratorStatus === "speaking") && (
                  <button type="button" className="lw-mini-btn" onClick={onStop}>
                    ■ إيقاف
                  </button>
                )}
              </>
            )}
            <button type="button" className="lw-mini-btn" onClick={onSpeakTip}>
              💡 رسالة القصة
            </button>
            {step === 4 && (
              <button type="button" className="lw-mini-btn" onClick={onRestart}>
                ↺ من الأول
              </button>
            )}
            <span className="lw-narrator-state" role="status" aria-live="polite">
              {narratorStatus === "loading"
                ? "بيحضّر الصوت..."
                : narratorStatus === "speaking"
                  ? "بيحكي الآن"
                  : narratorStatus === "paused"
                    ? "موقوف"
                    : "المس أي مشهد"}
            </span>
          </div>
        </article>
      </div>

      {narratorAvailable && (
        <div className="lw-voices" role="group" aria-label="اختيار صوت الراوي">
          {voiceOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`lw-ctrl-btn${narratorVoice === option.id ? " lw-ctrl-btn--active" : ""}`}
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
