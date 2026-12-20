import { useState } from "react";
import { INITIAL_CIRCUIT, isCircuitSolved, rotateCircuitTile, type CircuitTile } from "../game/circuitRules";

type Props = { onComplete: () => void };

export default function CircuitPuzzleMiniGame({ onComplete }: Props) {
  const [tiles, setTiles] = useState<CircuitTile[]>(() => INITIAL_CIRCUIT.map(tile => ({ ...tile })));
  const [completed, setCompleted] = useState(false);

  const rotate = (index: number) => {
    if (completed) return;
    const next = tiles.map((tile, tileIndex) => tileIndex === index ? rotateCircuitTile(tile) : tile);
    setTiles(next);
    if (isCircuitSolved(next)) setCompleted(true);
  };

  return (
    <section className="story-card" dir="rtl" aria-labelledby="circuit-puzzle-title">
      <span className="eyebrow">نواة المنطق · تحدي توصيل الطاقة</span>
      <h2 id="circuit-puzzle-title">أعد تشغيل قلب المعمل ⚡</h2>
      <p>دوّر قطع المسار حتى توصل الطاقة من مدخل الدائرة إلى مخرجها. مفيش وقت محدد؛ جرّب براحتك.</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(84px, 112px))", gap: 12, justifyContent: "center", margin: "22px auto" }}>
        {tiles.map((tile, index) => (
          <button
            key={index}
            type="button"
            onClick={() => rotate(index)}
            disabled={completed}
            aria-label={`قطعة المسار ${index + 1}، تدوير 90 درجة`}
            style={{
              minHeight: 100,
              borderRadius: 16,
              border: `2px solid ${completed ? "#64DCA9" : "#00D7E8"}`,
              background: completed ? "#153b35" : "#101b33",
              display: "grid",
              placeItems: "center",
              touchAction: "manipulation",
              cursor: completed ? "default" : "pointer",
            }}
          >
            <svg viewBox="0 0 64 64" width="76" height="76" aria-hidden="true">
              <g transform={`rotate(${tile.rotation} 32 32)`} fill="none" stroke={completed ? "#64DCA9" : "#00D7E8"} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                {tile.kind === "elbow"
                  ? <path d="M32 58 V32 H58" />
                  : <path d="M32 58 V6" />}
              </g>
              <circle cx="32" cy="32" r="5" fill="#FFC66B" />
            </svg>
            <span style={{ color: "#b9d4f0", fontSize: 12 }}>{`قطعة ${index + 1} · ${tile.rotation}°`}</span>
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" style={{ color: completed ? "#64DCA9" : "#b9d4f0", fontWeight: 700 }}>
        {completed ? "⚡ المسار متصل! عاد قلب المعمل للعمل." : "المدخل ← أعلى اليسار · المخرج ← أسفل اليمين"}
      </p>
      {completed && <button type="button" className="story-action" onClick={onComplete}>تابع المغامرة ▶</button>}
    </section>
  );
}
