import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { getGameViewport } from "../game/layout";
import { MOONLIT_BURROW_TARGET_COUNT } from "../game/moonlitBurrowRules";
import { MoonlitBurrowScene } from "../game/scenes/MoonlitBurrowScene";
import GameLoadingMessage from "./GameLoadingMessage";
import FirstTimeGameTutorial from "./FirstTimeGameTutorial";
import "./moonlit-burrow.css";

type Props = { onBack: () => void };

export default function MoonlitBurrowMiniGame({ onBack }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<MoonlitBurrowScene | null>(null);
  const [friendsHelped, setFriendsHelped] = useState(0);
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
    const onProgress = (count: number) => { if (active) setFriendsHelped(count); };
    const onComplete = () => { if (active) setComplete(true); };
    const onAssetError = () => { if (active) setLoadError(true); };
    const scene = new MoonlitBurrowScene({ onReady, onProgress, onComplete, onAssetError });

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
            instance.canvas.setAttribute("aria-label", "لعبة هنا ولا هناك. المس الجحر الذي يظهر منه صديق صغير أو اضغط رقمًا من 1 إلى 9.");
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
    setFriendsHelped(0);
    setComplete(false);
    sceneRef.current?.resetMission();
  };

  return (
    <section className="moonlit-burrow" dir="rtl" data-stage="moonlit-burrow-game" aria-label="لعبة هنا ولا هناك">
      <div className="moonlit-burrow__content">
        <header className="moonlit-burrow__header">
          <button type="button" className="moonlit-burrow__back" onClick={onBack}>
            <span aria-hidden="true">←</span> الملعب
          </button>
          <h1 className="moonlit-burrow__title">هُنَا وَلَا هُنَاكَ</h1>
          <div className="moonlit-burrow__counter" aria-live="polite" aria-atomic="true">
            <span>أصدقاء الجحور</span><strong>{friendsHelped} / {MOONLIT_BURROW_TARGET_COUNT}</strong>
          </div>
        </header>

        <div className="moonlit-burrow__playfield">
          <div className="moonlit-burrow__canvas" ref={hostRef} />
          {!ready && !loadError && <div className="moonlit-burrow__status" role="status"><GameLoadingMessage /></div>}
          {loadError && <div className="moonlit-burrow__status moonlit-burrow__status--error" role="alert">
            <p>تعذّر تحميل شخصية دودو من ملفات اللعبة المحلية.</p>
            <button type="button" className="moonlit-burrow__action" onClick={onBack}>العودة إلى الملعب</button>
          </div>}
          {complete && <div className="moonlit-burrow__mission-backdrop">
            <section className="moonlit-burrow__mission-card" role="dialog" aria-modal="true" aria-labelledby="burrow-mission-title">
              <span className="moonlit-burrow__mission-mark" aria-hidden="true">✦</span>
              <h2 id="burrow-mission-title">أصدقاء الجحور صحوا!</h2>
              <p>شكراً يا دودو، بقت الحديقة مليانة أصدقاء مبسوطين.</p>
              <button type="button" className="moonlit-burrow__action" onClick={replay}>العب مرة أخرى</button>
              <button type="button" className="moonlit-burrow__action moonlit-burrow__action--secondary" onClick={onBack}>العودة إلى الملعب</button>
            </section>
          </div>}
        </div>

        <FirstTimeGameTutorial gameId="moonlit-burrow" title="هُنَا وَلَا هُنَاكَ" instructions="المس الجحر الذي يظهر منه صديق صغير، أو استخدم أرقام لوحة المفاتيح من ١ إلى ٩ لمساعدتهم." ready={ready} />
      </div>
    </section>
  );
}
