import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ICY_TOWER_DEFAULTS,
  recordLanding,
  stepPlayer,
  updateCameraFollow,
  updateCombo,
  type IcyTowerPlayer,
} from "../game/icyTowerRules";

const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
const miniGameSource = readFileSync(new URL("./IcyTowerMiniGame.tsx", import.meta.url), "utf8");
const sceneSource = readFileSync(new URL("../game/scenes/IcyTowerScene.ts", import.meta.url), "utf8");

describe("Super Dodo Bros unified Icy Tower route", () => {
  it("opens the developed game once and removes the old prototype and duplicate Playground entry", () => {
    expect(appSource).toContain('onClick={() => setScreen("icy-tower-game")}');
    expect(appSource).toContain('screen === "icy-tower-game" && <LazyFeature><IcyTowerMiniGame onBack={handleAppBack} /></LazyFeature>');
    expect(appSource).not.toContain("SuperDodoJumperPrototype");
    expect(appSource).not.toContain('screen === "jumper-prototype"');
    expect(appSource).not.toContain('icon: "icy-tower"');
    expect(appSource.match(/setScreen\("icy-tower-game"\)/g)?.length).toBe(1);
  });

  it("keeps portrait locking, correct back navigation, gated jump input, and cleanup", () => {
    expect(miniGameSource).toContain('setPortraitNativeDisplay(true)');
    expect(miniGameSource).toContain('setPortraitNativeDisplay(false)');
    expect(miniGameSource).toContain('orientation.lock("portrait")');
    expect(miniGameSource).toContain('aria-label="العودة إلى الملعب"');
    expect(miniGameSource).toContain("disabled={!ready || gameOver || loadError}");
    expect(sceneSource).toContain("this.clearControls();");
    expect(sceneSource).toContain("this.callbacks?.onGameOver?.");
  });

  it("covers landing, combo/reward statistics, camera follow, falling and one rescue", () => {
    const player: IcyTowerPlayer = { x: 0, y: 0, width: 10, height: 10, vx: 0, vy: 15, grounded: false, floor: 0 };
    const platform = { id: 1, floor: 1, x: 0, y: 20, width: 40 };
    const landed = stepPlayer(player, 0, false, 0.5, [platform], { ...ICY_TOWER_DEFAULTS, gravity: 20 });
    expect(landed.landedPlatform).toEqual(platform);
    expect(landed.player).toMatchObject({ grounded: true, floor: 1, y: 10 });

    const combo = updateCombo(updateCombo({ count: 0, best: 0 }, "land"), "land");
    expect(combo).toEqual({ count: 2, best: 2 });
    expect(recordLanding({ score: 0, highestFloor: 0, longestCombo: 0, timesJumped: 1, accumulatedFloors: 0 }, 1, combo)).toMatchObject({ score: 65, highestFloor: 1, longestCombo: 2, accumulatedFloors: 1 });
    expect(updateCombo(combo, "miss")).toEqual({ count: 0, best: 2 });

    const camera = updateCameraFollow(100, 80, 1);
    expect(camera.scrolling).toBe(true);
    expect(camera.y).toBeLessThan(100);

    const falling = stepPlayer({ ...player, grounded: false, vy: 900, y: 300 }, 0, false, 1, [], ICY_TOWER_DEFAULTS);
    expect(falling.player.grounded).toBe(false);
    expect(falling.player.y).toBeGreaterThan(300);
    expect(sceneSource).toContain("rescuePlayer(): boolean");
    expect(sceneSource).toContain("this.rescueUsed = true");
  });
});
