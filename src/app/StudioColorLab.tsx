import { useEffect, useState } from "react";
import { studioColors, studioColorNames } from "./studioAnimals";
import "./studio-color-lab.css";

function mix(a: string, b: string, weight: number) {
  const ratio = Number.isFinite(weight) ? Math.max(0, Math.min(1, weight)) : .5;
  const channels = [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - ratio) + parseInt(b.slice(i, i + 2), 16) * ratio));
  return "#" + channels.map(v => v.toString(16).padStart(2, "0")).join("");
}

export default function StudioColorLab({ onUseColor }: { onUseColor: (color: string) => void }) {
  const [first, setFirst] = useState<string>(studioColors[0]);
  const [second, setSecond] = useState<string>(studioColors[5]);
  const [amount, setAmount] = useState(50);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("adham-mixed-colors") || "[]");
      return Array.isArray(saved) ? [...new Set(saved.filter((v): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)).map(v => v.toUpperCase()))].slice(-12) : [];
    } catch { return []; }
  });
  const [message, setMessage] = useState("");
  const updateFavorites = (next: string[]) => {
    const clean = [...new Set(next.filter(value => /^#[0-9a-f]{6}$/i.test(value)).map(value => value.toUpperCase()))].slice(-12);
    try { localStorage.setItem("adham-mixed-colors", JSON.stringify(clean)); setFavorites(clean); setMessage("اتحفظت لوحة الألوان على الجهاز."); }
    catch { setMessage("تعذر حفظ لوحة الألوان على الجهاز."); }
  };
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== "adham-mixed-colors") return;
      try {
        const raw: unknown = JSON.parse(event.newValue ?? "[]");
        const clean = Array.isArray(raw) ? [...new Set(raw.filter((v): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)).map(v => v.toUpperCase()))].slice(-12) : [];
        setFavorites(clean);
      } catch { setFavorites([]); }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const result = mix(first, second, amount / 100);
  return <section className="studio-panel studio-color-lab" dir="rtl">
    <h3>مختبر الألوان</h3><p>اختار لونين وغيّر نسبة المزج عشان تكتشف اللون الجديد.</p>
    {([["اللون الأول", first, setFirst], ["اللون الثاني", second, setSecond]] as const).map(([label, value, change]) => <fieldset key={label}>
      <legend>{label}</legend><div className="studio-options">{studioColors.map((c, i) => <button key={c} className="studio-swatch" style={{ background: c }} aria-label={`${label} ${studioColorNames[i]}`} aria-pressed={value === c} onClick={() => change(c)} />)}</div>
    </fieldset>)}
    <label>نسبة اللون الثاني · {amount}% <input type="range" min="0" max="100" value={amount} aria-valuetext={`${amount} بالمئة من اللون الثاني`} onChange={e => setAmount(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} /></label>
    <div className="studio-mix-preview" style={{ background: result }} role="img" aria-label={`معاينة اللون الناتج ${result.toUpperCase()}`} />
    <p dir="ltr">{result.toUpperCase()}</p>
    <button type="button" onClick={() => {
      try {
        if (!navigator.clipboard) { setMessage("انسخ كود اللون الظاهر يدويًا."); return; }
        void navigator.clipboard.writeText(result.toUpperCase()).then(() => setMessage("اتنسخ كود اللون.")).catch(() => setMessage("انسخ كود اللون الظاهر يدويًا."));
      } catch { setMessage("انسخ كود اللون الظاهر يدويًا."); }
    }}>انسخ كود اللون</button>
    <button type="button" onClick={() => onUseColor(result)}>استخدم اللون في المرسم</button>
    <button type="button" disabled={favorites.includes(result.toUpperCase())} onClick={() => updateFavorites([...favorites, result])}>احتفظ باللون في اللوحة</button>
    {favorites.length > 0 && <><p>اختار لون محفوظ لاستخدامه في المزج أو الرسم.</p><div className="studio-options" role="group" aria-label="ألواني المفضلة">{favorites.map(c => <div key={c} className="studio-options">
      <button className="studio-swatch" style={{ background: c }} aria-label={`استخدم اللون ${c} في المزج`} onClick={() => { setFirst(c); setAmount(0); }} />
      <button onClick={() => onUseColor(c)} aria-label={`استخدم اللون ${c} في المرسم`}>لوّن به</button>
      <button onClick={() => updateFavorites(favorites.filter(v => v !== c))} aria-label={`احذف اللون ${c}`}>حذف</button>
    </div>)}</div></>}
    {message && <p role="status">{message}</p>}
  </section>;
}
