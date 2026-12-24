import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { getGalaxyViewport } from "../game/galaxyShooterRules";
import { ASTEROID_GARDEN_TARGET_COUNT } from "../game/spaceShooterRules";
import type { GalaxyMissionSnapshot } from "../game/galaxyShooterRules";
import { GalaxyShooterScene } from "../game/scenes/GalaxyShooterScene";
import GameLoadingMessage from "./GameLoadingMessage";
import FirstTimeGameTutorial from "./FirstTimeGameTutorial";
import { setPortraitNativeDisplay } from "./portraitNativeDisplay";
import "./space-shooter.css";

type Props = { onBack: () => void };

export default function SpaceShooterMiniGame({ onBack }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<GalaxyShooterScene | null>(null);
  const [mission, setMission] = useState<GalaxyMissionSnapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    void setPortraitNativeDisplay(true);
    return () => { void setPortraitNativeDisplay(false); };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const onReady = () => {
      if (!active) return;
      sceneRef.current = scene;
      setReady(true);
    };
    const onProgress = (snapshot: GalaxyMissionSnapshot) => { if (active) setMission(snapshot); };
    const onComplete = (snapshot: GalaxyMissionSnapshot) => {
      if (!active) return;
      setMission(snapshot);
      setComplete(true);
    };
    const onAssetError = () => { if (active) setLoadError(true); };
    const scene = new GalaxyShooterScene({ onReady, onProgress, onComplete, onAssetError });

    const viewport = getGalaxyViewport(window.innerWidth, window.innerHeight);
    let game: Phaser.Game | undefined;
    try {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        width: viewport.width,
        height: viewport.height,
        backgroundColor: "#071326",
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: viewport.width,
          height: viewport.height,
        },
        render: { antialias: true, pixelArt: false, roundPixels: true },
        fps: { target: 30, forceSetTimeOut: true },
        callbacks: {
          postBoot: (instance) => {
            instance.canvas.style.touchAction = "none";
            instance.canvas.setAttribute("aria-label", "المس الشاشة وحرّك إصبعك لتحريك السفينة وإطلاق النار؛ ارفع إصبعك لإيقاف الإطلاق.");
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
      game?.destroy(true);
      if (sceneRef.current === scene) sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const release = () => sceneRef.current?.clearControls();
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, []);

  const replay = () => {
    setMission(null);
    setComplete(false);
    sceneRef.current?.resetMission();
  };

  return (
    <section className="space-shooter" dir="rtl" data-stage="galaxy-shooter-game" aria-label="لعبة غزاة المجرة">
      <div className="space-shooter__content">
        <header className="space-shooter__header">
          <button type="button" className="space-shooter__back" onClick={onBack}>
            <span aria-hidden="true">←</span> الملعب
          </button>
          <h1 className="space-shooter__title">غُزَاةُ المَجَرَّة</h1>
          <div className="space-shooter__counter" aria-live="polite" aria-atomic="true">
            <span>{mission?.phase === "boss" ? "زعيم المرحلة" : `الموجة ${mission?.wave ?? 1} / ${mission?.waveCount ?? 4}`}</span>
            <strong>{mission?.phase === "boss"
              ? `${mission.bossHealth} / ${mission.bossMaxHealth}`
              : `${mission?.targetsCleared ?? 0} / ${ASTEROID_GARDEN_TARGET_COUNT}`}</strong>
          </div>
        </header>

        <div className="space-shooter__playfield">
          <div className="space-shooter__canvas" ref={hostRef} />
          {!ready && !loadError && <div className="space-shooter__status" role="status"><GameLoadingMessage /></div>}
          {loadError && <div className="space-shooter__status space-shooter__status--error" role="alert">
          <p>تعذّر تحميل مشهد المجرة من الملفات المحلية.</p>
            <button type="button" className="space-shooter__back" onClick={onBack}>العودة إلى الملعب</button>
          </div>}
          {complete && <div className="space-shooter__mission-backdrop">
            <section className="space-shooter__mission-card" role="dialog" aria-modal="true" aria-labelledby="space-mission-title">
              <span className="space-shooter__mission-mark" aria-hidden="true">✦</span>
              <h2 id="space-mission-title">{mission?.phase === "victory" ? "انتصار في المرحلة!" : "انتهت المحاولة"}</h2>
              <p>
                {mission?.phase === "victory" ? "تم تدمير زعيم المرحلة." : "نفدت صحة السفينة قبل إكمال المهمة."}<br />
                المرحلة {mission?.stage ?? "1-1"} · الموجة {mission?.wave ?? 1} / {mission?.waveCount ?? 4}<br />
                النقاط {mission?.score ?? 0} · الأعداء {mission?.enemiesDefeated ?? 0}<br />
                الصخور {mission?.targetsCleared ?? 0} · صحة السفينة {mission?.playerHealth ?? 0} / {mission?.playerMaxHealth ?? 0}
              </p>
              <button type="button" className="space-shooter__action" onClick={replay}>العب مرة أخرى</button>
              <button type="button" className="space-shooter__action space-shooter__action--secondary" onClick={onBack}>العودة إلى الملعب</button>
            </section>
          </div>}
        </div>

        <FirstTimeGameTutorial
          gameId="space-shooter"
          title="غُزَاةُ المَجَرَّة"
          instructions="المس الشاشة ليبدأ إطلاق النار، واسحب السفينة. عند رفع إصبعك يتوقف الإطلاق وتبقى السفينة مكانها."
          ready={ready}
        />
      </div>
    </section>
  );
}
