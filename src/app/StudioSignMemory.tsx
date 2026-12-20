import { useEffect, useRef, useState } from "react";
import "./studio-sign-memory.css";

const colors = [
  { name: "سماوي", hex: "#42c7d8" }, { name: "أصفر", hex: "#f5d85a" },
  { name: "بنفسجي", hex: "#a77bea" }, { name: "أحمر", hex: "#ef5b5b" },
  { name: "برتقالي", hex: "#ffad45" }, { name: "أخضر", hex: "#70cf79" },
  { name: "أزرق", hex: "#5289ee" }, { name: "أبيض", hex: "#ffffff" },
];
const signs = [
  { name: "مكتبة النور", colors: [0, 1, 2] },
  { name: "مخبز الورد", colors: [3, 4, 5] },
  { name: "مرصد النجوم", colors: [2, 6, 7] },
  { name: "ملعب الأبطال", colors: [5, 0, 1] },
  { name: "مرسم الفراشة", colors: [4, 2, 3] },
];

export default function StudioSignMemory() {
  const [round, setRound] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [result, setResult] = useState<"ok" | "retry" | null>(null);
  const [finished, setFinished] = useState(false);
  const [bestRound, setBestRound] = useState(() => {
    try { const n = Number(localStorage.getItem("adham-sign-memory-best")); return Number.isInteger(n) && n >= 0 && n <= signs.length ? n : 0; }
    catch { return 0; }
  });
  const [roundsDone, setRoundsDone] = useState<number[]>([]);
  const answerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (hidden && !finished) answerRef.current?.focus(); }, [hidden, finished, round]);
  const saveRound = (next: number) => {
    setBestRound(next);
    try { localStorage.setItem("adham-sign-memory-best", String(next)); } catch { /* Continue without local storage. */ }
  };
  const sign = signs[round];
  const resetRound = (n: number) => {
    setRound(n); setHidden(false); setName(""); setSelected([]); setResult(null); setFinished(false);
  };
  return <section className="studio-sign-game studio-panel" dir="rtl">
    <h3>ذاكرة اللافتات</h3>
    {finished ? <>
      <p role="status">برافو يا أدهم! خلّصت كل اللافتات.</p>
      <button onClick={() => resetRound(0)}>العب من الأول</button>
    </> : <>
      <p>افتكر اسم اللافتة وألوانها بالترتيب. خد وقتك براحتك.</p>
      <p>اللافتة {round + 1} من {signs.length}</p>
      <div className="studio-sign-progress" role="progressbar" aria-label="تقدم تحدي اللافتات" aria-valuemin={0} aria-valuemax={signs.length} aria-valuenow={roundsDone.length}>
        {signs.map((s, i) => <span key={s.name} className={roundsDone.includes(i) ? "active" : ""} />)}
      </div>
      {!hidden ? <>
        <div className="studio-sign">
          <strong style={{ color: colors[sign.colors[0]].hex }}>{sign.name}</strong>
          <div className="studio-sign-lights">{sign.colors.map((c, i) => <span key={i} style={{ background: colors[c].hex }}>{colors[c].name}</span>)}</div>
        </div>
        <button onClick={() => setHidden(true)}>اخفِ اللافتة وابدأ</button>
      </> : <>
        <p>اختار اسم اللافتة</p>
        <div className="studio-options" role="group" aria-label="اختار اسم اللافتة">{signs.map((s, i) => <button key={s.name} ref={i === 0 ? answerRef : undefined} aria-pressed={name === s.name} onClick={() => { setName(s.name); setResult(null); }}>{s.name}</button>)}</div>
        <p>اختار الألوان بالترتيب</p>
        <div className="studio-options" role="group" aria-label="اختار ألوان اللافتة بالترتيب">{colors.map((c, i) => <button key={c.name} aria-pressed={selected.includes(i)} disabled={selected.includes(i) || selected.length >= 3} onClick={() => { if (selected.length < 3 && !selected.includes(i)) setSelected(current => [...current, i]); setResult(null); }}><i className="studio-color-dot" style={{ background: c.hex }} /> {c.name}</button>)}</div>
        <p aria-live="polite">{selected.length ? selected.map(i => colors[i].name).join(" ← ") : "لسه ما اخترتش ألوان"}</p>
        <div className="studio-options">
          <button disabled={!selected.length} onClick={() => { setSelected(selected.slice(0, -1)); setResult(null); }}>تراجع عن لون</button>
          <button onClick={() => { setHidden(false); setResult(null); }}>شوفها تاني</button>
          <button disabled={!name || selected.length !== 3} onClick={() => setResult(name === sign.name && selected.every((c, i) => c === sign.colors[i]) ? "ok" : "retry")}>راجع إجابتي</button>
        </div>
        {result && <p role="status" aria-live="polite">{result === "ok" ? "برافو! افتكرت اللافتة." : "جرّب تاني أو شوف اللافتة مرة كمان."}</p>}
        {result === "ok" && <button onClick={() => {
          const nextDone = [...new Set([...roundsDone, round])]; setRoundsDone(nextDone);
          const nextBest = Math.max(bestRound, nextDone.length); saveRound(nextBest);
          round === signs.length - 1 ? setFinished(true) : resetRound(round + 1);
        }}>{round === signs.length - 1 ? "انهِ التحدي" : "اللافتة التالية"}</button>}
        <p className="studio-muted">أفضل تقدم محفوظ {bestRound} من {signs.length}</p>
      </>}
    </>}
  </section>;
}
