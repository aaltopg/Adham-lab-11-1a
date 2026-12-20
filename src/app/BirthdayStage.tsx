import { useState } from "react";

const TOTAL_SPARKS = 11;
const BIRTHDAY_STAGE_IMAGE = "/assets/aistudio/image_8c4bda1f.png";

// Carefully placed around the 9:16 composition so the banner, 11 emblem,
// and both Dad and Adham stay completely unobstructed.
const sparkPositions = [
  [50, 11], [14, 14], [86, 15],
  [11, 41], [22, 48], [76, 48], [89, 41],
  [12, 66], [86, 66], [24, 82], [78, 81],
] as const;

function loadCollected(): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const stored: unknown = JSON.parse(localStorage.getItem("adham-birthday-11-sparks") ?? "[]");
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
      localStorage.setItem("adham-birthday-11-sparks", JSON.stringify([...next].sort((a, b) => a - b)));
    } catch {
      /* Progress is still playable when storage is unavailable. */
    }
  };

  const reset = () => {
    setCollected(new Set());
    setStarted(true);
    try {
      localStorage.removeItem("adham-birthday-11-sparks");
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
          <span className="eyebrow">ADHAM LAB 11 · SPECIAL STAGE</span>
          <h1 id="birthday-stage-title">مهمة عيد الميلاد: اجمع شرارات 11</h1>
          <p>اضغط على الشرارات المضيئة الـ 11 في كل أركان المعمل لتفتح مفاجأة أدهم.</p>
        </div>
        <div className="birthday-stage__score" role="status" aria-live="polite">
          <strong dir="ltr">{collected.size} / {TOTAL_SPARKS}</strong>
          <span>شرارة مجمّعة</span>
        </div>
      </header>

      <div
        className={`birthday-stage__scene${complete ? " is-complete" : ""}`}
        aria-label="مشهد معمل أدهم في عيد ميلاده الحادي عشر بنسبة 9 إلى 16"
      >
        {imageFailed ? (
          <div className="birthday-stage__bg-fallback" role="img" aria-label="ADHAM LAB 11 Birthday Stage">
            <span>ADHAM LAB 11</span>
            <small>Happy 11th Birthday, Adham</small>
          </div>
        ) : (
          <img
            className="birthday-stage__bg"
            src={BIRTHDAY_STAGE_IMAGE}
            alt="ADHAM LAB 11 — Happy 11th Birthday Stage"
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
            <span aria-hidden="true">✦ 11 ✦</span>
            <h2>فتحت مفاجأة عيد الميلاد!</h2>
            <p>كل سنة وإنت طيب يا أدهم. مغامرتك الجاية بدأت من هنا.</p>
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
