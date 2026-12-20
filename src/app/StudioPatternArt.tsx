import { useState } from "react";
import { studioColors, studioColorNames } from "./studioAnimals";
import { moveGridFocus } from "./useGridKeyboard";

const patterns = [
  { name: "قلب", cells: [10, 11, 13, 14, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30, 34, 35, 36, 37, 43, 44, 45, 52] },
  { name: "شجرة", cells: [4, 11, 12, 13, 18, 19, 20, 21, 22, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 52, 60] },
  { name: "نجمة", cells: [4, 13, 22, 30, 31, 32, 33, 34, 40, 42, 43, 44, 48, 50] },
  { name: "بيت", cells: [4, 12, 13, 14, 20, 21, 22, 23, 24, 28, 29, 30, 31, 32, 33, 34, 37, 38, 39, 40, 41, 42, 43, 46, 47, 48, 49, 50, 51, 52] },
];
export const studioPatternNames = patterns.map(pattern => pattern.name);
export default function StudioPatternArt() {
  const [index, setIndex] = useState(0);
  const [color, setColor] = useState<string>(studioColors[4]);
  const [cells, setCells] = useState<Record<number, string>>({});
  const [drawings, setDrawings] = useState<Record<number, Record<number, string>>>({});
  const [checked, setChecked] = useState(false);
  const [visible, setVisible] = useState(true);
  const [past, setPast] = useState<Record<number, string>[]>([]);
  const [future, setFuture] = useState<Record<number, string>[]>([]);
  const [hint, setHint] = useState(false);
  const [notice, setNotice] = useState("");
  const [best, setBest] = useState(() => {
    try { const n = Number(localStorage.getItem("adham-memory-art-best")); return Number.isInteger(n) && n >= 0 ? n : 0; } catch { return 0; }
  });
  const [roundRecorded, setRoundRecorded] = useState(false);
  const savePattern = () => {
    try { localStorage.setItem("adham-memory-art", JSON.stringify({ index, cells })); setNotice("اتحفظت الرسمة على الجهاز."); }
    catch { setNotice("تعذر حفظ الرسمة على الجهاز."); }
  };
  const restorePattern = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("adham-memory-art") || "null");
      if (!saved || !Number.isInteger(saved.index) || saved.index < 0 || saved.index >= patterns.length || !saved.cells || typeof saved.cells !== "object") throw new Error();
      const clean: Record<number, string> = {};
      for (let i = 0; i < 64; i++) if ((studioColors as readonly string[]).includes(saved.cells[i])) clean[i] = saved.cells[i];
      setIndex(saved.index); setCells(clean); setDrawings(current => ({ ...current, [saved.index]: clean })); setPast([]); setFuture([]); setChecked(false); setVisible(false); setHint(false); setNotice("رجعنا رسمة الذاكرة المحفوظة.");
    } catch { setNotice("مفيش رسمة ذاكرة محفوظة متاحة."); }
  };
  const update = (next: Record<number, string>) => {
    setPast(p => [...p.slice(-63), cells]); setFuture([]); setCells(next); setDrawings(current => ({ ...current, [index]: next })); setChecked(false); setRoundRecorded(false);
  };
  const choosePattern = (nextIndex: number) => {
    if (nextIndex === index) return;
    setDrawings(current => ({ ...current, [index]: cells }));
    setIndex(nextIndex); setCells(drawings[nextIndex] || {}); setPast([]); setFuture([]);
    setVisible(true); setChecked(false); setHint(false); setRoundRecorded(false);
  };
  const undo = () => {
    if (!past.length) return;
    setFuture(f => [...f, cells]); setCells(past[past.length - 1]); setPast(p => p.slice(0, -1)); setChecked(false);
  };
  const redo = () => {
    if (!future.length) return;
    setPast(p => [...p, cells]); setCells(future[future.length - 1]); setFuture(f => f.slice(0, -1)); setChecked(false);
  };
  const pattern = patterns[index];
  const correct = Array.from({ length: 64 }, (_, i) => Boolean(cells[i]) === pattern.cells.includes(i)).every(Boolean);
  return <section className="studio-panel" dir="rtl">
    <h3>ارسم من الذاكرة</h3><p>شوف الشكل، وحاول تعمله على الشبكة بالألوان اللي تحبها.</p>
    <div className="studio-options">{patterns.map((p, i) => <button key={p.name} aria-pressed={index === i} onClick={() => choosePattern(i)}>{p.name}{drawings[i] && Object.keys(drawings[i]).length > 0 ? " ✓" : ""}</button>)}</div>
    <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "اخفِ الشكل وارسم من الذاكرة" : "شوف الشكل تاني"}</button>
    {visible && <div className="studio-block-grid" dir="ltr" role="img" aria-label={`الشكل المطلوب: ${pattern.name}`}>{Array.from({ length: 64 }, (_, i) => <span key={i} aria-hidden="true" style={{ aspectRatio: "1", background: pattern.cells.includes(i) ? "#42c7d8" : "#1b2941", borderRadius: 4 }} />)}</div>}
    <div className="studio-options">{studioColors.map((c, i) => <button key={c} className="studio-swatch" style={{ background: c }} aria-label={studioColorNames[i]} aria-pressed={color === c} onClick={() => setColor(c)} />)}</div>
    <div className="studio-block-grid" dir="ltr" aria-label="شبكة الرسم">{Array.from({ length: 64 }, (_, i) => <button key={i} style={{ background: cells[i] }} aria-label={`صف ${Math.floor(i / 8) + 1} عمود ${i % 8 + 1}`} aria-pressed={Boolean(cells[i])} onKeyDown={e => moveGridFocus(e, i)} onClick={() => { const next = { ...cells }; if (next[i]) delete next[i]; else next[i] = color; update(next); }} />)}</div>
    <div className="studio-options"><button disabled={!past.length} onClick={undo}>تراجع</button><button disabled={!future.length} onClick={redo}>إعادة</button><button onClick={() => { setChecked(true); setHint(false); }}>قارن الشكل</button><button onClick={() => update({})}>ابدأ من جديد</button></div>
    {checked && <p role="status" aria-live="polite">{correct ? "برافو! الشكل مطابق." : "قارن المربعات وحاول تاني براحتك."}</p>}
    {checked && correct && !roundRecorded && <button onClick={() => { const next = best + 1; setBest(next); setRoundRecorded(true); try { localStorage.setItem("adham-memory-art-best", String(next)); } catch { /* Keep this round playable without storage. */ } }}>سجّل إنجاز الجولة</button>}
    <p className="studio-muted">الجولات الناجحة المسجلة {best}</p>
    {checked && !correct && <button onClick={() => setHint(!hint)}>{hint ? "اخفِ التلميح" : "وريني المربعات المختلفة"}</button>}
    {checked && hint && <p role="status">المربعات المختلفة بالصف والعمود {Array.from({ length: 64 }, (_, i) => i).filter(i => Boolean(cells[i]) !== pattern.cells.includes(i)).map(i => `${Math.floor(i / 8) + 1}،${i % 8 + 1}`).join(" · ")}</p>}
    <div className="studio-options"><button onClick={savePattern}>احفظ رسمة الذاكرة</button><button onClick={restorePattern}>افتح الرسمة المحفوظة</button></div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
