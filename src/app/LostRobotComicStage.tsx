import { useEffect, useState } from "react";
import type { NarratorVoice } from "./useNarrator";
import "./lost-robot-comic.css";

export const LOST_ROBOT_COVER_ART =
  "/assets/aistudio/Meta_AI_938446604_1736504401148517_8259272878692196472_n_20261220_235035_e8892094.webp";
export const LOST_ROBOT_COMIC_PAGE_1 =
  "/assets/aistudio/Meta_AI_936119171_1728014492146938_5740331438714637788_n_20261221_000014_3183f80d.webp";
export const LOST_ROBOT_COMIC_PAGE_2 =
  "/assets/aistudio/Meta_AI_932719259_1944755996894741_3952152385229216669_n_20261220_235445_f49e98c9.webp";
export const LOST_ROBOT_BOARD_ART =
  "/assets/aistudio/Meta_AI_932420405_1747761007361086_1840276720985698535_n_20261220_235223_24b62b3d.webp";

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
  onJumpToStep: (step: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onChoose: (index: number) => void;
  onRestart: () => void;
  onPlayGame: () => void;
};

type StoryPage = "cover" | "page1" | "page2";

const FULL_STORY_TEXT = [
  "في مختبر أدهم، كان يعمل على تصميم روبوت صغير لمساعدته في تجاربه العلمية. بعد أسابيع من العمل، نجح أخيرًا في بناء الروبوت الذي أطلق عليه اسم \"روبوتي\". لكن المفاجأة كانت عندما قرر الروبوت الهروب من المختبر! أدرك أدهم أنه يجب عليه استعادته قبل أن يتسبب في فوضى في المدينة.",
  "انطلق أدهم مع أصدقائه في رحلة للبحث عن الروبوت. أثناء تجوالهم في الشوارع، وجدوا الروبوت وهو يساعد الأطفال في اللعب. ومع ذلك، كان هناك بعض الفوضى حيث كان الروبوت يحاول تنظيم لعبة كرة القدم. قرر أدهم وأصدقاؤه التدخل، وشرحوا للروبوت أنه يجب عليه العودة إلى المختبر. بعد بعض المحاولات، نجحوا في إقناع الروبوت بالعودة، وتعلموا أهمية التحكم في التكنولوجيا.",
] as const;

const STEP_LABELS = [
  "في مختبر أدهم",
  "هروب روبوتي",
  "رحلة البحث",
  "فوضى كرة القدم",
  "العودة والدرس المستفاد",
] as const;

