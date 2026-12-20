import { useId } from "react";
import type { PortalIndex } from "./PortalScreen";

export default function ComicScene({ mission, frame, choice }: { mission: PortalIndex; frame: number; choice: number | null }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const safeMission: PortalIndex =
    mission === 1 || mission === 2 || mission === 3 || mission === 4 || mission === 5 ? mission : 0;
  const safeFrame = Number.isInteger(frame) ? Math.max(0, Math.min(4, frame)) : 0;
  const safeChoice = choice === 0 || choice === 1 ? choice : null;
  const colors = [
    ["#173d50", "#79aa85", "#ffe198"],
    ["#382049", "#bd6446", "#ffbb66"],
    ["#262654", "#715299", "#91e8ff"],
    ["#041d2c", "#0f766e", "#fde047"],
    ["#0a2540", "#0284c7", "#7ef9ff"],
    ["#062b24", "#059669", "#fbbf24"],
  ][safeMission];
  const close = safeFrame === 1 || safeFrame === 3;
  const hero = close ? { x: 15, y: 12, w: 150, h: 390 }
    : safeFrame === 2 ? { x: 34, y: 28, w: 72, h: 188 }
    : safeFrame === 4 ? { x: 137, y: 32, w: 65, h: 170 } : { x: 106, y: 18, w: 78, h: 204 };
  const sceneNames = [
    "وادي الفطر مع أدهم وماريو",
    "أدهم والنمر الناري",
    "أدهم والروبوت في ورشة الضوء",
    "أدهم في سباق الطريق السريع",
    "أدهم وروبوتي في مغامرة الروبوت المفقود",
    "أدهم وأصدقاؤه في الغابة السحرية",
  ];
  const frameNames = ["بداية المغامرة", "اكتشاف جديد", "لحظة الاختيار", "نتيجة الاختيار", "الاستعداد للتحدي"];
  const frameDescriptions: Record<PortalIndex, string[]> = {
    0: ["أدهم يستكشف وادي الفطر بين التلال.", "يلتقي أدهم ماريو في الوادي.", "يظهر أمام أدهم طريقان للاختيار.", safeChoice === 0 ? "علامة نجاح تلخص اختيار أدهم." : "نجمة مضيئة تلخص فكرة أدهم.", "بوابة مضيئة تدعو أدهم إلى التحدي."],
    1: ["لهيب دافئ يحيط بأدهم حين يشعر بالغضب.", "تظهر علامات تساعد أدهم على التوقف وأخذ نفس.", "يختار أدهم طريقة لتهدئة نفسه.", "علامة مضيئة تبرز نتيجة اختيار أدهم.", "حلقة مضيئة تستعد لعبور الطائرة."],
    2: ["يرى أدهم روبوتًا صغيرًا قرب جسر ناقص.", "يشير الروبوت إلى الجسر الذي يحتاج إصلاحًا.", "يفكر أدهم والروبوت في طريقة للمساعدة.", "علامة مضيئة تلخص قرار أدهم.", "يستعد أدهم والروبوت لإكمال التحدي."],
    3: ["عربية التيربو الخضراء تنطلق على الطريق السريع.", "الطريق يتوسع من حارتين إلى أربع حارات.", "يختار أدهم بين الطريق السريع والمدينة.", "صناديق التطوير السري والعملات الذهبية تلمع.", "يستعد أدهم للسباق ضد الوقت."],
    4: ["يكشف أدهم عن روبوتي صديقه الآلي الجديد في المختبر.", "ينطلق روبوتي بسرعة نحو المدينة وتبدأ إشارة التتبع.", "يختار أدهم طريقه للبحث عن روبوتي.", "يعثر أدهم على روبوتي يلعب بالكرة في حديقة المدينة.", "يستعد أدهم لتحدي استعادة روبوتي إلى بوابة المختبر."],
    5: ["أدهم وأصدقاؤه يستكشفون الغابة السحرية ذات الأشجار الضخمة.", "يلتقون الطائر الملون حارس الغابة ويطلب مساعدتهم.", "يختار أدهم كيف يواجه تحديات الغابة.", "يعبرون النهر ويحلّون ألغاز المخلوقات السحرية.", "يعيدون الجواهر السحرية أمام الكهف ويحتفلون مع الطائر."],
  };
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  return <svg className="comic-scene" viewBox="0 0 320 230" role="img" aria-labelledby={`${titleId} ${descriptionId}`}>
    <title id={titleId}>{`${sceneNames[safeMission]} · ${frameNames[safeFrame]}`}</title>
    <desc id={descriptionId}>{frameDescriptions[safeMission][safeFrame]}</desc>
    <defs>
      <linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor={colors[0]} /><stop offset="1" stopColor={colors[1]} /></linearGradient>
      <pattern id={`${id}-dots`} width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill={colors[2]} opacity=".22" /></pattern>
      <clipPath id={`${id}-clip`}><rect width="320" height="230" /></clipPath>
    </defs>
    <g clipPath={`url(#${id}-clip)`}>
      <rect width="320" height="230" fill={`url(#${id}-sky)`} />
      <circle cx="252" cy="39" r="32" fill={colors[2]} opacity=".55" />
      <path d="M0 117l43-39 39 29 51-53 49 55 43-35 95 43v113H0z" fill={colors[0]} opacity=".85" />
      <path d="M0 155l51-34 47 28 50-27 57 27 53-38 62 37v82H0z" fill={colors[1]} />
      <path d="M0 176q90-25 164 0t156-8v62H0z" fill={colors[0]} />
      <rect width="320" height="230" fill={`url(#${id}-dots)`} />
      {safeFrame === 0 && <g opacity=".65" stroke={colors[2]} fill="none" strokeWidth="1.5">
        <path d="M0 35l53 16M0 54l34 8m286-32-40 17m40 5-24 10" />
      </g>}
      {safeFrame === 2 && <g fill={colors[2]} opacity=".8">
        <path d="M145 97l31-19 30 19-30 20z" /><path d="M223 102l31-19 30 19-30 20z" />
        <path d="M177 122l-18 16m95-11 17 12" stroke={colors[2]} strokeWidth="2" fill="none" />
      </g>}
      {safeFrame === 3 && safeChoice !== null && <g transform={safeChoice === 0 ? "translate(190 48)" : "translate(205 53)"} fill={colors[2]} stroke="#26304b" strokeWidth="2">
        {safeChoice === 0 ? <><circle r="15" /><path d="M-8 0l6 7 12-15" fill="none" strokeWidth="3" /></>
          : <><path d="M0-18l5 12 13 2-10 9 3 14L0 12l-12 7 3-14-9-9 13-2z" /></>}
      </g>}
      {safeFrame === 4 && <g fill="none" stroke={colors[2]}>
        <ellipse cx="160" cy="112" rx="57" ry="90" strokeWidth="5" opacity=".65" />
        <ellipse cx="160" cy="112" rx="65" ry="96" strokeDasharray="4 7" strokeWidth="2" />
      </g>}
      {safeFrame === 1 && <g fill="#fff1ce" stroke="#26304b" strokeWidth="2" opacity=".9">
        <path d="M194 20q-15 0-15 14t15 14h24l12 12-3-15q12-4 12-14t-15-11z" />
        <circle cx="194" cy="34" r="2" /><circle cx="207" cy="34" r="2" /><circle cx="220" cy="34" r="2" />
      </g>}
      {safeMission === 0 && (
        <image
          href="/assets/aistudio/1797744144772_44573e26.jpg"
          x="0"
          y={safeFrame === 0 ? -95 : safeFrame === 1 ? -190 : safeFrame === 2 ? -255 : safeFrame === 3 ? -220 : -295}
          width="320"
          height="569"
          preserveAspectRatio="xMidYMid slice"
        />
      )}
      {safeMission === 1 && (
        <svg
          x="0"
          y="0"
          width="320"
          height="230"
          viewBox={
            safeFrame === 0
              ? "115 0 645 315"
              : safeFrame === 1
                ? "115 215 645 365"
                : safeFrame === 2
                  ? "115 555 645 330"
                  : safeFrame === 3
                    ? "240 580 515 290"
                    : "115 845 645 300"
          }
          preserveAspectRatio="xMidYMid slice"
        >
          <image href="/assets/aistudio/1797745498782_795c326d.jpg" x="0" y="0" width="864" height="1145" />
        </svg>
      )}
      {safeMission === 2 && <>
        <path d="M0 162h74l40 27h86l40-27h80v68H0z" fill="#303658" />
        <path d="M12 165h58l35 25m109 0 31-25h64" stroke="#a9a4e7" strokeWidth="4" fill="none" />
        <g transform={close ? "translate(255 120) scale(1.3)" : "translate(233 163)"}>
          <path d="M-19 13q0-20 19-20t19 20v17h-38z" fill="#8ab9d5" stroke="#354971" strokeWidth="2" />
          <rect x="-21" y="-24" width="42" height="28" rx="11" fill="#1b3155" stroke="#8beaff" strokeWidth="3" />
          <circle cx="-8" cy="-10" r="4" fill="#8beaff" /><circle cx="8" cy="-10" r="4" fill="#8beaff" />
          <path d="M-17 13l-15-10m49 10L32 3" stroke="#a4d8ed" strokeWidth="5" strokeLinecap="round" />
        </g>
      </>}
      {safeMission === 2 && (
        <image href="/assets/adham-home-portrait.png" x={hero.x} y={hero.y} width={hero.w} height={hero.h} preserveAspectRatio="xMidYMin meet" />
      )}
      {safeMission === 3 && (
        <svg
          x="0"
          y="0"
          width="320"
          height="230"
          viewBox={
            safeFrame === 0
              ? "205 515 326 240"
              : safeFrame === 1
                ? "195 215 346 250"
                : safeFrame === 2
                  ? "60 360 616 440"
                  : safeFrame === 3
                    ? "70 675 596 420"
                    : "185 385 366 260"
          }
          preserveAspectRatio="xMidYMid slice"
        >
          <image href="/assets/aistudio/Gallery_1797769373185_05f69d7c.jpg" x="0" y="0" width="736" height="1104" />
        </svg>
      )}
      {safeMission === 4 && (
        <image
          href={
            safeFrame === 0
              ? "/assets/aistudio/Meta_AI_938446604_1736504401148517_8259272878692196472_n_20261220_235035_e8892094.webp"
              : safeFrame <= 2
                ? "/assets/aistudio/Meta_AI_936119171_1728014492146938_5740331438714637788_n_20261221_000014_3183f80d.webp"
                : safeFrame === 3
                  ? "/assets/aistudio/Meta_AI_932719259_1944755996894741_3952152385229216669_n_20261220_235445_f49e98c9.webp"
                  : "/assets/aistudio/Meta_AI_932420405_1747761007361086_1840276720985698535_n_20261220_235223_24b62b3d.webp"
          }
          x="0"
          y="0"
          width="320"
          height="230"
          preserveAspectRatio="xMidYMid slice"
        />
      )}
      {safeMission === 5 && (
        <image
          href={
            safeFrame === 0
              ? "/assets/aistudio/Meta_AI_934327292_1856795135608224_1445892233824637319_n_20261220_234530_fed07c72.webp"
              : safeFrame <= 3
                ? "/assets/aistudio/Meta_AI_932420027_1198606529353879_4063209570223273342_n_20261220_234749_fab0ee69.webp"
                : "/assets/aistudio/Meta_AI_933671277_1131620846544700_8825061779383328678_n_20261220_234416_c4a58bfa.webp"
          }
          x="0"
          y="0"
          width="320"
          height="230"
          preserveAspectRatio="xMidYMid slice"
        />
      )}
      <path d="M0 218l320-13v25H0z" fill="#11182c" opacity=".22" />
    </g>
  </svg>;
}
