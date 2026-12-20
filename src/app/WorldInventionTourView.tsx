import type { ExtendedGalleryStats } from "./labGalleryData";
import "./gallery-extras.css";

type StopId = "robot-builder" | "logic" | "garage" | "championship" | "portals" | "passport";

type TourStop = {
  id: StopId;
  x: number;
  y: number;
  titleAr: string;
  titleEn: string;
  done: boolean;
  color: string;
};

type Props = {
  stats: ExtendedGalleryStats;
  isAr: boolean;
  onSelectStop: (id: StopId) => void;
};

export default function WorldInventionTourView({ stats, isAr, onSelectStop }: Props) {
  const stops: TourStop[] = [
    { id: "robot-builder", x: 165, y: 185, titleAr: "معمل الروبوتات", titleEn: "ROBOT LABS", done: stats.hasCustomRobot, color: "#38bdf8" },
    { id: "logic", x: 385, y: 120, titleAr: "مختبر الألغاز", titleEn: "PUZZLE LAB", done: stats.logicCleared > 0, color: "#a855f7" },
    { id: "portals", x: 635, y: 165, titleAr: "المهمات السرية", titleEn: "SECRET PORTALS", done: stats.bestShards > 0, color: "#2dd4bf" },
    { id: "garage", x: 255, y: 315, titleAr: "جراج والسباق", titleEn: "GARAGE & RACE", done: stats.knownBrands > 0 || stats.highwayBest > 0, color: "#f59e0b" },
    { id: "championship", x: 525, y: 295, titleAr: "بطولة الروبوتات", titleEn: "CHAMPIONSHIP", done: stats.championshipWon, color: "#fb923c" },
    { id: "passport", x: 755, y: 270, titleAr: "جواز المعرض", titleEn: "EXHIBITION HALL", done: stats.unlockedStamps >= 4, color: "#facc15" },
  ];

  const connections: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 4],
    [3, 4],
    [4, 5],
    [2, 5],
  ];

  return (
    <div className="gx-wrap" data-stage="world-invention-tour">
      <div className="gx-head">
        <div>
          <h2>{isAr ? "خريطة جولة الاختراعات العالمية" : "WORLD INVENTION TOUR"}</h2>
          <p>
            {isAr
              ? "اضغط على أي محطة متصلة بالخيط الأحمر للانتقال مباشرة إلى تحديها داخل معمل أدهم 11."
              : "Tap any red-string station on the global map to jump directly into its Lab 11 challenge."}
          </p>
        </div>
        <p className="gx-meta">
          <span>
            {isAr
              ? `المحطات المكتملة: ${stops.filter((s) => s.done).length}/${stops.length}`
              : `Completed: ${stops.filter((s) => s.done).length}/${stops.length}`}
          </span>
        </p>
      </div>

      <div className="gx-map-frame">
        <svg
          className="gx-map-svg"
          viewBox="0 0 900 420"
          role="group"
          aria-label={isAr ? "خريطة جولة الاختراعات التفاعلية" : "Interactive world invention tour map"}
        >
          {/* Subtle ocean grid */}
          <defs>
            <pattern id="tourGrid" width="45" height="45" patternUnits="userSpaceOnUse">
              <path d="M 45 0 L 0 0 0 45" fill="none" stroke="rgba(126,249,255,0.08)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="900" height="420" fill="#0d2342" />
          <rect width="900" height="420" fill="url(#tourGrid)" />

          {/* Stylized continent silhouettes */}
          <path d="M80 120 Q150 70 240 110 Q275 180 220 265 Q150 320 115 260 Q65 210 80 120 Z" fill="#1b436e" opacity="0.88" />
          <path d="M320 85 Q430 60 540 95 Q590 155 545 235 Q455 280 390 250 Q310 215 320 85 Z" fill="#1b436e" opacity="0.88" />
          <path d="M585 110 Q720 80 825 145 Q845 255 765 315 Q660 330 605 265 Q560 190 585 110 Z" fill="#1b436e" opacity="0.88" />
          <path d="M210 295 Q285 285 310 340 Q275 390 215 365 Z" fill="#1b436e" opacity="0.85" />

          {/* Red corkboard strings connecting stops */}
          {connections.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={stops[a].x}
              y1={stops[a].y}
              x2={stops[b].x}
              y2={stops[b].y}
              stroke="#ef4444"
              strokeWidth="3"
              strokeDasharray="7 6"
              opacity="0.86"
            />
          ))}

          {/* Interactive pins */}
          {stops.map((stop) => (
            <g
              key={stop.id}
              className="gx-map-node"
              transform={`translate(${stop.x}, ${stop.y})`}
              role="button"
              tabIndex={0}
              aria-label={isAr ? `${stop.titleAr}${stop.done ? " (مكتملة)" : ""}` : stop.titleEn}
              onClick={() => onSelectStop(stop.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectStop(stop.id);
                }
              }}
            >
              <circle r="28" fill="rgba(12, 26, 52, 0.85)" stroke={stop.done ? "#34d399" : stop.color} strokeWidth="3.5" />
              <circle r="11" fill={stop.done ? "#34d399" : stop.color} />
              {stop.done && (
                <text y="5" textAnchor="middle" fill="#06221b" fontSize="14" fontWeight="900">
                  ✓
                </text>
              )}
              <rect x="-78" y="34" width="156" height="30" rx="8" fill="rgba(9, 16, 36, 0.92)" stroke={stop.color} strokeWidth="1" />
              <text y="54" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="800" fontFamily="system-ui, sans-serif">
                {isAr ? stop.titleAr : stop.titleEn}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
