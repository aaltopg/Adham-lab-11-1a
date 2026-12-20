import { animals, animalIds, type AnimalId } from "./studioAnimals";
import { useRef, useState } from "react";
import { exportStudioDrawing } from "./StudioExport";
import { animalPrompts } from "./studioAnimals";

export type StudioArt = { fills: Record<number, string>; strokes: { color: string; width?: number; points: { x: number; y: number }[] }[] };

export function StudioDrawing({ animal, art }: { animal: AnimalId; art: StudioArt }) {
  const eyes: Record<AnimalId, [number, number][]> = { dolphin: [[72, 94]], fish: [[75, 101]], owl: [[117, 98], [183, 98]], lion: [[121, 101], [179, 101]], elephant: [[190, 96]], giraffe: [[210, 60]], rabbit: [[176, 101]], turtle: [[239, 99]] };
  return <>
    {animals[animal].parts.map((part, i) => <path key={i} d={part.path} fill={art.fills[i] || "#ffffff"} stroke="#23324a" strokeWidth="3" strokeLinejoin="round" />)}
    <g pointerEvents="none">{eyes[animal].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={animal === "owl" || animal === "lion" ? 7 : 4} fill="#23324a" /><circle cx={x - 2} cy={y - 2} r="1.8" fill="white" /></g>)}
      {animal === "lion" && <path d="M150 132v8q-8 8-16 1m16-1q8 8 16 1" fill="none" stroke="#23324a" strokeWidth="2.5" />}
      {art.strokes.map((s, i) => s.points.length === 1
        ? <circle key={i} cx={s.points[0].x} cy={s.points[0].y} r={(s.width || 6) / 2} fill={s.color} />
        : <polyline key={i} points={s.points.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={s.color} strokeWidth={s.width || 6} strokeLinecap="round" strokeLinejoin="round" />)}
    </g>
  </>;
}

export default function StudioGallery({ art, blocks, onAnimal, onBlocks }: {
  art: Record<AnimalId, StudioArt>; blocks: (string | null)[]; onAnimal: (id: AnimalId) => void; onBlocks: () => void;
}) {
  const ids = animalIds;
  const previews = useRef<Partial<Record<AnimalId, SVGSVGElement | null>>>({});
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<"all" | "animals" | "blocks">("all");
  const exportBlocks = () => {
    if (!blocks.some(c => c && /^#[0-9a-f]{6}$/i.test(c))) { setNotice("أضف مكعبًا واحدًا على الأقل قبل تنزيل البناء."); return; }
    const safeCells = blocks.map((c, i) => c && /^#[0-9a-f]{6}$/i.test(c) ? `<rect x="${(i % 8) * 40}" y="${Math.floor(i / 8) * 40}" width="38" height="38" rx="5" fill="${c.toLowerCase()}"/>` : "").join("");
    const blob = new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" role="img" aria-labelledby="title desc"><title id="title">بناء أدهم بالمكعبات</title><desc id="desc">شبكة من ثمانية صفوف وثمانية أعمدة ملوّنة.</desc><rect width="320" height="320" fill="#edf3fa"/>${safeCells}</svg>`], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    try {
      link.href = url; link.download = `adham-blocks-${new Date().toISOString().slice(0, 10)}.svg`;
      document.body.appendChild(link); link.click(); setNotice("جهزنا ملف بناء المكعبات للتنزيل.");
    } catch { setNotice("تعذر تجهيز تنزيل البناء."); }
    finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
  };
  const hasArt = (id: AnimalId) => Object.keys(art[id].fills).length > 0 || art[id].strokes.length > 0;
  const count = ids.filter(hasArt).length + Number(blocks.some(Boolean));
  return <div className="studio-panel">
    <h3>معرض أعمالي</h3><p>اختار رسمة أو بناء عشان تكمّل عليه.</p>
    <p role="status" aria-live="polite" aria-atomic="true">عدد الأعمال في المعرض {count}</p>
    <div className="studio-options" role="group" aria-label="تصفية المعرض">
      {([["all", "الكل"], ["animals", "رسوماتي"], ["blocks", "مكعباتي"]] as const).map(([key, label]) => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
    </div>
    <div className="studio-gallery" aria-label="أعمال أدهم المحفوظة">
      {(filter !== "blocks" ? ids.filter(hasArt) : []).map(id => <div key={id}>
        <button type="button" onClick={() => onAnimal(id)} aria-label={`تابع رسم ${animals[id].label}`}>
          <svg ref={el => { previews.current[id] = el; }} viewBox="0 0 300 220" role="img" aria-label={`معاينة رسمة ${animals[id].label}`}><StudioDrawing animal={id} art={art[id]} /></svg>
          {animals[id].label} · كمّل الرسم
        </button>
        <p className="studio-muted">{animalPrompts[id]}</p>
        <div className="studio-options" role="group" aria-label={`تنزيل رسمة ${animals[id].label}`}>
          <button type="button" aria-label={`نزّل رسمة ${animals[id].label} بصيغة PNG`} onClick={() => { void exportStudioDrawing(previews.current[id] ?? null, id, "png").then(() => setNotice("تم طلب تنزيل الرسمة بصيغة PNG.")).catch(() => setNotice("تعذر تنزيل الرسمة.")); }}>نزّل PNG</button>
          <button type="button" aria-label={`نزّل رسمة ${animals[id].label} بصيغة SVG`} onClick={() => { void exportStudioDrawing(previews.current[id] ?? null, id, "svg").then(() => setNotice("تم طلب تنزيل الرسمة بصيغة SVG.")).catch(() => setNotice("تعذر تنزيل الرسمة.")); }}>نزّل SVG</button>
        </div>
      </div>)}
      {blocks.some(Boolean) && filter !== "animals" && <div><button onClick={onBlocks}><span className="studio-gallery-blocks" dir="ltr">{blocks.map((c, i) => <i key={i} style={{ background: c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#1b2941" }} />)}</span>مكعباتي · كمّل البناء</button><button aria-label="نزّل بناء المكعبات بصيغة SVG" onClick={exportBlocks}>نزّل بناء المكعبات SVG</button></div>}
    </div>
    {!ids.some(hasArt) && !blocks.some(Boolean) && <div><p>المعرض فاضي لسه. ابدأ رسمة أو ابنِ شكل بالمكعبات.</p><div className="studio-options"><button onClick={() => onAnimal("rabbit")}>ارسم أرنب</button><button onClick={onBlocks}>ابدأ بالمكعبات</button></div></div>}
    {notice && <p role="status" aria-live="polite" aria-atomic="true">{notice}</p>}
    {filter === "animals" && !ids.some(hasArt) && <p>لسه مفيش رسومات. افتح مرسم الحيوانات وابدأ بأول رسمة.</p>}
    {filter === "blocks" && !blocks.some(Boolean) && <p>لسه مفيش بناء بالمكعبات. اختار ألوان وابدأ.</p>}
  </div>;
}
