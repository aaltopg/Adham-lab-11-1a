import { useEffect, useRef, useState } from "react";
import { CORKBOARD_ARTWORK, GALLERY_ROBOTS_BEST_KEY } from "./labGalleryData";
import "./gallery-extras.css";

type HiddenTarget = {
  id: string;
  labelAr: string;
  labelEn: string;
  hintAr: string;
  hintEn: string;
  x: number;
  y: number;
  kind: "bot" | "dragon";
  color: string;
};

const TARGETS: readonly HiddenTarget[] = [
  { id: "r1", labelAr: "روبوت السماعة", labelEn: "Lab Bot", hintAr: "فوق ناحية الشمال", hintEn: "Upper left corner", x: 112, y: 120, kind: "bot", color: "#67e8f9" },
  { id: "r2", labelAr: "التنين الأزرق", labelEn: "Blue Dragon", hintAr: "قريب من نص الصورة فوق", hintEn: "Top center left", x: 245, y: 175, kind: "dragon", color: "#38bdf8" },
  { id: "r3", labelAr: "روبوت الشرارة", labelEn: "Spark Bot", hintAr: "جنب اليمين فوق", hintEn: "Upper right side", x: 840, y: 138, kind: "bot", color: "#facc15" },
  { id: "r4", labelAr: "التنين الأخضر", labelEn: "Mint Dragon", hintAr: "على الحافة الشمال في النص", hintEn: "Middle left edge", x: 88, y: 385, kind: "dragon", color: "#34d399" },
  { id: "r5", labelAr: "روبوت الخريطة", labelEn: "Map Bot", hintAr: "وسط اللوحة ناحية اليمين", hintEn: "Center right", x: 642, y: 375, kind: "bot", color: "#c084fc" },
  { id: "r6", labelAr: "التنين الناري", labelEn: "Fire Dragon", hintAr: "تحت شوية ناحية الشمال", hintEn: "Lower left area", x: 210, y: 552, kind: "dragon", color: "#fb923c" },
  { id: "r7", labelAr: "روبوت التروس", labelEn: "Gear Bot", hintAr: "تحت في النص تقريبًا", hintEn: "Bottom center", x: 506, y: 540, kind: "bot", color: "#60a5fa" },
  { id: "r8", labelAr: "روبوت الكأس", labelEn: "Trophy Bot", hintAr: "تحت ناحية اليمين", hintEn: "Lower right corner", x: 868, y: 525, kind: "bot", color: "#fde047" },
];

const ROUND_SECONDS = 45;

type Props = {
  isAr: boolean;
  previewOnly?: boolean;
  onScoreSaved?: (best: number) => void;
};

