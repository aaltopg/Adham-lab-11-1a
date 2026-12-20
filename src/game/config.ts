import Phaser from "phaser";
import { AdhamScene, type AdhamSceneSnapshot } from "./scenes/AdhamScene";
import { getGameViewport } from "./layout";

export function createGameConfig(parent: HTMLElement, snapshot?: AdhamSceneSnapshot): Phaser.Types.Core.GameConfig {
  const bounds = parent.getBoundingClientRect();
  const { width, height } = getGameViewport(bounds.width || window.innerWidth, bounds.height || window.innerHeight);
  return {
    type: Phaser.AUTO,
    parent,
    width,
    height,
    backgroundColor: "#0c1025",
    scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, width, height },
    physics: { default: "arcade", arcade: { gravity: { x: 0, y: 900 }, debug: false } },
    render: { antialias: true, pixelArt: false, roundPixels: true },
    fps: { target: 30, forceSetTimeOut: true },
    callbacks: {
      postBoot: (game) => {
        const canvas = game.canvas;
        canvas.style.touchAction = "none";
        canvas.setAttribute("aria-label", "لعبة أدهم، استخدم أزرار اللمس أو الأسهم للقفز والتحرك والنزول");
      },
    },
    scene: [new AdhamScene(snapshot)],
  };
}
