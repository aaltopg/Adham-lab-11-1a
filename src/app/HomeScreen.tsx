import { useEffect, useRef, useState } from "react";

const destinations = [
  { title: "مغامرة سوبر ماريو", english: "MUSHROOM ADVENTURE", description: "قابل ماريو واستكشف طريق البلورات معه." },
  { title: "النمر الناري", english: "FIRE TIGER", description: "اكتشف قوة أدهم وقت الغضب وتعلّم تهدئتها في ممر الرياح." },
  { title: "مكارم الأخلاق", english: "KINDNESS WORKSHOP", description: "ساعد الروبوت الصغير في بناء الجسر وتحدي الذاكرة." },
  { title: "رسالة الأهل", english: "FAMILY MESSAGE", description: "افتح رسالة بابا وماما في أي وقت." },
] as const;

function DestinationIcon({ index }: { index: number }) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {index === 0 && <><path d="M5 24q2-17 19-19 17 2 19 19-19 8-38 0zM17 28l-2 12q9 5 18 0l-2-12" /><circle cx="17" cy="15" r="3" /><circle cx="31" cy="18" r="3" /></>}
    {index === 1 && <><path d="M8 17l2-11 10 7q4-2 8 0l10-7 2 11q2 17-16 25Q6 34 8 17zM12 21l8 4m16-4-8 4M20 32l4 4 4-4M24 15v7" /></>}
    {index === 2 && <><rect x="8" y="13" width="32" height="23" rx="8" /><path d="M24 13V7m-8 29v5m16-5v5M4 23h4m32 0h4" /><circle cx="17" cy="23" r="2" /><circle cx="31" cy="23" r="2" /><path d="M19 30q5 4 10 0" /></>}
    {index === 3 && <><rect x="5" y="10" width="38" height="28" rx="4" /><path d="M7 13l17 13 17-13M7 35l12-10m22 10L29 25" /></>}
  </svg>;
}

export type HomeScreenProps = {
  hasCheckpoint: boolean;
  canOpenEnding?: boolean;
  soundEnabled: boolean;
  fullscreen: boolean;
  onSound: () => void;
  onFullscreen: () => void;
  onStart: () => void;
  onResume: () => void;
  onPortals: () => void;
  onGarage: () => void;
  onStudio: () => void;
  onBirthday: () => void;
  onVisualVault?: () => void;
  onLogicCore?: () => void;
  onGallery?: () => void;
  onChapter: (index: number) => void;
};

type HomeSnapshot = { knownBrands: number; bestGarageScore: number; dreamCar: string | null };
function readHomeSnapshot(): HomeSnapshot {
  try {
    const rawBrands: unknown = JSON.parse(localStorage.getItem("adham-garage-known-brands") ?? "[]");
    const knownBrands = Array.isArray(rawBrands) ? new Set(rawBrands.filter(item => ["chevrolet", "mitsubishi", "alfa", "kia", "daewoo"].includes(String(item)))).size : 0;
    const savedScore = Number(localStorage.getItem("adham-garage-best-score") ?? 0);
    const bestGarageScore = Number.isInteger(savedScore) && savedScore >= 0 && savedScore <= 5 ? savedScore : 0;
    const savedDream = localStorage.getItem("adham-dream-car");
    return { knownBrands, bestGarageScore, dreamCar: savedDream === "lanos" ? "شيفروليه لانوس" : savedDream === "lancer" ? "ميتسوبيشي لانسر بومة" : null };
  } catch { return { knownBrands: 0, bestGarageScore: 0, dreamCar: null }; }
}

