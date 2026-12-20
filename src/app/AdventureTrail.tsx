import "./adventure-trail.css";

function TrailIcon({ index, mission }: { index: number; mission: number }) {
  return <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    {index === 0 && <><path d="M5 21q1-15 15-16 14 1 15 16-15 6-30 0zM15 24l-2 10q7 4 14 0l-2-10" /><circle cx="15" cy="15" r="2" /><circle cx="26" cy="17" r="2" /></>}
    {index === 1 && (mission === 1 ? <path d="M21 4q5 8 2 13 8-3 11 8 1 10-14 11Q5 34 7 23q2-8 8-13-1 10 5 13 5-8 1-19z" />
      : <><path d="M6 30l10-18 7 12 5-8 7 14z" /><circle cx="27" cy="8" r="4" /></>)}
    {index === 2 && <path d="M20 4l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" />}
    {index === 3 && <><path d="M20 3l13 12-5 15-8 7-8-7-5-15zM7 15h26M14 15l6 22 6-22M14 15l6-12 6 12" /></>}
    {index === 4 && <><path d="M10 35V6m0 2q8-5 15 0t9 0v16q-4 5-9 0t-15 0" /><path d="M16 13l4 4 8-8" /></>}
  </svg>;
}

export default function AdventureTrail({ step, mission }: { step: number; mission: number }) {
  const labels = ["البداية", "الاستكشاف", "الاختيار", "النتيجة", "التحدّي"];
  const safeStep = Number.isInteger(step) ? Math.max(0, Math.min(labels.length - 1, step)) : 0;
  const safeMission = mission === 1 || mission === 2 ? mission : 0;
  return <ol className={`adventure-trail trail-${safeMission}`}
    style={{ listStyle: "none", margin: 0, padding: 0 }}
    aria-live="polite" aria-atomic="true"
    aria-label={`مسار القصة · الجزء ${safeStep + 1} من 5 · ${labels[safeStep]}`}>
    {labels.map((label, i) => <li key={label} className={`trail-stop ${i <= safeStep ? "visited" : ""} ${i === safeStep ? "current" : ""}`}
      aria-current={i === safeStep ? "step" : undefined} aria-label={`${label}، ${i < safeStep ? "مكتمل" : i === safeStep ? "الحالي" : "لاحق"}`}>
      <span><TrailIcon index={i} mission={safeMission} /></span><small>{label}</small>
    </li>)}
  </ol>;
}
