import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { IcyTowerScene } from "../game/scenes/IcyTowerScene";
import GameLoadingMessage from "./GameLoadingMessage";
import { setPortraitNativeDisplay } from "./portraitNativeDisplay";

type Props = { onBack: () => void };
type LockableScreenOrientation = ScreenOrientation & { lock?: (orientation: "portrait") => Promise<void> };

const shellStyle: React.CSSProperties = {
  minHeight: "100dvh",
  display: "flex",
  justifyContent: "center",
  background: "#10172f",
  fontFamily: "system-ui, sans-serif",
};
const playfieldStyle: React.CSSProperties = {
  position: "relative",
  width: "min(100vw, 560px)",
  height: "min(100dvh, 960px)",
  minHeight: 520,
  overflow: "hidden",
  borderRadius: 24,
  border: "4px solid #14213a",
  boxSizing: "border-box",
  background: "linear-gradient(180deg, #121a39 0%, #274f7b 100%)",
  boxShadow: "0 12px 40px rgba(21, 52, 76, .25)",
  touchAction: "none",
};
const canvasStyle: React.CSSProperties = { position: "absolute", inset: 0, zIndex: 0, touchAction: "none" };
const backButtonStyle: React.CSSProperties = {
  position: "absolute",
  zIndex: 8,
  top: "calc(env(safe-area-inset-top, 0px) + 12px)",
  left: 12,
  width: 40,
  height: 40,
  display: "grid",
  placeItems: "center",
  padding: 0,
  border: "2px solid rgba(255,255,255,.72)",
  borderRadius: "50%",
  background: "rgba(255,255,255,.14)",
  color: "#fff",
  cursor: "pointer",
  touchAction: "manipulation",
};
const jumpButtonBaseStyle: React.CSSProperties = {
  position: "absolute",
  zIndex: 5,
  right: "clamp(18px, 5vw, 42px)",
  bottom: "calc(2dvh + env(safe-area-inset-bottom, 0px))",
  width: "clamp(56px, 13.5vw, 112px)",
  height: "clamp(56px, 13.5vw, 112px)",
  display: "grid",
  placeItems: "center",
  padding: 0,
  border: 0,
  borderRadius: "50%",
  background: "transparent",
  cursor: "pointer",
  touchAction: "none",
  userSelect: "none",
  WebkitTapHighlightColor: "transparent",
  transition: "transform 90ms ease-out, filter 90ms ease-out",
};

