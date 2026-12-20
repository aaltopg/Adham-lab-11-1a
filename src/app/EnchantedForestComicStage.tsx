import { useEffect, useState } from "react";
import type { NarratorVoice } from "./useNarrator";
import "./enchanted-forest-comic.css";

export const FOREST_COVER_ART =
  "/assets/aistudio/Meta_AI_934327292_1856795135608224_1445892233824637319_n_20261220_234530_fed07c72.webp";
export const FOREST_COMIC_PAGE_1 =
  "/assets/aistudio/Meta_AI_932420027_1198606529353879_4063209570223273342_n_20261220_234749_fab0ee69.webp";
export const FOREST_COMIC_PAGE_2 =
  "/assets/aistudio/Meta_AI_933671277_1131620846544700_8825061779383328678_n_20261220_234416_c4a58bfa.webp";
export const FOREST_BOARD_ART =
  "/assets/aistudio/Meta_AI_933524428_1884276336257622_2067866935886763056_n_20261220_234917_4ac7eb8b.webp";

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
  "في يوم مشمس، قرر أدهم وأصدقاؤه الذهاب لاستكشاف الغابة السحرية التي طالما سمعوا عنها. كانت الأشجار هناك ضخمة، وأوراقها تتلألأ بألوان زاهية. بينما كانوا يتجولون، سمعوا صوتًا غريبًا يأتي من خلف شجرة كبيرة. اقتربوا بحذر ليكتشفوا أن هناك طائرًا ملونًا يتحدث! قال لهم الطائر: \"أنا حارس الغابة، وقد فقدت شيئًا مهمًا. أحتاج مساعدتكم لاستعادة جواهر سحرية مسروقة من قبل ساحر شرير.\" اتفق أدهم وأصدقاؤه على مساعدته، وبدأوا مغامرتهم المثيرة.",
  "تتبعوا آثار الساحر عبر الغابة، واجهوا تحديات صعبة، مثل عبور نهر متدفق وحل الألغاز التي وضعتها المخلوقات السحرية. بعد ساعات من البحث، وجدوا الكهف الذي كان الساحر يختبئ فيه. بفضل شجاعتهم وذكائهم، تمكنوا من استعادة الجواهر وإعادتها إلى الطائر. شكرهم الطائر ومنحهم كل واحد منهم جوهرة سحرية كهدية. وعادوا إلى قريتهم مع ذكريات لا تُنسى.",
] as const;

const STEP_LABELS = [
  "الغابة السحرية",
  "حارس الغابة",
  "مواجهة التحديات",
  "عبور النهر والألغاز",
  "الكهف والجواهر",
] as const;

