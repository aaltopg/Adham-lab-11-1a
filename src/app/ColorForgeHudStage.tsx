import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./color-forge-hud.css";

export const COLOR_FORGE_IMAGE = "/assets/aistudio/image_4b9aa14b.png";

export const COLOR_FORGE_PALETTE = [
  { hex: "#EF4444", ar: "أحمر", cx: 72, cy: 60 },
  { hex: "#F59E0B", ar: "برتقالي", cx: 128, cy: 60 },
  { hex: "#38BDF8", ar: "سماوي", cx: 184, cy: 60 },
  { hex: "#A855F7", ar: "بنفسجي", cx: 240, cy: 60 },
  { hex: "#22C55E", ar: "أخضر", cx: 72, cy: 116 },
  { hex: "#EC4899", ar: "وردي", cx: 128, cy: 116 },
  { hex: "#14B8A6", ar: "تركواز", cx: 184, cy: 116 },
  { hex: "#6366F1", ar: "نيلي", cx: 240, cy: 116 },
] as const;

type Props = {
  color: string;
  brushWidth: number;
  canUndo: boolean;
  onSelectColor: (hex: string) => void;
  onCycleBrush: () => void;
  onUndo: () => void;
  onOpenPainter: () => void;
  onBack: () => void;
};

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function ColorForgeHudStage({
  color,
  brushWidth,
  canUndo,
  onSelectColor,
  onCycleBrush,
  onUndo,
  onOpenPainter,
  onBack,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [notice, setNotice] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    let rafId = 0;
    const animateDepth = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.08;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.08;
      stage.style.setProperty("--px", `${currentRef.current.x.toFixed(2)}px`);
      stage.style.setProperty("--py", `${currentRef.current.y.toFixed(2)}px`);
      rafId = window.requestAnimationFrame(animateDepth);
    };
    rafId = window.requestAnimationFrame(animateDepth);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    targetRef.current.x = Math.max(-1, Math.min(1, nx)) * 18;
    targetRef.current.y = Math.max(-1, Math.min(1, ny)) * 18;
  };

  const handlePointerLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
  };

  const activeColorMeta = COLOR_FORGE_PALETTE.find((entry) => entry.hex.toLowerCase() === color.toLowerCase());
  const brushLabel = brushWidth <= 3 ? "3px" : brushWidth <= 6 ? "6px" : "12px";

  const activateOnKey = (fn: () => void) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fn();
    }
  };

  return (
    <section className="color-forge-shell" dir="rtl" aria-label="واجهة مصنع الألوان 9 إلى 16">
      <div className="color-forge-topbar">
        <button type="button" onClick={onBack}>← العودة للمعمل</button>
        <button type="button" onClick={onOpenPainter}>افتح لوحة الرسم الكاملة ↗</button>
      </div>

      <div
        ref={stageRef}
        className="color-forge-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {imageFailed ? (
          <div className="color-forge-stage__fallback" role="img" aria-label="Color Forge 9:16 Scene">
            <strong>COLOR FORGE</strong>
            <small>Creative Studio</small>
          </div>
        ) : (
          <>
            <img
              className="color-forge-depth-layer color-forge-layer-bg"
              src={COLOR_FORGE_IMAGE}
              alt="Color Forge Background"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
            <img
              className="color-forge-depth-layer color-forge-layer-mid"
              src={COLOR_FORGE_IMAGE}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
            />
          </>
        )}

        <svg
          className="color-forge-hud-svg"
          viewBox="0 0 1080 1920"
          width="1080"
          height="1920"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Color Forge HUD"
        >
          <defs>
            <linearGradient id="cfNeonCyanPurple" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>

            <linearGradient id="cfPanelFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#111C38" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#090F22" stopOpacity="0.88" />
            </linearGradient>

            <filter id="cfGlowSoft" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* شريط علوي: ADHAM LAB11 + COLOR FORGE */}
          <g id="top-hud">
            <g
              className="cf-interactive"
              role="button"
              tabIndex={0}
              aria-label="العودة إلى معمل أدهم"
              onClick={onBack}
              onKeyDown={activateOnKey(onBack)}
            >
              <polygon points="36,34 320,34 352,78 320,122 36,122 18,78" fill="url(#cfPanelFill)" stroke="url(#cfNeonCyanPurple)" strokeWidth="3" />
              <circle cx="72" cy="78" r="20" fill="none" stroke="#67E8F9" strokeWidth="3" />
              <circle cx="72" cy="78" r="7" fill="#67E8F9" />
              <text x="108" y="86" className="cf-title" fontSize="30">ADHAM LAB11</text>
            </g>

            <polygon points="366,26 714,26 742,74 714,132 366,132 338,74" fill="url(#cfPanelFill)" stroke="url(#cfNeonCyanPurple)" strokeWidth="3.5" filter="url(#cfGlowSoft)" />
            <text x="540" y="76" textAnchor="middle" className="cf-title" fontSize="40">COLOR FORGE</text>
            <text x="540" y="109" textAnchor="middle" className="cf-sub" fontSize="18">CREATIVE STUDIO • COLOR THE CREATURE!</text>

            {/* عداد الوقت / المؤقت */}
            <g
              id="btn-timer"
              className="cf-interactive"
              role="button"
              tabIndex={0}
              aria-label={timerRunning ? "إيقاف مؤقت التلوين" : "تشغيل مؤقت التلوين"}
              onClick={() => {
                setTimerRunning((prev) => {
                  const next = !prev;
                  setNotice(next ? "بدأ مؤقت الإبداع!" : `توقف المؤقت عند ${formatTime(elapsed)}.`);
                  return next;
                });
              }}
              onKeyDown={activateOnKey(() => setTimerRunning((prev) => !prev))}
            >
              <circle cx="1014" cy="76" r="34" fill="url(#cfPanelFill)" stroke={timerRunning ? "#22C55E" : "#67E8F9"} strokeWidth="3" />
              <circle cx="1014" cy="80" r="16" fill="none" stroke="#E0F2FE" strokeWidth="2.5" />
              <line x1="1014" y1="80" x2="1022" y2="72" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="1008" y1="58" x2="1020" y2="58" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" />
              {(timerRunning || elapsed > 0) && (
                <text x="1014" y="136" textAnchor="middle" className="cf-sub" fontSize="20">
                  {formatTime(elapsed)}
                </text>
              )}
            </g>
          </g>

          {/* شريط أدوات يسار: لون نشط + حجم الفرشاة + تراجع */}
          <g id="left-tools">
            <rect x="26" y="1140" width="84" height="310" rx="22" fill="url(#cfPanelFill)" stroke="url(#cfNeonCyanPurple)" strokeWidth="2.5" />

            {/* لون الفرشاة الحالي */}
            <g
              id="active-color-swatch"
              className="cf-interactive"
              role="button"
              tabIndex={0}
              aria-label={`اللون النشط ${activeColorMeta?.ar ?? color}`}
              onClick={onOpenPainter}
              onKeyDown={activateOnKey(onOpenPainter)}
            >
              <circle cx="68" cy="1192" r="24" fill={color} stroke="#FFFFFF" strokeWidth="3" />
            </g>

            {/* أيقونة الفرشاة لتغيير الحجم */}
            <g
              id="tool-brush"
              className="cf-interactive"
              role="button"
              tabIndex={0}
              aria-label={`تغيير حجم الفرشاة، الحجم الحالي ${brushLabel}`}
              onClick={() => {
                onCycleBrush();
                setNotice("تم تغيير حجم الفرشاة للوحة الرسم.");
              }}
              onKeyDown={activateOnKey(onCycleBrush)}
            >
              <path d="M52 1286 L82 1256 L90 1264 L60 1294 Z" fill="#E0F2FE" />
              <path d="M52 1286 C45 1292 44 1301 49 1306 C54 1311 63 1310 69 1303 Z" fill={color} />
            </g>

            <text x="68" y="1338" textAnchor="middle" className="cf-sub" fontSize="15">Brush Size</text>
            <text x="68" y="1360" textAnchor="middle" className="cf-sub" fontSize="15">{brushLabel}</text>

            {/* تراجع */}
            <g
              id="tool-undo"
              className="cf-interactive"
              role="button"
              tabIndex={0}
              aria-label="تراجع عن آخر تعديل"
              style={{ opacity: canUndo ? 1 : 0.45 }}
              onClick={() => {
                if (canUndo) {
                  onUndo();
                  setNotice("تم التراجع عن آخر تعديل.");
                } else {
                  setNotice("مفيش تعديلات للتراجع عنها دلوقتي.");
                }
              }}
              onKeyDown={activateOnKey(onUndo)}
            >
              <path d="M54 1394 C44 1394 38 1402 40 1412 C42 1420 50 1425 58 1425 L78 1425" fill="none" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
              <polyline points="54,1385 45,1394 54,1403" fill="none" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>

          {/* لوحة الألوان السفلية اليمنى */}
          <g id="color-palette" transform="translate(760, 1410)">
            <polygon points="24,18 282,18 296,88 282,158 24,158 8,88" fill="url(#cfPanelFill)" stroke="url(#cfNeonCyanPurple)" strokeWidth="3" />
            {COLOR_FORGE_PALETTE.map((swatch) => {
              const selected = swatch.hex.toLowerCase() === color.toLowerCase();
              return (
                <g
                  key={swatch.hex}
                  className="cf-interactive"
                  role="button"
                  tabIndex={0}
                  aria-label={`اختيار لون ${swatch.ar}`}
                  aria-pressed={selected}
                  onClick={() => {
                    onSelectColor(swatch.hex);
                    setNotice(`تم اختيار اللون: ${swatch.ar}`);
                  }}
                  onKeyDown={activateOnKey(() => onSelectColor(swatch.hex))}
                >
                  {selected && (
                    <circle cx={swatch.cx} cy={swatch.cy} r="25" fill="none" stroke="#67E8F9" strokeWidth="3.5" />
                  )}
                  <circle cx={swatch.cx} cy={swatch.cy} r="19" fill={swatch.hex} stroke="#FFF" strokeWidth="2" />
                </g>
              );
            })}
          </g>

          {/* زر الدعوة للتلوين بالأسفل */}
          <g
            id="cta-tap-to-paint"
            className="cf-interactive"
            filter="url(#cfGlowSoft)"
            role="button"
            tabIndex={0}
            aria-label="اضغط لبدء التلوين"
            onClick={onOpenPainter}
            onKeyDown={activateOnKey(onOpenPainter)}
          >
            <polygon points="340,1695 740,1695 772,1748 740,1801 340,1801 308,1748" fill="url(#cfPanelFill)" stroke="url(#cfNeonCyanPurple)" strokeWidth="3.5" />
            <text x="540" y="1742" textAnchor="middle" className="cf-title" fontSize="30">TAP TO PAINT</text>
            <text x="540" y="1768" textAnchor="middle" className="cf-sub" fontSize="16">OR</text>
            <text x="540" y="1789" textAnchor="middle" className="cf-sub" fontSize="17">SELECT COLOR</text>
          </g>
        </svg>
      </div>

      <p className="color-forge-status" role="status" aria-live="polite">
        {notice || `اللون الحالي: ${activeColorMeta?.ar ?? color} · حجم الفرشاة: ${brushLabel} — اضغط TAP TO PAINT للتلوين.`}
      </p>
    </section>
  );
}
