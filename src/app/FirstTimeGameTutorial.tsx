import { useEffect, useRef, useState } from "react";
import "./first-time-game-tutorial.css";

type Props = {
  gameId: string;
  title: string;
  instructions: string;
  ready: boolean;
  onStart?: () => void;
};

function storageKey(gameId: string) {
  return `adham-game-tutorial:${gameId}`;
}

export default function FirstTimeGameTutorial({ gameId, title, instructions, ready, onStart }: Props) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!ready) {
      setOpen(false);
      return;
    }
    try {
      setOpen(localStorage.getItem(storageKey(gameId)) !== "done");
    } catch {
      setOpen(true);
    }
  }, [gameId, ready]);

  useEffect(() => {
    if (open) dialogRef.current?.focus();
  }, [open]);

  const dismiss = (start = false) => {
    try {
      localStorage.setItem(storageKey(gameId), "done");
    } catch {
      // The tutorial remains dismissible if local storage is unavailable.
    }
    setOpen(false);
    if (start) onStart?.();
  };

  if (!ready || !open) return null;

  return (
    <div className="game-tutorial-backdrop">
      <section
        ref={dialogRef}
        className="game-tutorial-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`game-tutorial-title-${gameId}`}
        dir="rtl"
        tabIndex={-1}
        onKeyDownCapture={(event) => {
          event.stopPropagation();
          if (event.key === "Escape") dismiss();
        }}
      >
        <span className="game-tutorial-card__mark" aria-hidden="true">✦</span>
        <p className="game-tutorial-card__eyebrow">دليل اختياري</p>
        <h2 id={`game-tutorial-title-${gameId}`}>{title}</h2>
        <p className="game-tutorial-card__instructions">{instructions}</p>
        <div className="game-tutorial-card__actions">
          <button type="button" className="game-tutorial-card__start" onClick={() => dismiss(true)}>ابدأ اللعب</button>
          <button type="button" className="game-tutorial-card__skip" onClick={() => dismiss()}>تخطي الدليل</button>
        </div>
      </section>
    </div>
  );
}