export default function FindRobotsMiniGame({ isAr, previewOnly = false, onScoreSaved }: Props) {
  const [phase, setPhase] = useState<"ready" | "playing" | "done">("ready");
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [hintText, setHintText] = useState("");
  const [bestFound, setBestFound] = useState(() => {
    if (previewOnly || typeof window === "undefined") return 0;
    try {
      const n = Number(localStorage.getItem(GALLERY_ROBOTS_BEST_KEY) ?? 0);
      return Number.isFinite(n) && n >= 0 ? Math.min(TARGETS.length, Math.floor(n)) : 0;
    } catch {
      return 0;
    }
  });
  const audioRef = useRef<AudioContext | null>(null);

  const playPop = (freq: number) => {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      if (!audioRef.current) audioRef.current = new AudioCtx();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      /* Audio optional */
    }
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase("done");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const persistBest = (count: number) => {
    if (count > bestFound) {
      setBestFound(count);
      onScoreSaved?.(count);
      if (!previewOnly) {
        try {
          localStorage.setItem(GALLERY_ROBOTS_BEST_KEY, String(count));
        } catch {
          /* Optional save */
        }
      }
    }
  };

  const startGame = () => {
    setFoundIds([]);
    setTimeLeft(ROUND_SECONDS);
    setHintText("");
    setPhase("playing");
    playPop(523);
  };

  const handleFind = (target: HiddenTarget) => {
    if (phase !== "playing" || foundIds.includes(target.id)) return;
    const next = [...foundIds, target.id];
    setFoundIds(next);
    setHintText(isAr ? `لقيت ${target.labelAr}!` : `Found ${target.labelEn}!`);
    playPop(680 + next.length * 45);
    persistBest(next.length);
    if (next.length === TARGETS.length) {
      setPhase("done");
      playPop(1047);
    }
  };

  const showHint = () => {
    const remaining = TARGETS.find((t) => !foundIds.includes(t.id));
    if (!remaining) return;
    setHintText(isAr ? `تلميح: دوّر على ${remaining.labelAr} — ${remaining.hintAr}` : `Hint: ${remaining.hintEn}`);
  };

  return (
    <div className="gx-wrap" data-stage="find-robots-game">
      <div className="gx-head">
        <div>
          <h2>{isAr ? "اعثر على الروبوتات والتنانين" : "FIND THE ROBOTS"}</h2>
          <p>
            {isAr
              ? "اضغط على الروبوتات والتنانين الصغيرة المختبئة داخل لوحة المعرض قبل انتهاء الوقت."
              : "Tap all 8 hidden mini-robots and baby dragons on the corkboard before time runs out."}
          </p>
        </div>
        <p className="gx-meta">
          <span>{isAr ? `الوقت: ${timeLeft} ث` : `Time: ${timeLeft}s`}</span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? `تم العثور: ${foundIds.length}/${TARGETS.length}` : `Found: ${foundIds.length}/${TARGETS.length}`}</span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? `الأفضل: ${bestFound}/${TARGETS.length}` : `Best: ${bestFound}/${TARGETS.length}`}</span>
        </p>
      </div>

      <div className="gx-find-layout">
        <div className="gx-find-board">
          <svg
            className="gx-find-svg"
            viewBox="0 0 960 640"
            role="img"
            aria-label={isAr ? "لوحة البحث عن الروبوتات المختبئة" : "Hidden robots search board"}
          >
            <image
              href={CORKBOARD_ARTWORK}
              x="0"
              y="0"
              width="960"
              height="640"
              preserveAspectRatio="xMidYMid slice"
            />
            <rect x="0" y="0" width="960" height="640" fill="rgba(8, 15, 36, 0.22)" pointerEvents="none" />

            {TARGETS.map((target) => {
              const found = foundIds.includes(target.id);
              return (
                <g
                  key={target.id}
                  className="gx-find-target"
                  transform={`translate(${target.x}, ${target.y})`}
                  opacity={phase === "ready" ? 0.55 : found ? 1 : 0.78}
                  role="button"
                  tabIndex={0}
                  aria-label={isAr ? target.labelAr : target.labelEn}
                  onClick={() => handleFind(target)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleFind(target);
                    }
                  }}
                >
                  {found && <circle r="34" fill="rgba(52,211,153,0.28)" stroke="#34d399" strokeWidth="4" />}
                  {!found && phase === "playing" && (
                    <circle r="28" fill="rgba(12,24,48,0.42)" stroke={target.color} strokeWidth="2" strokeDasharray="4 4" />
                  )}
                  {target.kind === "bot" ? (
                    <g>
                      <line x1="0" y1="-22" x2="0" y2="-13" stroke={target.color} strokeWidth="3" />
                      <circle cx="0" cy="-24" r="3.5" fill={target.color} />
                      <rect x="-15" y="-13" width="30" height="22" rx="7" fill="#0f172a" stroke={target.color} strokeWidth="2.5" />
                      <circle cx="-6" cy="-2" r="3.5" fill={target.color} />
                      <circle cx="6" cy="-2" r="3.5" fill={target.color} />
                      <rect x="-9" y="11" width="18" height="10" rx="4" fill={target.color} />
                    </g>
                  ) : (
                    <g>
                      <path d="M-22 2 L-8 -8 L-10 8 Z" fill={target.color} opacity="0.88" />
                      <path d="M22 2 L8 -8 L10 8 Z" fill={target.color} opacity="0.88" />
                      <circle cx="0" cy="-2" r="14" fill="#0f172a" stroke={target.color} strokeWidth="2.5" />
                      <polygon points="-8,-14 -4,-23 0,-14" fill={target.color} />
                      <polygon points="8,-14 4,-23 0,-14" fill={target.color} />
                      <circle cx="-5" cy="-3" r="3" fill="#fde047" />
                      <circle cx="5" cy="-3" r="3" fill="#fde047" />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <aside className="gx-find-panel">
          {phase === "ready" && (
            <button type="button" className="gallery-btn gallery-btn--cta" onClick={startGame}>
              {isAr ? "ابدأ البحث الآن ▶" : "Start Searching ▶"}
            </button>
          )}
          {phase === "playing" && (
            <button type="button" className="gallery-btn" onClick={showHint}>
              {isAr ? "أعطني تلميحًا" : "Show Hint"}
            </button>
          )}
          {phase === "done" && (
            <button type="button" className="gallery-btn gallery-btn--cta" onClick={startGame}>
              {isAr ? "العب مرة أخرى ↻" : "Play Again ↻"}
            </button>
          )}

          {hintText && (
            <p className="gx-meta" role="status" aria-live="polite" style={{ color: "#fde047" }}>
              {hintText}
            </p>
          )}

          {phase === "done" && (
            <p className="gx-meta" role="status" style={{ color: "#6ee7b7", fontWeight: 700 }}>
              {foundIds.length === TARGETS.length
                ? isAr
                  ? "ممتاز يا بطل! لقيت كل الروبوتات والتنانين!"
                  : "Awesome! You found all 8!"
                : isAr
                  ? `انتهى الوقت! لقيت ${foundIds.length} من ${TARGETS.length}.`
                  : `Time up! Found ${foundIds.length}/${TARGETS.length}.`}
            </p>
          )}

          <div className="gx-find-list">
            {TARGETS.map((t) => {
              const found = foundIds.includes(t.id);
              return (
                <div key={t.id} className={`gx-find-item${found ? " gx-find-item--found" : ""}`}>
                  {found ? "✓ " : "· "}
                  {isAr ? t.labelAr : t.labelEn}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