export default function HomeScreen(props: HomeScreenProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState(readHomeSnapshot);
  const [portraitUnavailable, setPortraitUnavailable] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const chapterTrigger = useRef<HTMLButtonElement | null>(null);

  const closeChapterDialog = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.open && typeof dialog.close === "function") dialog.close();
    else {
      dialog.removeAttribute("open");
      setSelected(null);
      chapterTrigger.current?.focus();
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (selected === null || !dialog || dialog.open) return;
    try {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } catch {
      dialog.setAttribute("open", "");
    }
    const focusFrame = window.requestAnimationFrame(() => dialog.querySelector<HTMLButtonElement>(".story-action")?.focus());
    return () => window.cancelAnimationFrame(focusFrame);
  }, [selected]);

  useEffect(() => {
    const refreshLocalProgress = () => setSnapshot(readHomeSnapshot());
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || ["adham-garage-known-brands", "adham-garage-best-score", "adham-dream-car"].includes(event.key)) refreshLocalProgress();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refreshLocalProgress);
    window.addEventListener("pageshow", refreshLocalProgress);
    const onVisibility = () => { if (!document.hidden) refreshLocalProgress(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refreshLocalProgress);
      window.removeEventListener("pageshow", refreshLocalProgress);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <section className="home-screen" aria-label="القائمة الرئيسية">
    <div className="home-stage">
      <div className="home-toolbar">
        <div className="home-profile"><span className={`home-avatar${portraitUnavailable ? " home-avatar-fallback" : ""}`} aria-hidden="true">{portraitUnavailable ? "A11" : ""}</span><span><small>المستكشف</small><strong>أدهم · 11</strong></span></div>
        <div className="home-tools">
          <button type="button" className="home-tool" data-sound-toggle onClick={props.onSound} aria-label={props.soundEnabled ? "كتم الأصوات" : "تشغيل الأصوات"} aria-pressed={props.soundEnabled}>{props.soundEnabled ? "♪ الصوت" : "♪ صامت"}</button>
          <button type="button" className="home-tool" onClick={props.onFullscreen} aria-label={props.fullscreen ? "الخروج من ملء الشاشة" : "ملء الشاشة"} aria-pressed={props.fullscreen}>{props.fullscreen ? "↙ خروج" : "⛶ الشاشة"}</button>
        </div>
      </div>
      <div className="home-logo" dir="ltr">
        <h1><span>ADHAM</span><strong>LAB 11</strong></h1>
        <p>THE YOUNG CREATOR</p>
      </div>
      <div className="home-hero-wrap">
        {portraitUnavailable
          ? <div className="home-hero-fallback" role="img" aria-label="صورة أدهم غير متاحة؛ أهلاً بك في المغامرة">A11</div>
          : <img src="/assets/adham-home-portrait.png" alt="أدهم بملابس المستكشف من مرجع الشخصية" className="home-hero" onError={() => setPortraitUnavailable(true)} />}
      </div>
      <div className="home-play" dir="rtl">
        <button type="button" className="play-button" onClick={props.hasCheckpoint ? props.onResume : props.onPortals} aria-label={props.hasCheckpoint ? "استكمال المغامرة من آخر حفظ" : "بدء مغامرة جديدة"}>
          <span aria-hidden="true">▶</span> {props.hasCheckpoint ? "كمّل اللعب" : "ابدأ اللعب"}
        </button>
        {props.hasCheckpoint && <button type="button" className="home-new" onClick={props.onPortals}>مغامرة جديدة</button>}
      </div>
    </div>
    {(snapshot.knownBrands > 0 || snapshot.bestGarageScore > 0 || snapshot.dreamCar) && <aside className="home-achievements" dir="rtl" role="status" aria-live="polite" aria-atomic="true" aria-label="ملخص إنجازاتك المحفوظة على هذا الجهاز">
      <strong>إنجازاتك على هذا الجهاز</strong>
      {snapshot.knownBrands > 0 && <span>🚘 اكتشفت {snapshot.knownBrands} من 5 ماركات</span>}
      {snapshot.bestGarageScore > 0 && <span>🏅 أفضل تحدي: {snapshot.bestGarageScore} من 5</span>}
      {snapshot.dreamCar && <span>💙 عربية أحلامك: {snapshot.dreamCar}</span>}
    </aside>}
    <p className="home-navigation-hint" dir="rtl">{props.hasCheckpoint ? "لديك تقدم محفوظ. كمّل اللعب من الزر الرئيسي أو اختر فصلًا آخر." : "اختار فصلًا لاستكشاف حكايتك، أو ابدأ اللعب من الزر الرئيسي."}</p>
    <div className="home-activity-jump" dir="rtl"><a href="#home-activities">انتقل للجراج والاستوديو ↓</a></div>
    <nav className="home-destinations" dir="rtl" aria-label="فصول المغامرة">
      {destinations.map((destination, index) => <button type="button" key={destination.english} className={`destination destination-${index}`} aria-haspopup="dialog" aria-controls="chapter-dialog" aria-label={`الفصل ${index + 1}: ${destination.title}. ${destination.description}`} onClick={event => { chapterTrigger.current = event.currentTarget; setSelected(index); }}>
        <span className="destination-icon"><DestinationIcon index={index} /></span>
        <span className="destination-name"><strong>{destination.title}</strong><small>{destination.english}</small></span>
      </button>)}
    </nav>
    <section id="home-activities" className="home-extra-activities" dir="rtl" tabIndex={-1} aria-label="أنشطة أدهم">
      <button type="button" className="garage-entry" onClick={props.onGarage}>🚘 جراج أدهم · تحدي علامات العربيات</button>
      <button type="button" className="studio-entry" onClick={props.onStudio}>🎨 استوديو أدهم · رسم ومكعبات</button>
    </section>
    <dialog id="chapter-dialog" ref={dialogRef} className="chapter-dialog" dir="rtl" aria-labelledby="chapter-dialog-title" aria-describedby="chapter-dialog-description" onClose={() => { setSelected(null); chapterTrigger.current?.focus(); }} onClick={event => { if (event.target === dialogRef.current) closeChapterDialog(); }}>
      {selected !== null && <>
        <div className="dialog-icon"><DestinationIcon index={selected} /></div>
        <span className="eyebrow">الفصل {selected + 1}</span>
        <h2 id="chapter-dialog-title">{destinations[selected].title}</h2>
        <p id="chapter-dialog-description">{destinations[selected].description}</p>
        <div className="story-choices">
          <button type="button" className="story-action" onClick={() => { const chapter = selected; closeChapterDialog(); props.onChapter(chapter); }}>افتح الفصل</button>
          <button type="button" className="secondary-action" onClick={closeChapterDialog}>رجوع</button>
        </div>
      </>}
    </dialog>
  </section>;
}
