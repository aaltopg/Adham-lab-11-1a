import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Phaser from "phaser";
import { getGameViewport } from "../game/layout";
import { ASTEROID_GARDEN_TARGET_COUNT } from "../game/spaceShooterRules";
import { AsteroidGardenScene, type AsteroidGardenControl } from "../game/scenes/AsteroidGardenScene";
import "./space-shooter.css";

type Props = { onBack: () => void };

export default function SpaceShooterMiniGame({ onBack }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AsteroidGardenScene | null>(null);
  const heldSourcesRef = useRef<Map<AsteroidGardenControl, Set<string>>>(new Map());
  const [pressedControls, setPressedControls] = useState<Set<AsteroidGardenControl>>(() => new Set());
  const [targetsCleared, setTargetsCleared] = useState(0);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const changeControl = (control: AsteroidGardenControl, source: string, down: boolean) => {
    let sources = heldSourcesRef.current.get(control);
    if (!sources) {
      sources = new Set();
      heldSourcesRef.current.set(control, sources);
    }
    const wasDown = sources.size > 0;
    if (down) sources.add(source); else sources.delete(source);
    const isDown = sources.size > 0;
    if (wasDown === isDown) return;
    if (!isDown) heldSourcesRef.current.delete(control);
    sceneRef.current?.setControl(control, isDown);
    setPressedControls((current) => {
      const next = new Set(current);
      if (isDown) next.add(control); else next.delete(control);
      return next;
    });
  };

  const clearControls = () => {
    for (const control of heldSourcesRef.current.keys()) sceneRef.current?.setControl(control, false);
    heldSourcesRef.current.clear();
    setPressedControls(new Set());
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const scene = new AsteroidGardenScene();
    sceneRef.current = scene;

    const onReady = () => { if (active) setReady(true); };
    const onProgress = (count: number) => { if (active) setTargetsCleared(count); };
    const onComplete = () => { if (active) setComplete(true); };
    const onAssetError = () => { if (active) setLoadError(true); };
    scene.events.once("ready", onReady);
    scene.events.on("progress", onProgress);
    scene.events.once("complete", onComplete);
    scene.events.on("asset-error", onAssetError);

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
            instance.canvas.setAttribute("aria-label", "لعبة أعضاء الفضاء. حرّك المركبة وأطلق نبضات الطاقة على الكويكبات.");
          },
        },
        scene: [scene],
      });
    } catch {
      setLoadError(true);
    }

    return () => {
      active = false;
      scene.clearControls();
      scene.events.off("ready", onReady);
      scene.events.off("progress", onProgress);
      scene.events.off("complete", onComplete);
      scene.events.off("asset-error", onAssetError);
      game?.destroy(true);
      if (sceneRef.current === scene) sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const release = () => clearControls();
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, []);

  const pointerDown = (event: PointerEvent<HTMLButtonElement>, control: AsteroidGardenControl) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
    changeControl(control, `pointer:${event.pointerId}`, true);
  };

  const pointerUp = (event: PointerEvent<HTMLButtonElement>, control: AsteroidGardenControl) => {
    changeControl(control, `pointer:${event.pointerId}`, false);
  };

  const keyChange = (event: KeyboardEvent<HTMLButtonElement>, control: AsteroidGardenControl, down: boolean) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat || !down) changeControl(control, "keyboard", down);
  };

  const controlButton = (control: AsteroidGardenControl, label: string, mark: string) => (
    <button
      type="button"
      className={`space-shooter__control space-shooter__control--${control}${pressedControls.has(control) ? " is-pressed" : ""}`}
      aria-label={label}
      aria-pressed={pressedControls.has(control)}
      onPointerDown={(event) => pointerDown(event, control)}
      onPointerUp={(event) => pointerUp(event, control)}
      onPointerCancel={(event) => pointerUp(event, control)}
      onLostPointerCapture={(event) => pointerUp(event, control)}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => keyChange(event, control, true)}
      onKeyUp={(event) => keyChange(event, control, false)}
      onBlur={() => changeControl(control, "keyboard", false)}
    >
      {mark}
    </button>
  );

  const replay = () => {
    setTargetsCleared(0);
    setComplete(false);
    sceneRef.current?.resetMission();
  };

  return (
    <section className="space-shooter" dir="rtl" data-stage="asteroid-garden-game" aria-label="لعبة أعضاء الفضاء">
      <div className="space-shooter__content">
        <header className="space-shooter__header">
          <button type="button" className="space-shooter__back" onClick={onBack}>
            <span aria-hidden="true">←</span> الملعب
          </button>
          <h1 className="space-shooter__title">أَعْضَاءُ الفَضَاءِ</h1>
          <div className="space-shooter__counter" aria-live="polite" aria-atomic="true">
            <span>الكويكبات</span><strong>{targetsCleared} / {ASTEROID_GARDEN_TARGET_COUNT}</strong>
          </div>
        </header>

        <p className="space-shooter__hint">حرّك المركبة وأطلق نبضات الطاقة لتفتيت الكويكبات البلورية.</p>

        <div className="space-shooter__playfield">
          <div className="space-shooter__canvas" ref={hostRef} />
          {!ready && !loadError && <div className="space-shooter__status" role="status">جاري تجهيز الرحلة…</div>}
          {loadError && <div className="space-shooter__status space-shooter__status--error" role="alert">
            <p>تعذّر تحميل مشهد الفضاء من الملفات المحلية.</p>
            <button type="button" className="space-shooter__back" onClick={onBack}>العودة إلى الملعب</button>
          </div>}
          {complete && <div className="space-shooter__mission-backdrop">
            <section className="space-shooter__mission-card" role="dialog" aria-modal="true" aria-labelledby="space-mission-title">
              <span className="space-shooter__mission-mark" aria-hidden="true">✦</span>
              <h2 id="space-mission-title">اكتملت المهمة!</h2>
              <p>فتحت الكويكبات البلورية طريقًا جديدًا في الفضاء.</p>
              <button type="button" className="space-shooter__action" onClick={replay}>العب مرة أخرى</button>
              <button type="button" className="space-shooter__action space-shooter__action--secondary" onClick={onBack}>العودة إلى الملعب</button>
            </section>
          </div>}
        </div>

        <nav className="space-shooter__controls" aria-label="أزرار التحكم">
          {controlButton("left", "حرّك المركبة إلى اليسار", "◀")}
          {controlButton("right", "حرّك المركبة إلى اليمين", "▶")}
          {controlButton("fire", "أطلق نبضات الطاقة", "✦")}
        </nav>
        <p className="space-shooter__instructions">الأسهم أو A و D للحركة · المسافة للإطلاق</p>
      </div>
    </section>
  );
}