export default function EnchantedForestComicStage({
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
    step === 0 ? "cover" : step <= 3 ? "page1" : "page2",
  );
  const [toast, setToast] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [showFullStory, setShowFullStory] = useState(false);

  useEffect(() => {
    setActivePage(step === 0 ? "cover" : step <= 3 ? "page1" : "page2");
  }, [step]);

  useEffect(() => {
    setImageFailed(false);
  }, [activePage]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const currentArt =
    activePage === "cover"
      ? FOREST_COVER_ART
      : activePage === "page1"
        ? FOREST_COMIC_PAGE_1
        : FOREST_COMIC_PAGE_2;

  const currentAlt =
    activePage === "cover"
      ? "غلاف قصة مغامرة في الغابة السحرية — أدهم والطائر الحارس أمام بوابة الغابة الخامسة"
      : activePage === "page1"
        ? "مشاهد قصة الغابة السحرية: استكشاف الأشجار، لقاء الطائر الحارس، عبور النهر وحل لغز الحجارة"
        : "نهاية قصة الغابة السحرية: استعادة الجواهر السحرية أمام الكهف مع أدهم وأصدقائه ومخلوقات الغابة";

  const speakerLabel =
    step === 0
      ? "أدهم وأصدقاؤه"
      : step === 1
        ? "حارس الغابة"
        : step === 2
          ? "اختيار الطريق"
          : step === 3
            ? choices[choice ?? 0]?.label ?? "رحلة البحث"
            : "العودة بالجواهر";

  return (
    <section
      className="efc-shell"
      dir="rtl"
      aria-label={title}
      data-stage="enchanted-forest-comic"
    >
      <header className="efc-topbar">
        <div className="efc-topbar__group">
          <button type="button" className="efc-ctrl-btn" onClick={onBackToPortals}>
            ← البوابات
          </button>
          <button type="button" className="efc-ctrl-btn" onClick={onSwitchToComic}>
            العرض المبسط
          </button>
          <button
            type="button"
            className="efc-ctrl-btn efc-ctrl-btn--play"
            onClick={onPlayGame}
          >
            تحدي الجواهر
          </button>
        </div>

        <div className="efc-topbar__group">
          {!previewOnly && (
            <button
              type="button"
              className="efc-ctrl-btn efc-ctrl-btn--icon"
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
              className="efc-ctrl-btn efc-ctrl-btn--icon"
              aria-pressed={narratorEnabled}
              aria-label={narratorEnabled ? "إيقاف الراوي" : "تشغيل الراوي"}
              onClick={onToggleNarrator}
            >
              {narratorEnabled ? "♪" : "✕"}
            </button>
          )}
        </div>
      </header>

      <div className="efc-page-tabs" role="tablist" aria-label="صفحات قصة الغابة السحرية">
        {(
          [
            { id: "cover", label: "الغلاف · البوابة 5" },
            { id: "page1", label: "الصفحة 1 · الغابة والنهر" },
            { id: "page2", label: "الصفحة 2 · الكهف والجواهر" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activePage === tab.id}
            className={`efc-tab${activePage === tab.id ? " efc-tab--active" : ""}`}
            onClick={() => setActivePage(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="efc-stage">
        <div className="efc-art-frame">
          {imageFailed ? (
            <div className="efc-fallback" role="img" aria-label={currentAlt}>
              <strong>مغامرة في الغابة السحرية · GATE 5</strong>
              <p>{currentText}</p>
            </div>
          ) : (
            <img
              src={currentArt}
              alt={currentAlt}
              className="efc-comic-image"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          )}

          <button
            type="button"
            className="efc-tip-btn"
            onClick={() => {
              setToast(tipText);
              onSpeakTip();
            }}
          >
            سرّ حارس الغابة
          </button>

          {toast && (
            <div className="efc-toast" role="status" aria-live="polite">
              {toast}
            </div>
          )}
        </div>

        <article className="efc-story-card" aria-label="حوار قصة مغامرة في الغابة السحرية">
          <div className="efc-step-dots" role="tablist" aria-label="خطوات الحكاية">
            {STEP_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={step === idx}
                aria-label={`${idx + 1}: ${label}`}
                className={`efc-dot${step === idx ? " is-current" : idx < step ? " is-done" : ""}`}
                onClick={() => onJumpToStep(idx)}
              />
            ))}
          </div>

          <div className="efc-story-head">
            <span className="efc-step-tag">
              0{step + 1} / 05 · {STEP_LABELS[step] ?? title}
            </span>
            <span className="efc-speaker">{speakerLabel}</span>
          </div>

          <p className="efc-story-text" aria-live="polite">
            {currentText}
          </p>

          <div className="efc-actions">
            {step === 2 ? (
              <div className="efc-choice-grid">
                {choices.map((item, idx) => (
                  <button
                    key={item.label}
                    type="button"
                    className="efc-btn efc-btn--choice"
                    onClick={() => onChoose(idx)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="efc-nav-row">
                <button type="button" className="efc-btn efc-btn--ghost" onClick={onPrevious}>
                  {step === 0 ? "← البوابات" : "← السابق"}
                </button>
                {step < 4 ? (
                  <button type="button" className="efc-btn efc-btn--primary" onClick={onNext}>
                    التالي →
                  </button>
                ) : (
                  <button type="button" className="efc-btn efc-btn--play" onClick={onPlayGame}>
                    ابدأ تحدي استعادة الجواهر
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className="efc-mini-btn"
              aria-expanded={showFullStory}
              onClick={() => setShowFullStory((prev) => !prev)}
            >
              {showFullStory ? "إخفاء نص القصة الكامل" : "قراءة القصة كاملة"}
            </button>

            {showFullStory && (
              <div className="efc-full-story" role="region" aria-label="نص قصة مغامرة في الغابة السحرية كاملًا">
                <strong>مغامرة في الغابة السحرية</strong>
                {FULL_STORY_TEXT.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            )}

            {step === 4 && (
              <button type="button" className="efc-mini-btn" onClick={onRestart}>
                ↺ إعادة قراءة القصة
              </button>
            )}

            {narratorAvailable && (
              <div className="efc-audio-row">
                <button type="button" className="efc-mini-btn" onClick={onReplay}>
                  ↻ اسمع تاني
                </button>
                {(narratorStatus === "speaking" || narratorStatus === "paused") && (
                  <button type="button" className="efc-mini-btn" onClick={onPauseOrResume}>
                    {narratorStatus === "paused" ? "▶ كمّل" : "Ⅱ وقف مؤقت"}
                  </button>
                )}
                {(narratorStatus === "loading" || narratorStatus === "speaking") && (
                  <button type="button" className="efc-mini-btn" onClick={onStop}>
                    ■ إيقاف
                  </button>
                )}
                <span className="efc-narrator-state" role="status" aria-live="polite">
                  {narratorStatus === "loading"
                    ? "بيحضّر الصوت..."
                    : narratorStatus === "speaking"
                      ? "بيحكي بالمصري"
                      : narratorStatus === "paused"
                        ? "موقوف مؤقت"
                        : "اضغط على سرّ حارس الغابة"}
                </span>
              </div>
            )}
          </div>
        </article>
      </div>

      {narratorAvailable && (
        <div className="efc-voices" role="group" aria-label="اختيار صوت الراوي">
          {voiceOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`efc-ctrl-btn${narratorVoice === option.id ? " efc-ctrl-btn--active" : ""}`}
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
