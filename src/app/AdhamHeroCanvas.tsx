import { useState } from "react";
import "./adham-hero.css";

export type AdhamHeroMode = "explorer" | "inventor" | "champion";
export type AdhamExpression = "neutral" | "happy" | "excited" | "curious" | "determined" | "surprised" | "thinking" | "laughing";

export const ADHAM_HERO_ASSETS: Record<AdhamHeroMode, string> = {
  explorer: "/assets/explorer.png",
  inventor: "/assets/inventor.png",
  champion: "/assets/champion.png",
};

const modeLabels: Record<AdhamHeroMode, string> = {
  explorer: "المستكشف",
  inventor: "المخترع",
  champion: "البطل",
};

const expressionLabels: Record<AdhamExpression, string> = {
  neutral: "هادئ",
  happy: "سعيد",
  excited: "متحمس",
  curious: "فضولي",
  determined: "مصمم",
  surprised: "متفاجئ",
  thinking: "يفكر",
  laughing: "يضحك",
};

type Props = {
  mode: AdhamHeroMode;
  expression?: AdhamExpression;
  assetAvailable?: boolean;
};

export default function AdhamHeroCanvas({ mode, expression = "happy", assetAvailable = false }: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const label = `الشخصية — ${modeLabels[mode]} — ${expressionLabels[expression]}`;
  const showArt = assetAvailable && !imageFailed;

  return <div className={`adham-hero-canvas adham-hero-canvas--${mode}`} data-mode={mode} data-expression={expression}>
    {showArt
      ? <img className="adham-hero-canvas__art" src={ADHAM_HERO_ASSETS[mode]} alt={label} onError={() => setImageFailed(true)} />
      : <div className="adham-hero-canvas__pending" role="img" aria-label={`${label}. العمل الفني للشخصية قيد التجهيز`}>
        <span className="adham-hero-canvas__halo" aria-hidden="true" />
        <span className="adham-hero-canvas__badge" aria-hidden="true">✦</span>
        <strong>CHARACTER</strong>
        <small>العمل الفني للشخصية قيد التجهيز</small>
      </div>}
  </div>;
}
