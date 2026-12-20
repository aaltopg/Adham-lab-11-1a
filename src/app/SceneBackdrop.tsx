import { useId } from "react";

type SceneKind = "lab" | "wadi" | "wind" | "workshop";

const sceneLabels: Record<SceneKind, string> = {
  lab: "معمل أدهم",
  wadi: "بوابة الوادي",
  wind: "ممر الرياح",
  workshop: "ورشة الضوء",
};

export default function SceneBackdrop({ scene }: { scene: SceneKind }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const warm = scene === "wadi";
  const violet = scene === "workshop";
  const accent = violet ? "#cb83ff" : warm ? "#ffc66b" : "#65eaff";
  return <div className={`scene-art scene-${scene}`} role="img" aria-label={`خلفية: ${sceneLabels[scene]}`}>
    <svg viewBox="0 0 720 220" preserveAspectRatio="xMidYMid meet" focusable="false">
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1">
          <stop stopColor={violet ? "#25194a" : "#152b4d"} />
          <stop offset="1" stopColor={warm ? "#65546a" : "#10182f"} />
        </linearGradient>
        <linearGradient id={`${id}rock`} x2="0.7" y2="1">
          <stop stopColor="#415875" /><stop offset="1" stopColor="#17253c" />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop stopColor={accent} stopOpacity=".5" /><stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}grid`} width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M36 0H0V36" fill="none" stroke="#9bdfff" strokeOpacity=".12" />
        </pattern>
      </defs>
      <path fill={`url(#${id}sky)`} d="M0 0h720v220H0z" />
      <path fill={`url(#${id}grid)`} d="M0 0h720v220H0z" />
      {Array.from({ length: 28 }, (_, i) => <circle key={i} cx={(i * 97 + 23) % 720} cy={(i * 37 + 11) % 118} r={i % 4 === 0 ? 1.8 : 1} fill="#d6f7ff" opacity=".65" />)}
      {warm || scene === "wind" ? <>
        <circle cx="501" cy="59" r="57" fill={`url(#${id}glow)`} />
        <path d="M0 131l67-51 43 22 63-55 73 74 54-34 80 65 63-53 51 23 63-67 60 48 42-17 61 48v86H0z" fill="#263b59" />
        <path d="M0 146l78-39 56 33 68-44 56 44 49-14 71 47 77-45 49 12 72-50 61 31 83 27v72H0z" fill={`url(#${id}rock)`} />
        <path d="M0 171l94-21 63 30 70-20 77 29 67-22 58 19 77-30 65 18 73-24 76 16v54H0z" fill="#17253c" />
        {scene === "wind" && <g fill="none" stroke={accent} strokeWidth="2" opacity=".75">
          <path d="M100 66c65-24 91 21 151-4s93-18 132-5" />
          <path d="M290 89c54-19 78 9 125-7s84-15 130-8" />
          <path d="M420 42c42-13 83 10 125-4s62-8 88-4" />
        </g>}
      </> : <>
        <path d="M0 0l115 44v117L0 201zm720 0L605 44v117l115 40z" fill="#20344f" stroke="#49637c" strokeWidth="2" />
        <path d="M0 30l85 30v85L0 173zm720 0l-85 30v85l85 28z" fill="#17263e" stroke={accent} strokeOpacity=".45" />
        <path d="M0 193l220-46h280l220 46v27H0z" fill="#1b2b44" />
        <path d="M0 214l250-65m-85 71 116-71m439 65-250-65m85 71-116-71M0 194h720" stroke="#6586a1" strokeOpacity=".45" fill="none" />
        <path d="M18 45l58 20m-58 10 58 15m-58 10 58 9m568-54 58-20m-58 35 58-15m-58 30 58-9" stroke={accent} strokeWidth="3" opacity=".65" />
      </>}
      <ellipse cx="360" cy="185" rx="123" ry="31" fill={`url(#${id}glow)`} />
      <path d="M315 171V89q0-43 45-43t45 43v82" fill="#10182f" stroke="#344b65" strokeWidth="13" />
      <path d="M320 171V89q0-37 40-37t40 37v82" fill="none" stroke={accent} strokeWidth="4" />
      <path d="M331 164V91q0-27 29-27t29 27v73" fill={`url(#${id}glow)`} opacity=".8" />
      <path d="M299 175h122l-13 10h-96z" fill="#344b65" stroke={accent} strokeOpacity=".7" />
      <path d="M346 111l14-19 14 19-14 19z" fill={accent} fillOpacity=".7" stroke="#e1faff" strokeWidth="2" />
    </svg>
    <span className="scene-caption">{sceneLabels[scene]}</span>
  </div>;
}
