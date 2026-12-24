import "./main-lab-hub.css";
import BirthdayFireworks from "./BirthdayFireworks";

export type WelcomeStage = "start" | "birthday" | "menu";

type Props = {
  stage: WelcomeStage;
  onStart: () => void;
  onLibrary: () => void;
  onPlayground: () => void;
  onStudio: () => void;
  onGarage: () => void;
};

const birthdayLines = [
  "حبيناك من غير أسباب و بنحبك بدون شروط ، و هنحبك في كل الظروف",
  "كل ١١ سنة و إنتا طيب و من ربك قريب يا ' دو دو ' ",
] as const;

const mainMenuItems = [
  { label: "المكتبة", icon: "▤", action: "library" },
  { label: "الملعب", icon: "⌁", action: "playground" },
  { label: "الاستوديو", icon: "✎", action: "studio" },
  { label: "الجراج", icon: "⚙", action: "garage" },
] as const;

export default function MainLabHub({ stage, onStart, onLibrary, onPlayground, onStudio, onGarage }: Props) {
  if (stage === "start") {
    return (
      <section className="welcome-screen welcome-start" aria-label="بداية اللعبة">
        <div className="welcome-start__content">
          <img className="welcome-start__portrait" src="/assets/adham-home-portrait.png" alt="أدهم" />
          <button type="button" className="welcome-start__button" onClick={onStart}>START</button>
        </div>
      </section>
    );
  }

  if (stage === "birthday") {
    return (
      <section className="welcome-screen welcome-birthday" aria-label="رسالة عيد الميلاد" aria-live="polite">
        <BirthdayFireworks />
        <div className="welcome-birthday__card" dir="rtl">
          {birthdayLines.map((line, index) => <p key={line} style={{ animationDelay: `${0.45 + index * 1.5}s` }}>{line}</p>)}
        </div>
      </section>
    );
  }

  const actions = { library: onLibrary, playground: onPlayground, studio: onStudio, garage: onGarage };
  return (
    <section className="welcome-screen welcome-menu" dir="rtl" aria-label="القائمة الرئيسية">
      <div className="welcome-menu__content">
        <h1>اختار مكانك يا أدهم</h1>
        <nav className="welcome-menu__list" aria-label="الأقسام الرئيسية">
          {mainMenuItems.map((item) => (
            <button type="button" className={`welcome-menu__item welcome-menu__item--${item.action}`} key={item.action} onClick={actions[item.action]}>
              <span className="welcome-menu__icon" aria-hidden="true">{item.icon}</span>
              <strong>{item.label}</strong>
              <span className="welcome-menu__arrow" aria-hidden="true">←</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
