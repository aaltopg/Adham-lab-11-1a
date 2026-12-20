import { useState } from "react";
import { studioColors, studioColorNames } from "./studioAnimals";
import { moveGridFocus } from "./useGridKeyboard";
import "./studio-blocks.css";

const templates: Record<string, string[]> = {
  "سيارة": ["........", "..####..", ".######.", "########", "########", ".######.", ".##..##.", "........"],
  "فراشة": [".##..##.", "####.###", ".######.", "..####..", ".######.", "###..###", ".##..##.", "........"],
  "روبوت": ["...##...", ".######.", ".#....#.", ".#.##.#.", ".#....#.", "..####..", ".######.", "..#..#.."],
  "بيت": ["...##...", "..####..", ".######.", "########", ".######.", ".##..##.", ".##..##.", ".######."],
  "قلب": [".##..##.", "########", "########", ".######.", "..####..", "...##...", "........", "........"],
};

export default function StudioBlocks({ blocks, onChange }: {
  blocks: (string | null)[];
  onChange: (blocks: (string | null)[]) => void;
}) {
  const [color, setColor] = useState<string | null>(studioColors[4]);
  const [painting, setPainting] = useState(false);
  const paint = (index: number) => {
    if (blocks[index] === color) return;
    onChange(blocks.map((v, n) => n === index ? color : v));
  };
  return <div className="studio-blocks">
    <p>اختار لون واضغط على الشبكة عشان تبني أي شكل من خيالك.</p>
    <div className="studio-options" aria-label="ألوان المكعبات">
      {studioColors.map((c, i) => <button key={c} className="studio-swatch" style={{ background: c }} aria-label={studioColorNames[i]} aria-pressed={color === c} onClick={() => setColor(c)} />)}
      <button aria-pressed={color === null} onClick={() => setColor(null)}>ممحاة</button>
    </div>
    <div className="studio-options">
      {Object.entries(templates).map(([name, rows]) => <button key={name} onClick={() => onChange(rows.join("").split("").map(c => c === "#" ? color || studioColors[4] : null))}>مثال {name}</button>)}
    </div>
    <div className="studio-block-grid" dir="ltr" aria-label="لوحة المكعبات" onPointerUp={() => setPainting(false)} onPointerCancel={() => setPainting(false)} onPointerLeave={() => setPainting(false)}>
      {blocks.map((c, i) => <button key={i} className={c ? "filled" : ""} style={c ? { backgroundColor: c } : undefined}
        aria-label={`صف ${Math.floor(i / 8) + 1}، عمود ${i % 8 + 1}، ${c ? studioColorNames[studioColors.findIndex(v => v === c)] || "ملون" : "فارغ"}`}
        onKeyDown={e => moveGridFocus(e, i)}
        onPointerDown={e => { if (!e.isPrimary || e.button !== 0) return; if (e.pointerType === "touch") e.preventDefault(); setPainting(true); paint(i); }}
        onPointerEnter={() => { if (painting) paint(i); }}
        onPointerUp={() => setPainting(false)}
        onClick={() => paint(i)} />)}
    </div>
    <p className="studio-block-count" role="status">عدد المكعبات المستخدمة {blocks.filter(Boolean).length} من {blocks.length}</p>
  </div>;
}
