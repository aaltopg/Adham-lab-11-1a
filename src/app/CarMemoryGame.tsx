import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Model = "lanos" | "lancer";
type Card = { id: string; model: Model; kind: "picture" | "name" };
const cards: Card[] = [
  { id: "lp", model: "lanos", kind: "picture" }, { id: "ln", model: "lanos", kind: "name" },
  { id: "mp", model: "lancer", kind: "picture" }, { id: "mn", model: "lancer", kind: "name" },
];
const names: Record<Model, string> = { lanos: "شيفروليه لانوس · جدو محمد", lancer: "ميتسوبيشي لانسر بومة · جدو سيد" };
function shuffled(): Card[] {
  const result = [...cards];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function CarMemoryGame({ renderCar }: { renderCar: (model: Model) => ReactNode }) {
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const restartRef = useRef<HTMLButtonElement | null>(null);
  const restoreCardFocus = useRef(false);
  const [deck, setDeck] = useState(shuffled);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<Model[]>([]);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState("اقلب كارتين وطابق صورة العربية باسمها.");
  useEffect(() => {
    if (open.length !== 2 || deck.find(card => card.id === open[0])?.model === deck.find(card => card.id === open[1])?.model) return;
    const timer = window.setTimeout(() => { setOpen([]); setMessage("جاهز؟ اختار كارتين تانيين."); }, 1100);
    return () => window.clearTimeout(timer);
  }, [open, deck]);
  useEffect(() => {
    if (!restoreCardFocus.current || open.length !== 0) return;
    restoreCardFocus.current = false;
    const frame = window.requestAnimationFrame(() => {
      const nextCard = cardRefs.current.find(button => button && !button.disabled);
      (nextCard ?? restartRef.current)?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open.length, matched.length]);
  const restart = () => {
    setDeck(shuffled()); setOpen([]); setMatched([]); setMoves(0); setMessage("بدأنا جولة جديدة.");
  };
  const flip = (card: Card) => {
    if (open.length >= 2 || open.includes(card.id) || matched.includes(card.model)) return;
    if (!open.length) { setOpen([card.id]); setMessage("اختار كارت تاني."); return; }
    const first = deck.find(c => c.id === open[0])!;
    setMoves(previous => previous + 1);
    setOpen([...open, card.id]);
    restoreCardFocus.current = true;
    if (first.model === card.model) {
      setMatched(previous => [...previous, card.model]);
      setMessage(`برافو! ${names[card.model]}`);
      setOpen([]);
    } else setMessage("الكارتين مختلفين. اقفلهم وجرّب تاني.");
  };
  const moveCardFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const steps: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: -2, ArrowDown: 2 };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    for (let offset = 1; offset <= cards.length; offset++) {
      const next = (index + step * offset + cards.length * 2) % cards.length;
      const button = cardRefs.current[next];
      if (button && !button.disabled) { button.focus(); break; }
    }
  };
  return <section className="garage-quiz car-memory" dir="rtl" aria-label="ذاكرة عربيات جدو">
    <h2>ذاكرة عربيات جدو</h2>
    <p>اقلب كارتين وطابق صورة العربية باسمها. خد وقتك براحتك.</p>
    <p role="status" aria-live="polite">الأزواج المكتملة {matched.length} / 2 · المحاولات {moves} · {matched.length === 2 ? "أحسنت، اكتملت الذاكرة!" : message}</p>
    <div className="car-memory-grid">
      {deck.map((card, index) => {
        const done = matched.includes(card.model);
        const visible = done || open.includes(card.id);
        return <button ref={node => { cardRefs.current[index] = node; }} key={card.id} className="car-memory-card" disabled={done || open.length === 2}
          aria-label={visible ? `كارت ${index + 1}، ${names[card.model]}` : `اقلب الكارت ${index + 1}`}
          aria-describedby="car-memory-help" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
          aria-pressed={visible} onKeyDown={event => moveCardFocus(event, index)} onClick={() => flip(card)}>
          {visible ? card.kind === "picture" ? renderCar(card.model) : <strong>{names[card.model]}</strong> : <span aria-hidden="true">؟</span>}
          {done && <small>✓ اتطابقوا</small>}
        </button>;
      })}
    </div>
    <p id="car-memory-help">المس الكارت مرة واحدة لفتحه. استخدم الأسهم للتنقل بين الكروت وEnter لقلب الكارت. الكارتان غير المتطابقين سيُغلقان تلقائيًا بعد لحظة.</p>
    {open.length === 2 && <button className="secondary-action" onClick={() => setOpen([])}>اقفل الكارتين</button>}
    <button ref={restartRef} className="story-action" onClick={restart}>اخلط الكروت وابدأ من جديد</button>
  </section>;
}
