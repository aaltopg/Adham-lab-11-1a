import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({ default: { Scene: class { constructor(_key: string) {} } } }));

import { IcyTowerScene } from "./IcyTowerScene";

describe("Super Dodo Icy Tower rescue", () => {
  it("restores a high-floor player within view, preserves stats and allows only one rescue", () => {
    const progress = vi.fn();
    const game = new IcyTowerScene({ onProgress: progress }) as any;
    game.gameOver = true;
    game.lastHeight = 760;
    game.lastSafePlayer = { x: 90, y: -1200, width: 27, height: 48, vx: 5, vy: 0, grounded: true, floor: 20 };
    game.stats = { score: 1000, highestFloor: 20, longestCombo: 4, timesJumped: 25, accumulatedFloors: 20 };
    game.playerView = { setPosition: vi.fn() };
    game.cameras = { main: { scrollY: 0 } };
    expect(game.rescuePlayer()).toBe(true);
    expect(game.cameraY).toBeLessThan(0);
    expect(game.cameras.main.scrollY).toBe(game.cameraY);
    expect(game.player.y - game.cameraY).toBeGreaterThan(0);
    expect(game.player.y - game.cameraY).toBeLessThan(760);
    expect(game.player.floor).toBe(20);
    expect(progress).toHaveBeenCalledWith(20, 1000, 0, 0, game.stats);
    game.gameOver = true;
    expect(game.rescuePlayer()).toBe(false);
  });
});
