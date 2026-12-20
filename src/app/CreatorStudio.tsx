import { useEffect, useState, useRef, type PointerEvent } from "react";
import { animalIds, animals, studioColors, type AnimalId } from "./studioAnimals";
import StudioGallery from "./StudioGallery";
import { exportStudioBackup, exportStudioDrawing, readStudioBackup } from "./StudioExport";
import { useNarrator } from "./useNarrator";
import StudioSignMemory from "./StudioSignMemory";
import StudioBlocks from "./StudioBlocks";
import StudioColorLab from "./StudioColorLab";
import StudioPatternArt from "./StudioPatternArt";
import ColorForgeHudStage from "./ColorForgeHudStage";
import "./creator-studio.css";

type Point = { x: number; y: number };
type Art = { fills: Record<number, string>; strokes: { color: string; width?: number; points: Point[] }[] };
type Studio = { art: Record<AnimalId, Art>; blocks: (string | null)[] };
type Tab = "paint" | "signs" | "blocks" | "gallery" | "colors" | "memory";
type HistoryItem = { area: "paint"; animal: AnimalId; art: Art } | { area: "blocks"; blocks: (string | null)[] };
const ids = animalIds;
const emptyArt = (): Art => ({ fills: {}, strokes: [] });
const emptyStudio = (): Studio => ({ art: Object.fromEntries(ids.map(id => [id, emptyArt()])) as Record<AnimalId, Art>, blocks: Array(64).fill(null) });
const storageKey = "adham-creator-studio-v1";
const validColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
function sanitizeStudio(raw: unknown): Studio {
  const result = emptyStudio();
  try {
    if (!raw || typeof raw !== "object") return result;
    const payload = raw as Record<string, unknown>;
    const artMap = payload.art && typeof payload.art === "object" ? payload.art as Record<string, unknown> : {};
    for (const id of ids) {
      const artValue = artMap[id];
      const art = artValue && typeof artValue === "object" ? artValue as Record<string, unknown> : null;
      if (!art || typeof art !== "object") continue;
      const fills = art.fills && typeof art.fills === "object" ? art.fills as Record<string, unknown> : {};
      for (let i = 0; i < animals[id].parts.length; i++) {
        const fill = fills[i];
        if (validColor(fill)) result.art[id].fills[i] = fill;
      }
      if (Array.isArray(art.strokes)) result.art[id].strokes = art.strokes.slice(0, 30).filter((s: { color?: unknown; points?: unknown }) => s && validColor(s.color) && Array.isArray(s.points)).map((s: { color: string; width?: number; points: Point[] }) => ({
        color: s.color, points: s.points.slice(0, 500).filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 300 && p.y >= 0 && p.y <= 220),
        width: s.width !== undefined && [3, 6, 12].includes(s.width) ? s.width : 6,
      })).filter((s: { points: Point[] }) => s.points.length > 0);
    }
    const blocks = payload.blocks;
    if (Array.isArray(blocks)) result.blocks = result.blocks.map((_, i) => validColor(blocks[i]) ? blocks[i] : null);
  } catch { /* Storage may be unavailable or contain old data. */ }
  return result;
}
function readStudio(): Studio {
  try { return sanitizeStudio(JSON.parse(localStorage.getItem(storageKey) || "null")); }
  catch { return emptyStudio(); }
}

function Eyes({ animal }: { animal: AnimalId }) {
  const eyes: Record<AnimalId, [number, number][]> = { dolphin: [[72, 94]], fish: [[75, 101]], owl: [[117, 98], [183, 98]], lion: [[121, 101], [179, 101]], elephant: [[190, 96]], giraffe: [[210, 60]], rabbit: [[176, 101]], turtle: [[239, 99]] };
  return <g pointerEvents="none">{eyes[animal].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={animal === "owl" || animal === "lion" ? 7 : 4} fill="#23324a" /><circle cx={x - 2} cy={y - 2} r="1.8" fill="white" /></g>)}
    {animal === "lion" && <path d="M150 132v8q-8 8-16 1m16-1q8 8 16 1" fill="none" stroke="#23324a" strokeWidth="2.5" />}
  </g>;
}

