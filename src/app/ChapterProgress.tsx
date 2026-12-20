import type { AdventureScreen } from "../storage/progress";

const chapters = ["سوبر ماريو", "النمر الناري", "مكارم الأخلاق", "رسالة الأهل"];
const chapterForScreen: Record<AdventureScreen, number> = {
  story: 0,
  playing: 0,
  "mini-game": 0,
  "circuit-game": 0,
  "wind-intro": 1,
  "wind-game": 1,
  "bridge-intro": 2,
  "bridge-game": 2,
  "memory-game": 2,
  ending: 3,
};

export default function ChapterProgress({ screen }: { screen: "intro" | AdventureScreen }) {
  if (screen === "intro") return null;
  const chapterIndex = chapterForScreen[screen];
  const current = Number.isInteger(chapterIndex) && chapterIndex >= 0 && chapterIndex < chapters.length ? chapterIndex : 0;
  const names = ["مغامرة سوبر ماريو", "حكاية النمر الناري", "مكارم الأخلاق", "رسالة الأسرة"];
  const completed = screen === "ending";
  return <nav className="chapter-progress" dir="rtl" aria-label={`تقدم الفصول، الفصل ${current + 1} من ${chapters.length}`} aria-describedby="chapter-progress-summary">
    <p id="chapter-progress-summary" className="chapter-progress-summary" role="status" aria-live="polite">
      {completed ? "اكتملت المغامرة · وصلت لرسالة الأسرة" : `الفصل ${current + 1} من 4 · ${names[current]}`}
    </p>
    <ol aria-label="قائمة فصول المغامرة">
      {chapters.map((chapter, index) => <li key={chapter}
      className={!completed && index === current ? "current" : index < current || completed ? "visited" : ""}
        aria-current={index === current && !completed ? "step" : undefined}
        aria-label={`${chapter}، ${completed || index < current ? "مكتمل" : index === current ? "الفصل الحالي" : "لم يبدأ"}`}>
        <span aria-hidden="true">{completed || index < current ? "✓" : index + 1}</span>
        <strong>{chapter}</strong>
      </li>)}
    </ol>
  </nav>;
}
