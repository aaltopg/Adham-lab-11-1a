import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { getGameViewport } from "../game/layout";
import { MoonlitHedgeMazeScene } from "../game/scenes/MoonlitHedgeMazeScene";
import type { MazeDirection } from "../game/moonlitMazeRules";
import GameLoadingMessage from "./GameLoadingMessage";
import FirstTimeGameTutorial from "./FirstTimeGameTutorial";
import "./moonlit-hedge-maze.css";

type Props = { onBack: () => void };

const DIRECTIONS: { direction: MazeDirection; label: string; mark: string; position: string }[] = [
  { direction: "up", label: "خطوة لأعلى", mark: "↑", position: "up" },
  { direction: "left", label: "خطوة لليسار", mark: "←", position: "left" },
  { direction: "down", label: "خطوة لأسفل", mark: "↓", position: "down" },
  { direction: "right", label: "خطوة لليمين", mark: "→", position: "right" },
];

export default function MoonlitHedgeMazeMiniGame({ onBack }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<MoonlitHedgeMazeScene | null>(null);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const onReady = () => {
      if (!active) return;
      sceneRef.current = scene;
      setReady(true);
    };
    const onComplete = () => { if (active) setComplete(true); };
    const onAssetError = () => { if (active) setLoadError(true); };
    const scene = new MoonlitHedgeMazeScene({ onReady, onComplete, onAssetError });

    const bounds = host.getBoundingClientRect();
    const viewport = getGameViewport(bounds.width || window.innerWidth, bounds.height || window.innerHeight);
    let game: Phaser.Game | undefined;
    try {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        width: viewport.width,
        height: viewport.height,
        backgroundColor: "#071326",
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: viewport.width,
          height: viewport.height,
        },
        render: { antialias: true, pixelArt: false, roundPixels: true },
        fps: { target: 30, forceSetTimeOut: true },
        callbacks: {
          postBoot: (instance) => {
            instance.canvas.style.touchAction = "none";
            instance.canvas.setAttribute("aria-label", "لعبة بسكوت الخطوط. استخدم الأسهم للتحرك خطوة خطوة حتى تصل إلى البوابة الذهبية.");
            instance.canvas.tabIndex = 0;
          },
        },
        scene: [scene],
      });
    } catch {
      setLoadError(true);
    }

    return () => {
      active = false;
      game?.destroy(true);
      if (sceneRef.current === scene) sceneRef.current = null;
    };
  }, []);

  const replay = () => {
    setComplete(false);
    sceneRef.current?.resetMaze();
  };

  return (
    <section className="moonlit-hedge-maze" dir="rtl" data-stage="moonlit-hedge-maze-game" aria-label="لعبة بِسْكُوتُ الخُطُوطِ">
      <div className="moonlit-hedge-maze__content">
        <header className="moonlit-hedge-maze__header">
          <button type="button" className="moonlit-hedge-maze__back" onClick={onBack}>
            <span aria-hidden="true">←</span> الملعب
          </button>
          <div className="moonlit-hedge-maze__heading">
            <h1 className="moonlit-hedge-maze__title">بِسْكُوتُ الخُطُوطِ</h1>
            <span className="moonlit-hedge-maze__level">المُسْتَوَى ١</span>
          </div>
        </header>

        <div className="moonlit-hedge-maze__playfield">
          <div className="moonlit-hedge-maze__canvas" ref={hostRef} />
          {!ready && !loadError && <div className="moonlit-hedge-maze__status" role="status"><GameLoadingMessage /></div>}
          {loadError && <div className="moonlit-hedge-maze__status moonlit-hedge-maze__status--error" role="alert">
            <p>تعذّر تحميل صورة دودو المحلية.</p>
            <button type="button" className="moonlit-hedge-maze__action" onClick={onBack}>العودة إلى الملعب</button>
          </div>}
          {complete && <div className="moonlit-hedge-maze__mission-backdrop">
            <section className="moonlit-hedge-maze__mission-card" role="dialog" aria-modal="true" aria-labelledby="maze-complete-title">
              <span className="moonlit-hedge-maze__mission-mark" aria-hidden="true">✦</span>
              <h2 id="maze-complete-title">وصلت للبوابة الذهبية!</h2>
              <p>أحسنت يا دودو، لقيت طريقك خلال الحديقة القمرية.</p>
              <button type="button" className="moonlit-hedge-maze__action" onClick={replay}>ابدأ من جديد</button>
              <button type="button" className="moonlit-hedge-maze__action moonlit-hedge-maze__action--secondary" onClick={onBack}>العودة إلى الملعب</button>
            </section>
          </div>}
        </div>

        {ready && <nav className="moonlit-hedge-maze__controls" aria-label="أزرار الحركة">
          {DIRECTIONS.map(({ direction, label, mark, position }) => (
            <button
              key={direction}
              type="button"
              className={`moonlit-hedge-maze__control moonlit-hedge-maze__control--${position}`}
              aria-label={label}
              onClick={() => sceneRef.current?.movePlayer(direction)}
            >
              {mark}
            </button>
          ))}
        </nav>}
        <FirstTimeGameTutorial gameId="moonlit-hedge-maze" title="بِسْكُوتُ الخُطُوطِ" instructions="كل ضغطة تحرّك دودو خطوة واحدة. استخدم الأسهم على الشاشة أو مفاتيح الأسهم وWASD للوصول إلى البوابة الذهبية." ready={ready} />
      </div>
    </section>
  );
}
