import { useState } from "react";
import { loadCustomRobot, saveCustomRobot, type CustomRobotConfig } from "./labGalleryData";
import "./gallery-extras.css";

const PRIMARY_COLORS = ["#38bdf8", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#eab308"] as const;
const DRAGON_COLORS = ["#14b8a6", "#f43f5e", "#f59e0b", "#6366f1"] as const;

type Props = {
  isAr: boolean;
  previewOnly?: boolean;
  onSaved?: () => void;
};

export default function RobotBuilderWorkshop({ isAr, previewOnly = false, onSaved }: Props) {
  const [config, setConfig] = useState<CustomRobotConfig>(loadCustomRobot);
  const [savedMsg, setSavedMsg] = useState("");

  const update = <K extends keyof CustomRobotConfig>(key: K, value: CustomRobotConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setSavedMsg("");
  };

  const handleSave = () => {
    saveCustomRobot(config, previewOnly);
    onSaved?.();
    setSavedMsg(isAr ? `تم حفظ تصميم ${config.name} في معرض الاختراعات!` : `Saved ${config.name}!`);
  };

  const randomize = () => {
    const heads: CustomRobotConfig["head"][] = ["round", "visor", "antenna"];
    const bodies: CustomRobotConfig["body"][] = ["classic", "jet", "rover"];
    const eyeColors: CustomRobotConfig["eyes"][] = ["cyan", "gold", "mint"];
    setConfig((prev) => ({
      ...prev,
      head: heads[Math.floor(Math.random() * heads.length)],
      body: bodies[Math.floor(Math.random() * bodies.length)],
      eyes: eyeColors[Math.floor(Math.random() * eyeColors.length)],
      primary: PRIMARY_COLORS[Math.floor(Math.random() * PRIMARY_COLORS.length)],
      dragonColor: DRAGON_COLORS[Math.floor(Math.random() * DRAGON_COLORS.length)],
      wings: Math.random() > 0.3,
    }));
    setSavedMsg("");
  };

  const eyeFill = config.eyes === "gold" ? "#facc15" : config.eyes === "mint" ? "#4ade80" : "#67e8f9";

  return (
    <div className="gx-wrap" data-stage="robot-builder-workshop">
      <div className="gx-head">
        <div>
          <h2>{isAr ? "ورشة أول روبوت لي + التنين الصغير" : "MY FIRST ROBOT & MINI-DRAGON"}</h2>
          <p>
            {isAr
              ? "صمّم روبوتك الخاص على مخطط المعمل الأزرق واختَر لون رفيقك التنين."
              : "Design your own Lab 11 robot blueprint and pick your mini-dragon companion color."}
          </p>
        </div>
        <button type="button" className="gallery-btn" onClick={randomize}>
          {isAr ? "تصميم عشوائي" : "Randomize"}
        </button>
      </div>

      <div className="gx-workshop-grid">
        <div className="gx-blueprint-stage">
          <svg
            width="280"
            height="280"
            viewBox="0 0 280 280"
            role="img"
            aria-label={isAr ? `معاينة الروبوت ${config.name}` : `Preview of robot ${config.name}`}
          >
            {/* Optional dragon wings */}
            {config.wings && (
              <g fill={config.accent} opacity="0.88">
                <path d="M90 148 L34 106 L52 162 L90 176 Z" />
                <path d="M190 148 L246 106 L228 162 L190 176 Z" />
              </g>
            )}

            {/* Antenna */}
            <line x1="140" y1="62" x2="140" y2="34" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />
            <circle cx="140" cy="30" r="8" fill={eyeFill} />

            {/* Robot Head */}
            {config.head === "round" ? (
              <circle cx="140" cy="96" r="42" fill={config.primary} stroke="#f8fafc" strokeWidth="4" />
            ) : config.head === "visor" ? (
              <rect x="94" y="60" width="92" height="72" rx="22" fill={config.primary} stroke="#f8fafc" strokeWidth="4" />
            ) : (
              <rect x="98" y="62" width="84" height="68" rx="12" fill={config.primary} stroke="#f8fafc" strokeWidth="4" />
            )}

            {/* Visor & Eyes */}
            <rect x="108" y="80" width="64" height="28" rx="12" fill="#0f172a" />
            <circle cx="126" cy="94" r="7" fill={eyeFill} />
            <circle cx="154" cy="94" r="7" fill={eyeFill} />

            {/* Body */}
            {config.body === "classic" ? (
              <rect x="96" y="138" width="88" height="82" rx="18" fill={config.primary} stroke="#f8fafc" strokeWidth="4" />
            ) : config.body === "jet" ? (
              <polygon points="94,138 186,138 168,224 112,224" fill={config.primary} stroke="#f8fafc" strokeWidth="4" />
            ) : (
              <rect x="88" y="142" width="104" height="72" rx="24" fill={config.primary} stroke="#f8fafc" strokeWidth="4" />
            )}

            {/* Chest core */}
            <circle cx="140" cy="176" r="16" fill="#0f172a" stroke={eyeFill} strokeWidth="3" />
            <text x="140" y="181" textAnchor="middle" fill={eyeFill} fontSize="12" fontWeight="900">
              11
            </text>

            {/* Wheels / Feet */}
            {config.body === "rover" ? (
              <>
                <circle cx="106" cy="226" r="16" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
                <circle cx="174" cy="226" r="16" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
              </>
            ) : (
              <>
                <rect x="106" y="220" width="24" height="26" rx="8" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
                <rect x="150" y="220" width="24" height="26" rx="8" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
              </>
            )}

            {/* Mini-dragon pet hovering on side */}
            <g transform="translate(226, 206)">
              <path d="M-16 0 L-28 -14 L-12 -10 Z" fill={config.dragonColor} opacity="0.85" />
              <path d="M16 0 L28 -14 L12 -10 Z" fill={config.dragonColor} opacity="0.85" />
              <circle r="18" fill={config.dragonColor} stroke="#f8fafc" strokeWidth="2.5" />
              <circle cx="-6" cy="-4" r="3" fill="#fef08a" />
              <circle cx="6" cy="-4" r="3" fill="#fef08a" />
              <path d="M-5 6 Q0 10 5 6" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
          <strong style={{ color: "#fef08a", fontSize: "1rem" }}>{config.name}</strong>
        </div>

        <div className="gx-workshop-controls">
          <div className="gx-control-group">
            <label htmlFor="robot-name-input">{isAr ? "اسم الروبوت" : "Robot Name"}</label>
            <input
              id="robot-name-input"
              type="text"
              className="gx-input"
              maxLength={18}
              value={config.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </div>

          <div className="gx-control-group">
            <span className="gx-label">{isAr ? "شكل الرأس" : "Head Style"}</span>
            <div className="gx-chip-row">
              {(["visor", "round", "antenna"] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  className="gx-opt-btn"
                  aria-pressed={config.head === h}
                  onClick={() => update("head", h)}
                >
                  {h === "visor" ? (isAr ? "واجهة ذكية" : "Visor") : h === "round" ? (isAr ? "دائري" : "Round") : isAr ? "مربع" : "Box"}
                </button>
              ))}
            </div>
          </div>

          <div className="gx-control-group">
            <span className="gx-label">{isAr ? "نوع الجسم" : "Body Chassis"}</span>
            <div className="gx-chip-row">
              {(["classic", "jet", "rover"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  className="gx-opt-btn"
                  aria-pressed={config.body === b}
                  onClick={() => update("body", b)}
                >
                  {b === "classic" ? (isAr ? "كلاسيك" : "Classic") : b === "jet" ? (isAr ? "نفاث" : "Jet") : isAr ? "روفر بعجلات" : "Rover"}
                </button>
              ))}
            </div>
          </div>

          <div className="gx-control-group">
            <span className="gx-label">{isAr ? "لون الروبوت" : "Robot Color"}</span>
            <div className="gx-chip-row">
              {PRIMARY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="gx-swatch"
                  style={{ backgroundColor: c }}
                  aria-label={c}
                  aria-pressed={config.primary === c}
                  onClick={() => update("primary", c)}
                />
              ))}
            </div>
          </div>

          <div className="gx-control-group">
            <span className="gx-label">{isAr ? "لون التنين الصغير" : "Dragon Color"}</span>
            <div className="gx-chip-row">
              {DRAGON_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="gx-swatch"
                  style={{ backgroundColor: c }}
                  aria-label={c}
                  aria-pressed={config.dragonColor === c}
                  onClick={() => update("dragonColor", c)}
                />
              ))}
            </div>
          </div>

          <div className="gx-chip-row">
            <button
              type="button"
              className="gx-opt-btn"
              aria-pressed={config.wings}
              onClick={() => update("wings", !config.wings)}
            >
              {config.wings ? (isAr ? "أجنحة التنين: مفعّلة ✓" : "Dragon Wings: ON ✓") : isAr ? "أجنحة التنين: متوقفة" : "Dragon Wings: OFF"}
            </button>
          </div>

          <button type="button" className="gallery-btn gallery-btn--cta" onClick={handleSave}>
            {isAr ? "احفظ الروبوت في المعرض" : "Save Robot to Gallery"}
          </button>

          {savedMsg && (
            <p className="gx-meta" role="status" style={{ color: "#6ee7b7" }}>
              {savedMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
