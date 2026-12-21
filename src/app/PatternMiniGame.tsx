import { useState, type KeyboardEvent } from "react";
import { crystalPatterns as rounds } from "./crystalPatterns";

type PatternMiniGameProps = { onComplete: () => void };
export function getSolvedPatternAction(round: number, totalRounds: number, solved: boolean): "next" | "complete" | null {
  if (!solved || !Number.isInteger(round) || !Number.isInteger(totalRounds) || round < 0 || round >= totalRounds) return null;
  return round === totalRounds - 1 ? "complete" : "next";
}

const crystals = [
  { id: "cyan", label: "النجم الأزرق", mark: "✦" },
  { id: "purple", label: "الماسة البنفسجية", mark: "◆" },
  { id: "gold", label: "النجمة الذهبية", mark: "★" },
] as const;

export default function PatternMiniGame({ onComplete }: PatternMiniGameProps) {
  const [round, setRound] = useState(0);
  const [solved, setSolved] = useState(false);
  const [message, setMessage] = useState("");
  const [hint, setHint] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lastChoice, setLastChoice] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const current = rounds[round];
  const solvedAction = getSolvedPatternAction(round, rounds.length, solved);
  const choose = (choice: number) => {
    if (solved) return;
    setAttempts(previous => previous + 1);
    setLastChoice(choice);
    if (choice === current.answer) {
      setSolved(true);
      setStreak(previous => previous + 1);
      setMessage("اكتشاف رائع! كمّلت النمط صح.");
    } else { setStreak(0); setMessage("جرّب تاني براحتك، أو افتح التلميح."); }
  };
  const nextPractice = () => {
    if (!solved || round >= rounds.length - 1) return;
    setRound(r => r + 1); setSolved(false); setMessage(""); setHint(false); setAttempts(0); setLastChoice(null);
  };
  const handleNumberShortcut = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !/^[1-3]$/.test(event.key)) return;
    event.preventDefault();
    choose(Number(event.key) - 1);
  };
  return <section className="story-card pattern-game" dir="rtl" aria-labelledby="pattern-title" onKeyDown={handleNumberShortcut}>
    <span className="eyebrow">المعمل · لغز البلورات {round + 1} / {rounds.length}</span>
    <h2 id="pattern-title">اكتشف الرمز التالي</h2>
    <p>اقرأ السلسلة من اليمين لليسار، ثم اختار الرمز اللي يكملها. تقدر تختار باللمس أو تضغط رقم 1 أو 2 أو 3.</p>
    <div className="pattern-sequence" role="group" aria-label="تسلسل البلورات">
      {current.sequence.map((n, i) => <span key={i} className={`pattern-token ${crystals[n].id}`} aria-label={`الموضع ${i + 1} · ${crystals[n].label}`}>{crystals[n].mark}</span>)}
      <span className={`pattern-token ${solved ? crystals[current.answer].id : "unknown"}`} aria-label={solved ? `الإجابة: ${crystals[current.answer].label}` : "الرمز الناقص"}>{solved ? crystals[current.answer].mark : "؟"}</span>
    </div>
    <div className="pattern-choices">
      {crystals.map((crystal, i) => <button key={crystal.id} aria-keyshortcuts={String(i + 1)} aria-pressed={lastChoice === i} className={`story-action pattern-choice ${crystal.id}`} disabled={solved} onClick={() => choose(i)}>
        <span aria-hidden="true">{crystal.mark}</span> {crystal.label}
        {!solved && lastChoice === i && <span> · جرّبتها</span>}
      </button>)}
    </div>
    <p className={`pattern-feedback ${solved ? "success" : ""}`} aria-live="polite">{message}</p>
    <p aria-live="polite">المحاولات في النمط الحالي {attempts}</p>
    <p role="status" aria-live="polite">أنماط صحيحة وراء بعضها {streak}</p>
    {!solved && <button className="secondary-action" onClick={() => setHint(!hint)} aria-expanded={hint}>💡 تلميح</button>}
    {hint && !solved && <p role="status">{current.hint}</p>}
    {solvedAction === "next" && <button className="secondary-action" onClick={nextPractice}>النمط التالي</button>}
    {solvedAction === "complete" && <button className="story-action" onClick={onComplete}>تابع إلى لغز الدائرة الكهربائية</button>}
  </section>;
}