export default function CreatorStudio({ onBack, previewOnly = false }: { onBack: () => void; previewOnly?: boolean }) {
  const narrator = useNarrator(undefined, previewOnly);
  const [studio, setStudio] = useState<Studio>(readStudio);
  const [view, setView] = useState<"hud" | "studio">("hud");
  const [tab, setTab] = useState<Tab>("paint");
  const [animal, setAnimal] = useState<AnimalId>("dolphin");
  const [color, setColor] = useState<string>(studioColors[4]);
  const [mode, setMode] = useState<"fill" | "brush">("fill");
  const [brushWidth, setBrushWidth] = useState(6);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [message, setMessage] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "pending" | "error" | "idle">("idle");
  const initialStudio = useRef(studio);
  const drawing = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const remember = () => {
    if (tab !== "paint" && tab !== "blocks") return;
    const item: HistoryItem = tab === "paint" ? { area: "paint", animal, art: studio.art[animal] } : { area: "blocks", blocks: studio.blocks };
    setHistory(h => [...h.slice(-59), item]); setMessage("");
  };
  const undoIndex = history.map(h => h.area === tab && (h.area !== "paint" || h.animal === animal)).lastIndexOf(true);
  useEffect(() => {
    if (previewOnly || studio === initialStudio.current) return;
    setSaveStatus("pending");
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(storageKey, JSON.stringify(studio)); setSaveStatus("saved"); }
      catch { setSaveStatus("error"); }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [previewOnly, studio]);
  useEffect(() => {
    if (previewOnly) return;
    const flushSave = () => {
      try { localStorage.setItem(storageKey, JSON.stringify(studio)); } catch { /* Keep the editor usable if storage is full. */ }
    };
    window.addEventListener("pagehide", flushSave);
    return () => window.removeEventListener("pagehide", flushSave);
  }, [previewOnly, studio]);
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && (tab === "paint" || tab === "blocks")) {
        event.preventDefault();
        if (undoIndex >= 0) {
          const item = history[undoIndex];
          setStudio(s => item.area === "paint" ? { ...s, art: { ...s.art, [item.animal]: item.art } } : { ...s, blocks: item.blocks });
          setHistory(h => h.filter((_, i) => i !== undoIndex));
        }
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [history, tab, undoIndex]);
  const saveOnExit = () => {
    if (!previewOnly) try { localStorage.setItem(storageKey, JSON.stringify(studio)); } catch { /* Storage may be unavailable. */ }
    narrator.stop(); onBack();
  };
  const changeArt = (art: Art) => setStudio(s => ({ ...s, art: { ...s.art, [animal]: art } }));
  const point = (e: PointerEvent<SVGSVGElement>): Point | null => {
    const svg = svgRef.current;
    const screenMatrix = svg?.getScreenCTM();
    if (!svg || !screenMatrix) return null;
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(screenMatrix.inverse());
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) return null;
    return { x: Math.max(0, Math.min(300, q.x)), y: Math.max(0, Math.min(220, q.y)) };
  };
  const begin = (e: PointerEvent<SVGSVGElement>) => {
    if (mode !== "brush" || drawing.current !== null || e.button !== 0) return;
    const p = point(e);
    if (!p) return;
    remember(); drawing.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId);
    changeArt({ ...studio.art[animal], strokes: [...studio.art[animal].strokes.slice(-29), { color, width: brushWidth, points: [p] }] });
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (drawing.current !== e.pointerId) return;
    const p = point(e);
    if (!p) return;
    setStudio(s => {
      const a = s.art[animal], strokes = a.strokes.slice(), last = strokes[strokes.length - 1];
      if (!last || last.points.length >= 500) return s;
      const previous = last.points[last.points.length - 1];
      if (Math.hypot(p.x - previous.x, p.y - previous.y) < 1.25) return s;
      strokes[strokes.length - 1] = { ...last, points: [...last.points, p] };
      return { ...s, art: { ...s.art, [animal]: { ...a, strokes } } };
    });
  };
  const end = () => { drawing.current = null; };
  const fill = (i: number) => {
    if (mode !== "fill" || studio.art[animal].fills[i] === color) return;
    remember(); changeArt({ ...studio.art[animal], fills: { ...studio.art[animal].fills, [i]: color } });
  };
  const undo = () => {
    if (undoIndex < 0) return;
    const item = history[undoIndex];
    setStudio(s => item.area === "paint" ? { ...s, art: { ...s.art, [item.animal]: item.art } } : { ...s, blocks: item.blocks });
    setHistory(h => h.filter((_, i) => i !== undoIndex)); setMessage("");
  };
  const save = () => {
    if (previewOnly) { setMessage("المعاينة مؤقتة؛ مش هنحفظ التعديلات على الجهاز."); return; }
    try { localStorage.setItem(storageKey, JSON.stringify(studio)); setSaveStatus("saved"); setMessage("اتحفظت رسوماتك ومكعباتك على الجهاز ده."); }
    catch { setSaveStatus("error"); setMessage("تعذر الحفظ على الجهاز. جرّب السماح بالتخزين في المتصفح."); }
  };
  const restoreBackup = async (file?: File) => {
    if (!file || previewOnly) return;
    try {
      const raw = await readStudioBackup(file);
      if (!raw || typeof raw !== "object" || !Object.hasOwn(raw, "art") || !Object.hasOwn(raw, "blocks")) {
        setMessage("ملف النسخة الاحتياطية غير مكتمل. بياناتك الحالية لم تتغير."); return;
      }
      const restored = sanitizeStudio(raw);
      const hasData = Object.values(restored.art).some(a => Object.keys(a.fills).length > 0 || a.strokes.length > 0) || restored.blocks.some(Boolean);
      if (!hasData) { setMessage("الملف لا يحتوي أعمالًا قابلة للاسترجاع. بياناتك الحالية لم تتغير."); return; }
      localStorage.setItem(storageKey, JSON.stringify(restored));
      setStudio(restored); setHistory([]);
      setSaveStatus("saved"); setMessage("تم استرجاع الأعمال وحفظها على هذا الجهاز.");
    } catch {
      setMessage("تعذر قراءة النسخة الاحتياطية. تأكد من اختيار JSON صادر من استوديو أدهم. بياناتك الحالية لم تتغير.");
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = "";
    }
  };
  const cycleBrush = () => setBrushWidth(current => (current === 3 ? 6 : current === 6 ? 12 : 3));
  const palette = <div className="studio-options" aria-label="لوحة الألوان">{studioColors.map((c, i) => <button key={c} className="studio-swatch" style={{ background: c }} aria-label={["أحمر", "برتقالي", "أصفر", "أخضر", "سماوي", "أزرق", "بنفسجي", "وردي", "أبيض", "كحلي"][i]} aria-pressed={color === c} onClick={() => setColor(c)} />)}</div>;
  if (view === "hud") {
    return (
      <ColorForgeHudStage
        color={color}
        brushWidth={brushWidth}
        canUndo={undoIndex >= 0}
        onSelectColor={nextColor => setColor(nextColor)}
        onCycleBrush={cycleBrush}
        onUndo={undo}
        onOpenPainter={() => setView("studio")}
        onBack={saveOnExit}
      />
    );
  }
  return <section className="creator-studio" dir="rtl">
    <header>
      <div className="studio-options">
        <button onClick={saveOnExit}>رجوع للقائمة</button>
        <button onClick={() => setView("hud")}>واجهة Color Forge 9:16</button>
      </div>
      <div><small>ADHAM LAB 11 · COLOR FORGE</small><h2>استوديو أدهم</h2></div>
    </header>
    {previewOnly && <p className="preview-only-note" role="status">وضع معاينة: تغييرات الرسم والمكعبات مؤقتة ومش هتغيّر الحفظ الحقيقي.</p>}
    <p>ارسم وركّب واكتشف الألوان زي بابا المصمم.</p>
    <nav className="studio-options" aria-label="أنشطة الاستوديو">
      {([["paint", "مرسم الحيوانات"], ["signs", "ذاكرة اللافتات"], ["blocks", "مكعباتي"], ["gallery", "معرضي"], ["colors", "مختبر الألوان"], ["memory", "ارسم من الذاكرة"]] as const).map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => { narrator.stop(); setTab(id); setMessage(""); }}>{label}</button>)}
    </nav>
    <div className="studio-options">
      {narrator.available && <button onClick={() => narrator.speak("اختار نشاط. لوّن حيوان أو ارسم بالفرشاة. جرّب تفتكر اللافتات، أو ابنِ شكل بالمكعبات. أعمالك بتتحفظ على الجهاز.")}>🔊 اسمع تعليمات الاستوديو</button>}
      {narrator.status === "speaking" && <button onClick={narrator.stop}>إيقاف الصوت</button>}
    </div>
    {!previewOnly && <div className="studio-options studio-backup-actions">
      <button type="button" onClick={() => { try { exportStudioBackup(studio); setMessage("تم تنزيل نسخة احتياطية من أعمالك."); } catch { setMessage("تعذر تنزيل النسخة الاحتياطية."); } }}>نزّل نسخة احتياطية</button>
      <button type="button" onClick={() => backupInputRef.current?.click()}>استرجع نسخة JSON</button>
      <input ref={backupInputRef} type="file" accept="application/json,.json" aria-label="اختر نسخة احتياطية بصيغة JSON" onChange={e => void restoreBackup(e.currentTarget.files?.[0])} hidden />
    </div>}
    {tab === "paint" && <div className="studio-panel">
      <h3>مرسم الحيوانات</h3>
      <div className="studio-options">{ids.map(id => <button key={id} aria-pressed={animal === id} onClick={() => { setAnimal(id); setMessage(""); }}>{animals[id].label}</button>)}</div>
      <div className="studio-options"><button aria-pressed={mode === "fill"} onClick={() => setMode("fill")}>تلوين الأجزاء</button><button aria-pressed={mode === "brush"} onClick={() => setMode("brush")}>فرشاة حرة</button></div>
      {mode === "brush" && <div className="studio-options" aria-label="حجم الفرشاة">{[3, 6, 12].map((w, i) => <button key={w} aria-pressed={brushWidth === w} onClick={() => setBrushWidth(w)}>{["رفيعة", "متوسطة", "عريضة"][i]}</button>)}</div>}
      {palette}
      {!(studioColors as readonly string[]).includes(color) && <button className="studio-swatch" style={{ background: color }} aria-label="اللون الممزوج الحالي" aria-pressed="true" />}
      <svg ref={svgRef} className={`studio-canvas ${mode === "brush" ? "brush" : ""}`} style={{ touchAction: mode === "brush" ? "none" : "manipulation" }} viewBox="0 0 300 220" aria-label={`رسمة ${animals[animal].label}`} onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        {animals[animal].parts.map((part, i) => <path key={i} d={part.path} fill={studio.art[animal].fills[i] || "#ffffff"} stroke="#23324a" strokeWidth="3" strokeLinejoin="round" tabIndex={mode === "fill" ? 0 : undefined} role={mode === "fill" ? "button" : undefined} aria-label={part.name} aria-pressed={mode === "fill" ? Boolean(studio.art[animal].fills[i]) : undefined} onClick={() => fill(i)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fill(i); } }} />)}
        <Eyes animal={animal} />
        <g pointerEvents="none">{studio.art[animal].strokes.map((s, i) => s.points.length === 1
          ? <circle key={i} cx={s.points[0].x} cy={s.points[0].y} r={(s.width || 6) / 2} fill={s.color} />
          : <polyline key={i} points={s.points.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={s.color} strokeWidth={s.width || 6} strokeLinecap="round" strokeLinejoin="round" />)}</g>
      </svg>
      {mode === "fill" && <div className="studio-options studio-parts">{animals[animal].parts.map((p, i) => <button key={i} onClick={() => fill(i)}>{p.name}</button>)}</div>}
      <div className="studio-options">{(["png", "svg"] as const).map(format => <button key={format} onClick={() => {
        void exportStudioDrawing(svgRef.current, animal, format).then(() => setMessage("تم طلب تنزيل الرسمة من المتصفح.")).catch(() => setMessage("تعذر تنزيل الرسمة على هذا المتصفح."));
      }}>نزّل الرسمة {format.toUpperCase()}</button>)}</div>
    </div>}
    {tab === "signs" && <StudioSignMemory />}
    {tab === "colors" && <StudioColorLab onUseColor={c => { setColor(c); setTab("paint"); }} />}
    {tab === "memory" && <StudioPatternArt />}
    {tab === "blocks" && <div className="studio-panel">
      <h3>مكعباتي</h3>
      <StudioBlocks blocks={studio.blocks} onChange={blocks => { remember(); setStudio(s => ({ ...s, blocks })); }} />
    </div>}
    {tab === "gallery" && <StudioGallery art={studio.art} blocks={studio.blocks} onAnimal={id => { setAnimal(id); setTab("paint"); }} onBlocks={() => setTab("blocks")} />}
    {(tab === "paint" || tab === "blocks") && <div className="studio-options studio-actions"><button disabled={undoIndex < 0} onClick={undo}>تراجع</button>
      <button onClick={() => { remember(); if (tab === "paint") changeArt(emptyArt()); else setStudio(s => ({ ...s, blocks: Array(64).fill(null) })); }}>امسح اللوحة</button>
      {!previewOnly && <button onClick={save}>احفظ أعمالي على الجهاز</button>}
    </div>}
    <p className="studio-muted" role="status">{previewOnly ? "وضع المعاينة · الحفظ متوقف" : saveStatus === "pending" ? "جارٍ الحفظ على الجهاز…" : saveStatus === "saved" ? "✓ محفوظ على الجهاز" : saveStatus === "error" ? "تعذر الحفظ المحلي" : "الحفظ تلقائي على هذا الجهاز"}</p>
    {message && <p role="status">{message}</p>}
  </section>;
}
