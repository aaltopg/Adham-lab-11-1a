import { useState } from "react";

const TOTAL_SPARKS = 10;
const CELEBRATION_STAGE_IMAGE = "/assets/aistudio/image_8c4bda1f.png";

// Spark positions are spaced across the 9:16 scene without covering its key art.
const sparkPositions = [
  [50, 11], [14, 14], [86, 15],
  [11, 41], [22, 48], [76, 48], [89, 41],
  [12, 66], [86, 66], [24, 82],
] as const;

function loadCollected(): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const stored: unknown = JSON.parse(localStorage.getItem("lab-celebration-sparks") ?? "[]");
    return new Set(
      Array.isArray(stored)
        ? stored.filter((value): value is number => Number.isInteger(value) && value >= 0 && value < TOTAL_SPARKS)
        : [],
    );
  } catch {
    return new Set();
  }
}

export default function BirthdayStage({ onBack }: { onBack: () => void }) {
  const [collected, setCollected] = useState<Set<number>>(loadCollected);
  const [started, setStarted] = useState<boolean>(() => loadCollected().size > 0);
  const [imageFailed, setImageFailed] = useState<boolean>(false);
  const complete = collected.size === TOTAL_SPARKS;

  const collect = (index: number) => {
    if (collected.has(index)) return;
    if (!started) setStarted(true);
    const next = new Set(collected).add(index);
    setCollected(next);
    try {
      localStorage.setItem("lab-celebration-sparks", JSON.stringify([...next].sort((a, b) => a - b)));
    } catch {
      /* Progress is still playable when storage is unavailable. */
    }
  };

  const reset = () => {
    setCollected(new Set());
    setStarted(true);
    try {
      localStorage.removeItem("lab-celebration-sparks");
    } catch {
      /* Reset remains available without storage. */
    }
  };

  return (
    <section className="birthday-stage" dir="rtl" aria-labelledby="birthday-stage-title">
      <header className="birthday-stage__header">
        <button type="button" className="birthday-stage__back" onClick={onBack}>
          ← العودة للمعمل
        </button>
        <div>
          <span className="eyebrow">SPECIAL STAGE</span>
          <h1 id="birthday-stage-title">مهمة الاحتفال: اجمع الشرارات</h1>
          <p>اضغط على الشرارات المضيئة في أركان المعمل لفتح مفاجأة.</p>
        </div>
        <div className="birthday-stage__score" role="status" aria-live="polite">
          <strong dir="ltr">{collected.size} / {TOTAL_SPARKS}</strong>
          <span>شرارة مجمّعة</span>
        </div>
      </header>

      <div
        className={`birthday-stage__scene${complete ? " is-complete" : ""}`}
        aria-label="مشهد احتفالي في المعمل بنسبة 9 إلى 16"
      >
        {imageFailed ? (
          <div className="birthday-stage__bg-fallback" role="img" aria-label="Special Celebration Stage">
            <span>LAB STAGE</span>
            <small>A new adventure starts here</small>
          </div>
        ) : (
          <img
            className="birthday-stage__bg"
            src={CELEBRATION_STAGE_IMAGE}
            alt="Special celebration scene in a futuristic lab"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
          />
        )}

        <div className="birthday-stage__scanlines" aria-hidden="true" />

        {sparkPositions.map(([left, top], index) => (
          <button
            type="button"
            key={index}
            className={`birthday-spark${collected.has(index) ? " is-collected" : ""}${!started ? " is-preview" : ""}`}
            style={{ left: `${left}%`, top: `${top}%` }}
            onClick={() => collect(index)}
            aria-label={collected.has(index) ? `الشرارة ${index + 1} مجمّعة` : `اجمع الشرارة ${index + 1}`}
            aria-pressed={collected.has(index)}
          >
            <span aria-hidden="true">✦</span>
          </button>
        ))}

        {complete && (
          <div className="birthday-stage__celebration" role="status">
            <span aria-hidden="true">✦</span>
            <h2>اكتمل التحدي!</h2>
            <p>مغامرة جديدة بدأت من هنا.</p>
          </div>
        )}

        <div className="birthday-stage__hud">
          {!started && !complete && (
            <button
              type="button"
              className="birthday-play-btn"
              aria-label="ابدأ المغامرة"
              onClick={() => setStarted(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 5.5L18.5 12L7 18.5V5.5Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              <span>ابدأ اللعب</span>
            </button>
          )}
          {started && !complete && (
            <p className="birthday-stage__hud-hint" role="status" aria-live="polite">
              ابحث عن الشرارات المضيئة واضغط عليها ({TOTAL_SPARKS - collected.size} متبقية)
            </p>
          )}
        </div>
      </div>

      <footer className="birthday-stage__footer">
        <p>{complete ? "أحسنت! تقدر تعيد المرحلة أو ترجع لمعملك." : "ابحث عن الشرارات البنفسجية والسماوية في كل أركان المعمل."}</p>
        <button type="button" className="secondary-action" onClick={reset} disabled={collected.size === 0}>
          إعادة المرحلة
        </button>
      </footer>
    </section>
  );
}