export default function LostRobotComicStage({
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
  onJumpToStep,
  onPrevious,
  onNext,
  onChoose,
  onRestart,
  onPlayGame,
}: Props) {
  const [activePage, setActivePage] = useState<StoryPage>(
    step === 0 ? "cover" : step <= 2 ? "page1" : "page2",
  );
  const [toast, setToast] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [showFullStory, setShowFullStory] = useState(false);

  useEffect(() => {
    setActivePage(step === 0 ? "cover" : step <= 2 ? "page1" : "page2");
  }, [step]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const currentArt =
    activePage === "cover"
      ? LOST_ROBOT_COVER_ART
      : activePage === "page1"
        ? LOST_ROBOT_COMIC_PAGE_1
        : LOST_ROBOT_COMIC_PAGE_2;

  const currentAlt =
    activePage === "cover"
      ? "غلاف قصة الروبوت المفقود — أدهم يحمل جهاز التتبع بجانب البوابة وروبوتي"
      : activePage === "page1"
        ? "الصفحة الأولى من قصة الروبوت المفقود: هروب روبوتي من المختبر إلى المدينة"
        : "الصفحة الثانية من قصة الروبوت المفقود: العثور على روبوتي يلعب بالكرة في حديقة المدينة";

  const speakerLabel =
    step === 0
      ? "مختبر أدهم · روبوتي"
      : step === 1
        ? "هروب مفاجئ!"
        : step === 2
          ? "أدهم وأصدقاؤه"
          : step === 3
            ? choices[choice ?? 0]?.label ?? "شوارع المدينة"
            : "العودة للمختبر";

  return (
    <section
      className="lrc-shell"
      dir="rtl"
      aria-label={title}
      data-stage="lost-robot-comic"
    >
      <header className="lrc-topbar">
        <div className="lrc-topbar__group">
          <button type="button" className="lrc-ctrl-btn" onClick={onBackToPortals}>
            ← البوابات
          </button>
          <button type="button" className="lrc-ctrl-btn" onClick={onSwitchToComic}>
            العرض المبسط
          </button>
          <button
            type="button"
            className="lrc-ctrl-btn lrc-ctrl-btn--play"
            onClick={onPlayGame}
          >
            التحدي اللوحي
          </button>
        </div>

        <div className="lrc-topbar__group">
          {!previewOnly && (
            <button
              type="button"
              className="lrc-ctrl-btn lrc-ctrl-btn--icon"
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
              className="lrc-ctrl-btn lrc-ctrl-btn--icon"
              aria-pressed={narratorEnabled}
              aria-label={narratorEnabled ? "إيقاف الراوي" : "تشغيل الراوي"}
              onClick={onToggleNarrator}
            >
              {narratorEnabled ? "♪" : "✕"}
            </button>
          )}
        </div>
      </header>

      <div className="lrc-page-tabs" role="tablist" aria-label="صفحات قصة الروبوت المفقود">
        {(
          [
            { id: "cover", label: "الغلاف" },
            { id: "page1", label: "الصفحة 1 · الهروب" },
            { id: "page2", label: "الصفحة 2 · الحديقة" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activePage === tab.id}
            className={`lrc-tab${activePage === tab.id ? " lrc-tab--active" : ""}`}
            onClick={() => setActivePage(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="lrc-stage">
        <div className="lrc-art-frame">
          {imageFailed ? (
            <div className="lrc-fallback" role="img" aria-label={currentAlt}>
              <strong>الروبوت المفقود · ROBOTI GATE</strong>
              <p>{currentText}</p>
            </div>
          ) : (
            <img
              src={currentArt}
              alt={currentAlt}
              className="lrc-comic-image"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          )}

          <button
            type="button"
            className="lrc-tip-btn"
            onClick={() => {
              setToast(tipText);
              onSpeakTip();
            }}
          >
            📡 سرّ التتبع
          </button>

          {toast && (
            <div className="lrc-toast" role="status" aria-live="polite">
              {toast}
            </div>
          )}
        </div>

        <article className="lrc-story-card" aria-label="حوار قصة الروبوت المفقود">
          <div className="lrc-step-dots" role="tablist" aria-label="خطوات الحكاية">
            {STEP_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={step === idx}
                aria-label={`${idx + 1}: ${label}`}
                className={`lrc-dot${step === idx ? " is-current" : idx < step ? " is-done" : ""}`}
                onClick={() => onJumpToStep(idx)}
              />
            ))}
          </div>

          <div className="lrc-story-head">
            <span className="lrc-step-tag">
              0{step + 1} / 05 · {STEP_LABELS[step] ?? title}
            </span>
            <span className="lrc-speaker">{speakerLabel}</span>
          </div>

          <p className="lrc-story-text" aria-live="polite">
            {currentText}
          </p>

          <div className="lrc-actions">
            {step === 2 ? (
              <div className="lrc-choice-grid">
                {choices.map((item, idx) => (
                  <button
                    key={item.label}
                    type="button"
                    className="lrc-btn lrc-btn--choice"
                    onClick={() => onChoose(idx)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="lrc-nav-row">
                <button type="button" className="lrc-btn lrc-btn--ghost" onClick={onPrevious}>
                  {step === 0 ? "← البوابات" : "← السابق"}
                </button>
                {step < 4 ? (
                  <button type="button" className="lrc-btn lrc-btn--primary" onClick={onNext}>
                    التالي →
                  </button>
                ) : (
                  <button type="button" className="lrc-btn lrc-btn--play" onClick={onPlayGame}>
                    ▶ ابدأ تحدي استعادة روبوتي
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className="lrc-mini-btn"
              aria-expanded={showFullStory}
              onClick={() => setShowFullStory((prev) => !prev)}
            >
              {showFullStory ? "إخفاء نص القصة الكامل" : "📖 قراءة القصة كاملة"}
            </button>

            {showFullStory && (
              <div className="lrc-full-story" role="region" aria-label="نص قصة الروبوت المفقود كاملًا">
                <strong>الروبوت المفقود</strong>
                {FULL_STORY_TEXT.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            )}

            {step === 4 && (
              <button type="button" className="lrc-mini-btn" onClick={onRestart}>
                ↺ إعادة قراءة القصة
              </button>
            )}

            {narratorAvailable && (
              <div className="lrc-audio-row">
                <button type="button" className="lrc-mini-btn" onClick={onReplay}>
                  ↻ اسمع تاني
                </button>
                {(narratorStatus === "speaking" || narratorStatus === "paused") && (
                  <button type="button" className="lrc-mini-btn" onClick={onPauseOrResume}>
                    {narratorStatus === "paused" ? "▶ كمّل" : "Ⅱ وقف مؤقت"}
                  </button>
                )}
                {(narratorStatus === "loading" || narratorStatus === "speaking") && (
                  <button type="button" className="lrc-mini-btn" onClick={onStop}>
                    ■ إيقاف
                  </button>
                )}
                <span className="lrc-narrator-state" role="status" aria-live="polite">
                  {narratorStatus === "loading"
                    ? "بيحضّر الصوت..."
                    : narratorStatus === "speaking"
                      ? "بيحكي بالمصري"
                      : narratorStatus === "paused"
                        ? "موقوف مؤقت"
                        : "اضغط على سرّ التتبع"}
                </span>
              </div>
            )}
          </div>
        </article>
      </div>

      {narratorAvailable && (
        <div className="lrc-voices" role="group" aria-label="اختيار صوت الراوي">
          {voiceOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`lrc-ctrl-btn${narratorVoice === option.id ? " lrc-ctrl-btn--active" : ""}`}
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
