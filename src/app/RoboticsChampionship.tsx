import { useState } from "react";
import TurboHighwayMiniGame from "./TurboHighwayMiniGame";
import { CHAMPIONSHIP_TROPHY_KEY } from "./labGalleryData";
import "./gallery-extras.css";

const PUZZLE_SEQ = ["◆", "★", "◆", "★", "◆"] as const;
const PUZZLE_OPTIONS = ["◆", "★", "●", "▲"] as const;
const CORRECT_NEXT = "★";

type Props = {
  isAr: boolean;
  previewOnly?: boolean;
  onWon?: () => void;
  onExit: () => void;
};

export default function RoboticsChampionship({ isAr, previewOnly = false, onWon, onExit }: Props) {
  const [stage, setStage] = useState<"intro" | "puzzle" | "race" | "duel" | "won">("intro");
  const [puzzleFeedback, setPuzzleFeedback] = useState("");
  const [raceScore, setRaceScore] = useState(0);
  const [duelResult, setDuelResult] = useState<{ adham: number; bot: number; text: string; won: boolean } | null>(null);

  const handlePuzzleChoice = (sym: string) => {
    if (sym === CORRECT_NEXT) {
      setPuzzleFeedback(isAr ? "إجابة صحيحة! جاهز لجولة سباق التيربو." : "Correct! Next: Turbo Sprint.");
      setStage("race");
    } else {
      setPuzzleFeedback(isAr ? "ركّز في ترتيب الرموز: ◆ ثم ★ ... جرّب تاني!" : "Look at the alternating pattern and try again.");
    }
  };

  const handleDuelRoll = () => {
    const adham = 2 + Math.floor(Math.random() * 5); // Friendly high odds for Adham
    const bot = 1 + Math.floor(Math.random() * 5);
    if (adham >= bot) {
      setDuelResult({
        adham,
        bot,
        won: true,
        text: isAr ? `فزت (${adham} ضد ${bot})! الكأس الذهبي لك!` : `You won (${adham} vs ${bot})!`,
      });
    } else {
      setDuelResult({
        adham,
        bot,
        won: false,
        text: isAr ? `تعادل قريب (${adham} ضد ${bot}) — ارمِ النرد تاني للحسم!` : `Bot rolled higher (${adham} vs ${bot}) — roll again!`,
      });
    }
  };

  const claimTrophy = () => {
    if (!previewOnly && typeof window !== "undefined") {
      try {
        localStorage.setItem(CHAMPIONSHIP_TROPHY_KEY, "won");
      } catch {
        /* Optional save */
      }
    }
    onWon?.();
    setStage("won");
  };

  if (stage === "race") {
    return (
      <TurboHighwayMiniGame
        roundSeconds={20}
        carLabel={isAr ? "جولة بطولة الروبوتات" : "Championship Sprint"}
        previewOnly={previewOnly}
        onBack={() => setStage("intro")}
        onComplete={(score) => {
          setRaceScore(score);
          setStage("duel");
        }}
      />
    );
  }

  return (
    <div className="gx-wrap" data-stage="robotics-championship">
      <div className="gx-head">
        <div>
          <h2>{isAr ? "بطولة الروبوتات الكبرى" : "ROBOTICS CHAMPIONSHIP"}</h2>
          <p>
            {isAr
              ? "ثلاث جولات متتالية للفوز بكأس البطولة الذهبي: لغز منطق ← سباق تيربو 20 ثانية ← مبارزة نرد."
              : "Three consecutive challenges to win the Gold Trophy: Logic Pattern, 20s Turbo Sprint, and Dice Duel."}
          </p>
        </div>
        <button type="button" className="gallery-btn" onClick={onExit}>
          {isAr ? "رجوع للمعرض" : "Back to Gallery"}
        </button>
      </div>

      <div className="gx-champ-steps" role="list" aria-label={isAr ? "جولات البطولة" : "Tournament rounds"}>
        <div className={`gx-champ-step${stage === "puzzle" ? " gx-champ-step--active" : stage === "duel" || stage === "won" ? " gx-champ-step--done" : ""}`}>
          {isAr ? "1. لغز المنطق" : "1. Logic Pattern"}
        </div>
        <div className={`gx-champ-step${stage === "duel" || stage === "won" ? " gx-champ-step--done" : ""}`}>
          {isAr ? "2. سباق التيربو" : "2. Turbo Sprint"}
        </div>
        <div className={`gx-champ-step${stage === "duel" ? " gx-champ-step--active" : stage === "won" ? " gx-champ-step--done" : ""}`}>
          {isAr ? "3. مبارزة النرد" : "3. Dice Duel"}
        </div>
      </div>

      {stage === "intro" && (
        <div className="gx-champ-card">
          <div style={{ fontSize: "2.4rem" }} aria-hidden="true">🏆</div>
          <h3 style={{ margin: 0 }}>{isAr ? "جاهز للفوز بكأس Robotics Champ؟" : "Ready to win the Robotics Champ Trophy?"}</h3>
          <p className="gx-meta">
            {isAr ? "كل جولة سريعة وممتعة، وفي النهاية يُحفظ الكأس تلقائيًا في جواز السفر ولوحة الفلّين." : "Win all 3 fast rounds to unlock the Gold Trophy in your Passport and Corkboard."}
          </p>
          <button type="button" className="gallery-btn gallery-btn--cta" style={{ width: "auto", minWidth: 200 }} onClick={() => setStage("puzzle")}>
            {isAr ? "ابدأ الجولة الأولى ▶" : "Start Round 1 ▶"}
          </button>
        </div>
      )}

      {stage === "puzzle" && (
        <div className="gx-champ-card">
          <h3 style={{ margin: 0 }}>{isAr ? "الجولة 1: ما الرمز التالي في النمط؟" : "Round 1: Which symbol comes next?"}</h3>
          <div className="gx-pattern-row" aria-label={isAr ? "تسلسل الرموز" : "Pattern sequence"}>
            {PUZZLE_SEQ.map((sym, i) => (
              <span key={i} className="gx-pattern-tile">{sym}</span>
            ))}
            <span className="gx-pattern-tile" style={{ borderColor: "#facc15", color: "#facc15" }}>?</span>
          </div>
          <div className="gx-pattern-row">
            {PUZZLE_OPTIONS.map((sym) => (
              <button key={sym} type="button" className="gx-pattern-btn" onClick={() => handlePuzzleChoice(sym)}>
                {sym}
              </button>
            ))}
          </div>
          {puzzleFeedback && <p className="gx-meta" role="status">{puzzleFeedback}</p>}
        </div>
      )}

      {stage === "duel" && (
        <div className="gx-champ-card">
          <h3 style={{ margin: 0 }}>{isAr ? "الجولة 3: مبارزة النرد النهائية" : "Round 3: Final Dice Duel"}</h3>
          <p className="gx-meta">
            {isAr ? `أنهيت السباق بنقاط ${raceScore}! ارمِ النرد للتغلب على روبوت البطولة.` : `Race score: ${raceScore}. Roll higher than the bot to claim the trophy!`}
          </p>
          {duelResult && (
            <p className="gx-meta" role="status" style={{ color: duelResult.won ? "#6ee7b7" : "#fde047", fontWeight: 700 }}>
              {duelResult.text}
            </p>
          )}
          {!duelResult?.won ? (
            <button type="button" className="gallery-btn gallery-btn--cta" style={{ width: "auto" }} onClick={handleDuelRoll}>
              {isAr ? "ارمِ نرد البطولة" : "Roll Duel Die"}
            </button>
          ) : (
            <button type="button" className="gallery-btn gallery-btn--cta" style={{ width: "auto" }} onClick={claimTrophy}>
              {isAr ? "استلم الكأس الذهبي 🏆" : "Claim Gold Trophy 🏆"}
            </button>
          )}
        </div>
      )}

      {stage === "won" && (
        <div className="gx-champ-card">
          <div style={{ fontSize: "3rem" }} aria-hidden="true">🥇</div>
          <h3 style={{ margin: 0, color: "#fef08a" }}>{isAr ? "مبروك يا أدهم! أنت بطل الروبوتات!" : "Congratulations! Robotics Champion!"}</h3>
          <p className="gx-meta">
            {isAr ? "تم إضافة كأس البطولة الذهبي إلى جواز السفر ولوحة الفلّين بنجاح." : "Your Gold Trophy has been added to your Passport and Corkboard."}
          </p>
          <button type="button" className="gallery-btn gallery-btn--cta" style={{ width: "auto" }} onClick={onExit}>
            {isAr ? "شاهد جواز السفر والمعرض" : "View Gallery & Passport"}
          </button>
        </div>
      )}
    </div>
  );
}