export default function IcyTowerMiniGame({ onBack }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<IcyTowerScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);
  const [score, setScore] = useState(0);
  const [floor, setFloor] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [stats, setStats] = useState({ score: 0, highestFloor: 0, longestCombo: 0, timesJumped: 0, accumulatedFloors: 0 });
  const [canRescue, setCanRescue] = useState(false);

  useEffect(() => {
    void setPortraitNativeDisplay(true);
    const orientation = window.screen.orientation as LockableScreenOrientation | undefined;
    if (orientation?.lock) void orientation.lock("portrait").catch(() => undefined);
    return () => {
      orientation?.unlock();
      void setPortraitNativeDisplay(false);
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const scene = new IcyTowerScene({
      onReady: () => active && setReady(true),
      onProgress: (nextFloor, nextScore, nextCombo, nextBest, nextStats) => {
        if (!active) return;
        setFloor(nextFloor);
        setScore(nextScore);
        setCombo(nextCombo);
        setBestCombo(nextBest);
        setStats(nextStats);
      },
      onGameOver: (finalScore, finalFloor, finalStats, rescueAvailable) => {
        if (!active) return;
        setScore(finalScore);
        setFloor(finalFloor);
        setStats(finalStats);
        setCanRescue(rescueAvailable);
        setGameOver(true);
      },
      onAssetError: () => active && setLoadError(true),
    });
    sceneRef.current = scene;
    try {
      const bounds = host.getBoundingClientRect();
      const width = Math.max(1, Math.floor(bounds.width));
      const height = Math.max(1, Math.floor(bounds.height));
      gameRef.current = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        width,
        height,
        backgroundColor: "#121a39",
        scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, width, height },
        render: { antialias: true, pixelArt: false, roundPixels: true },
        fps: { target: 60 },
        callbacks: {
          postBoot: (instance) => {
            instance.canvas.style.touchAction = "none";
            instance.canvas.setAttribute("aria-label", "برج الجليد: اسحب داخل مساحة اللعب للتحرك، واضغط زر JUMP للقفز.");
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
      sceneRef.current = null;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  const replay = () => {
    setGameOver(false);
    setScore(0);
    setFloor(0);
    setCombo(0);
    setBestCombo(0);
    setStats({ score: 0, highestFloor: 0, longestCombo: 0, timesJumped: 0, accumulatedFloors: 0 });
    setCanRescue(false);
    sceneRef.current?.resetGame();
  };

  const pressJump = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!ready || gameOver || loadError) return;
    setJumpPressed(true);
    sceneRef.current?.pressJump();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const releaseJump = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setJumpPressed(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const jumpStyle: React.CSSProperties = {
    ...jumpButtonBaseStyle,
    transform: jumpPressed ? "translateY(5px) scale(.9)" : "translateY(0) scale(1)",
    filter: jumpPressed ? "brightness(.88) drop-shadow(0 3px 2px rgba(20, 27, 39, .45))" : "drop-shadow(0 5px 3px rgba(20, 27, 39, .28))",
  };

  return (
    <section dir="rtl" aria-label="لعبة برج الجليد" style={shellStyle} data-stage="icy-tower-game">
      <div style={playfieldStyle}>
        <div ref={hostRef} style={canvasStyle} />
        <button
          type="button"
          aria-label="العودة إلى الملعب"
          onClick={onBack}
          onPointerDown={(event) => event.stopPropagation()}
          style={backButtonStyle}
        >
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M15 4 7 12l8 8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div aria-label="إحصاءات الجولة" style={{ position: "absolute", zIndex: 4, top: "calc(env(safe-area-inset-top, 0px) + 14px)", right: 14, display: "grid", gap: 3, padding: "7px 10px", borderRadius: 12, background: "rgba(12, 25, 55, .78)", color: "#f4f8ff", fontSize: 11, lineHeight: 1.25, textAlign: "right", pointerEvents: "none" }}>
          <strong>الطابق {floor} · النقاط {score}</strong>
          <span>كومبو ×{combo} · أفضل ×{bestCombo}</span>
          <span>قفزات {stats.timesJumped}</span>
        </div>
        <button
          type="button"
          aria-label="قفز"
          aria-pressed={jumpPressed}
          disabled={!ready || gameOver || loadError}
          onPointerDown={pressJump}
          onPointerUp={releaseJump}
          onPointerCancel={releaseJump}
          onLostPointerCapture={() => setJumpPressed(false)}
          onClick={(event) => { if (event.detail === 0) sceneRef.current?.pressJump(); }}
          style={{ ...jumpStyle, opacity: ready && !gameOver && !loadError ? 1 : 0.72 }}
        >
          <img src="/assets/icy-tower/jump-button.png" alt="" draggable={false} style={{ display: "block", width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none" }} />
        </button>
        {!ready && !loadError && <div role="status" style={{ position: "absolute", zIndex: 3, inset: 0, display: "grid", placeItems: "center", background: "rgba(18, 26, 57, .32)" }}><GameLoadingMessage /></div>}
        {loadError && <div role="alert" style={{ position: "absolute", zIndex: 6, inset: 0, display: "grid", placeItems: "center", padding: 24, textAlign: "center", background: "rgba(15, 42, 63, .78)", color: "#fff" }}><p>تعذّر تحميل أصول برج الجليد المحلية.</p></div>}
        {gameOver && <div role="dialog" aria-modal="true" aria-labelledby="icy-game-over" style={{ position: "absolute", zIndex: 7, inset: 0, display: "grid", placeItems: "center", padding: 24, background: "rgba(12, 19, 43, .72)" }}><div style={{ width: "min(100%, 320px)", padding: 24, borderRadius: 18, textAlign: "center", background: "#14213f", color: "#f4f8ff", border: "1px solid #20c5d2", boxShadow: "0 16px 50px rgba(8, 17, 39, .42)" }}><h2 id="icy-game-over" style={{ marginTop: 0 }}>سقوط من البرج</h2><p>وصلت إلى الطابق {floor} وحصلت على {score} نقطة.</p><p style={{ color: "#f2bc50" }}>أفضل كومبو: ×{stats.longestCombo}</p><p style={{ margin: "8px 0", fontSize: 13, lineHeight: 1.7 }}>أعلى طابق: {stats.highestFloor}<br />عدد القفزات: {stats.timesJumped}<br />الطوابق المجمّعة: {stats.accumulatedFloors}</p><div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>{canRescue && <button type="button" onClick={() => { if (sceneRef.current?.rescuePlayer()) { setGameOver(false); setCanRescue(false); } }} style={{ border: "1px solid #f2bc50", borderRadius: 10, padding: "11px 14px", background: "#3b2d20", color: "#fcd34d", fontWeight: 800, cursor: "pointer" }}>إنقاذ ومتابعة</button>}<button type="button" onClick={replay} style={{ border: 0, borderRadius: 10, padding: "11px 18px", background: "#09b6c8", color: "#101a38", fontWeight: 800, cursor: "pointer" }}>إعادة المحاولة</button></div></div></div>}
      </div>
    </section>
  );
}
