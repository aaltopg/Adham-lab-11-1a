import { useId } from "react";

export default function PortalArtwork({ scene }: { scene: 0 | 1 | 2 | 3 | 4 | 5 }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const colors = ["#56f6b2", "#ff9a54", "#ca83ff", "#2dd4bf", "#38bdf8", "#10b981"];
  const color = colors[scene];
  const ref = (name: string) => `url(#${id}-${name})`;
  return <svg className="portal-art" viewBox="0 0 220 270" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-sky`} x2="0" y2="1">
        <stop stopColor={["#123e48", "#3a1634", "#281646", "#062030", "#0a2540", "#062b24"][scene]} />
        <stop offset="1" stopColor={["#7eaa77", "#ba603b", "#684e95", "#0f766e", "#0284c7", "#059669"][scene]} />
      </linearGradient>
      <linearGradient id={`${id}-metal`} x2="0.8" y2="1">
        <stop stopColor="#66839e" /><stop offset=".4" stopColor="#182940" /><stop offset=".7" stopColor="#344a69" /><stop offset="1" stopColor="#111b30" />
      </linearGradient>
      <clipPath id={`${id}-clip`}><ellipse cx="110" cy="120" rx="72" ry="94" /></clipPath>
      <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4" /></filter>
    </defs>
    <ellipse cx="110" cy="242" rx="86" ry="15" fill="#070d1b" opacity=".8" />
    <path d="M24 225l14-13h144l15 13-7 17q-80 19-159 0z" fill={ref("metal")} stroke="#6785a5" />
    <ellipse cx="110" cy="224" rx="87" ry="17" fill="#1b3048" stroke={color} strokeWidth="2" />
    <ellipse cx="110" cy="223" rx="69" ry="10" fill={color} opacity=".3" />
    <path d="M39 238l27 5m88 0 27-5" stroke={color} strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="110" cy="120" rx="81" ry="103" fill="#111e34" stroke="#657b98" strokeWidth="7" />
    <g clipPath={ref("clip")}>
      <path d="M30 20h160v203H30z" fill={ref("sky")} />
      {scene === 0 && (
        <image
          href="/assets/aistudio/1797744144772_44573e26.jpg"
          x="32"
          y="22"
          width="156"
          height="198"
          preserveAspectRatio="xMidYMid slice"
        />
      )}
      {scene === 1 && <>
        <rect x="30" y="20" width="160" height="203" fill={ref("sky")} />
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={43 + (i * 37) % 139} cy={29 + (i * 23) % 172} r={i % 3 === 0 ? 1.6 : .9} fill="#ffd58a" opacity=".75" />)}
        <svg x="26" y="42" width="168" height="156" viewBox="290 220 455 340" preserveAspectRatio="xMidYMid slice">
          <image href="/assets/aistudio/1797745498782_795c326d.jpg" x="0" y="0" width="864" height="1145" />
        </svg>
        <path d="M26 42h168M26 198h168" stroke="#ffb267" strokeWidth="2" opacity=".7" />
      </>}
      {scene === 2 && <>
        <path d="M25 155l31-40 20 18 24-42 30 33 19-34 43 61v72H25z" fill="#332457" />
        <path d="M35 195l28-39 28 13 22-26 34 26 45-17v73H30z" fill="#492e69" />
        {[ [62,162,1], [104,140,1.25], [149,163,.9], [174,183,.7], [43,185,.6] ].map(([x,y,s],i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 20l-12-22 4-22 11-12 12 15 2 21z" fill="#9b72e8" stroke="#d3aaff" />
          <path d="M3-36l3 30-6 26-12-22 4-22z" fill="#65c9f4" opacity=".8" /><path d="M6-6l9-15 2 21L0 20z" fill="#6944bb" />
        </g>)}
        <path d="M30 204q80-27 160 0l-7 21H37z" fill="#282045" /><path d="M39 207q70-20 143 0" fill="none" stroke="#b787ff" />
        <g transform="translate(111 174)">
          <path d="M-17 13q-1-17 17-17t17 17v11h-34z" fill="#82b7d2" stroke="#294668" />
          <rect x="-16" y="-19" width="32" height="22" rx="10" fill="#182c4b" stroke="#81dcff" strokeWidth="2" />
          <circle cx="-6" cy="-8" r="3" fill="#76f4ff" /><circle cx="6" cy="-8" r="3" fill="#76f4ff" />
          <path d="M-13 11l-13-8m39 8L26 3" stroke="#a7d9ed" strokeWidth="4" strokeLinecap="round" />
        </g>
      </>}
      {scene === 3 && (
        <svg x="28" y="20" width="164" height="202" viewBox="235 280 265 690" preserveAspectRatio="xMidYMid slice">
          <image href="/assets/aistudio/Gallery_1797769373185_05f69d7c.jpg" x="0" y="0" width="736" height="1104" />
        </svg>
      )}
      {scene === 4 && (
        <image
          href="/assets/aistudio/Meta_AI_938446604_1736504401148517_8259272878692196472_n_20261220_235035_e8892094.webp"
          x="28"
          y="20"
          width="164"
          height="202"
          preserveAspectRatio="xMidYMid slice"
        />
      )}
      {scene === 5 && (
        <image
          href="/assets/aistudio/Meta_AI_934327292_1856795135608224_1445892233824637319_n_20261220_234530_fed07c72.webp"
          x="28"
          y="20"
          width="164"
          height="202"
          preserveAspectRatio="xMidYMid slice"
        />
      )}
    </g>
    <ellipse cx="110" cy="120" rx="75" ry="97" fill="none" stroke={color} strokeWidth="9" opacity=".7" filter={ref("glow")} />
    <ellipse cx="110" cy="120" rx="75" ry="97" fill="none" stroke={color} strokeWidth="3" />
    <ellipse cx="110" cy="120" rx="82" ry="104" fill="none" stroke={color} strokeWidth="1" strokeDasharray="5 8" opacity=".7" />
    {[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={110 + 82 * Math.cos(i * Math.PI / 3)} cy={120 + 104 * Math.sin(i * Math.PI / 3)} r="2.5" fill={color} />)}
  </svg>;
}
