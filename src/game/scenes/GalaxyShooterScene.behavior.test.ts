import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({
  default: {
    Scene: class { constructor(_key: string) {} },
    Math: {
      Clamp: (value: number, min: number, max: number) => Math.min(max, Math.max(min, value)),
      Between: (min: number, max: number) => Math.floor((min + max) / 2),
    },
    BlendModes: { ADD: 1 },
  },
}));

import { GalaxyShooterScene } from "./GalaxyShooterScene";
import { GALAXY_BOSS_MAX_HEALTH, getGalaxyWaveEnemyCount } from "../galaxyShooterRules";

function visual(x = 0, y = 0) {
  return {
    active: true, x, y, angle: 0, alpha: 1, displayWidth: 0, displayHeight: 0, destroyed: false,
    setPosition(xValue: number, yValue: number) { this.x = xValue; this.y = yValue; return this; },
    setDisplaySize(w: number, h: number) { this.displayWidth = w; this.displayHeight = h; return this; },
    setDepth() { return this; },
    setBlendMode() { return this; },
    setAlpha(value: number) { this.alpha = value; return this; },
    setAngle(value: number) { this.angle = value; return this; },
    setTint() { return this; },
    setTexture() { return this; },
    setStrokeStyle() { return this; },
    destroy() { this.destroyed = true; },
  };
}

function graphics() {
  return Object.assign(visual(), {
    fills: [] as Array<{ x: number; y: number; radius: number; alpha: number }>,
    pendingAlpha: 0,
    clear() { this.fills = []; return this; },
    fillStyle(_color: number, alpha: number) { this.pendingAlpha = alpha; return this; },
    fillCircle(x: number, y: number, radius: number) { this.fills.push({ x, y, radius, alpha: this.pendingAlpha }); return this; },
    lineStyle() { return this; },
    beginPath() { return this; },
    arc() { return this; },
    strokePath() { return this; },
  });
}

function setup(onComplete = vi.fn()) {
  const scene = new GalaxyShooterScene({ onComplete });
  // Private members are intentionally accessed here to simulate gameplay without a browser or renderer.
  const game = scene as any;
  game.scale = { width: 540, height: 1170 };
  game.background = { tilePositionY: 0 };
  game.player = visual(270, 959);
  game.shieldBubble = graphics();
  game.shieldRing = visual(270, 959);
  game.add = {
    image: (x: number, y: number) => visual(x, y),
    rectangle: (x: number, y: number) => visual(x, y),
    circle: (x: number, y: number) => visual(x, y),
  };
  return { game, onComplete };
}

describe("Galaxy Shooter scene behavior", () => {
  it("fires and follows the touch only while held, then stays in place", () => {
    const { game } = setup();
    game.onPointerDown({ id: 1, button: 0, worldX: 180, worldY: 800 });
    game.update(0, 16);
    expect([game.player.x, game.player.y]).toEqual([180, 800]);
    expect(game.playerShots).toHaveLength(1);
    game.onPointerMove({ id: 1, isDown: true, worldX: 220, worldY: 700 });
    game.update(16, 16);
    expect([game.player.x, game.player.y]).toEqual([220, 700]);
    game.onPointerUp({ id: 1 });
    const lastShotAt = game.nextShotAt;
    for (let i = 0; i < 15; i += 1) game.update(32 + i * 48, 48);
    expect(game.nextShotAt).toBe(lastShotAt);
    expect([game.player.x, game.player.y]).toEqual([220, 700]);
  });

  it("advances through every wave into the approved two-layer boss", () => {
    const { game } = setup();
    for (let wave = 1; wave <= 4; wave += 1) {
      expect(game.wave).toBe(wave);
      game.enemiesSpawned = getGalaxyWaveEnemyCount(wave);
      game.enemies = [];
      game.updateWaveFlow();
      game.elapsedMs += 1251;
      game.updateWaveFlow();
    }
    expect(game.phase).toBe("boss");
    expect(game.boss.health).toBe(GALAXY_BOSS_MAX_HEALTH);
    expect(game.boss.visual.displayHeight / game.boss.visual.displayWidth).toBeCloseTo(455 / 640);
    expect(game.boss.glow.displayWidth).toBe(game.boss.visual.displayWidth);
    game.updateBoss(0.016, 540, 1170);
    expect([game.boss.glow.x, game.boss.glow.y]).toEqual([game.boss.visual.x, game.boss.visual.y]);
  });

  it("ends in victory only after the last boss hit and reports statistics", () => {
    const { game, onComplete } = setup();
    game.startBoss();
    game.boss.health = 1;
    game.enemiesDefeated = 3;
    game.playerShots = [{ visual: visual(), x: game.boss.visual.x, y: game.boss.visual.y }];
    game.resolvePlayerShots();
    expect(game.phase).toBe("victory");
    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ phase: "victory", bossHealth: 0, enemiesDefeated: 3, score: 510 }));
  });

  it("protects for ten seconds and ends in defeat after health runs out", () => {
    const { game, onComplete } = setup();
    game.playerHealth = 1;
    game.elapsedMs = 9999;
    game.damagePlayer();
    expect(game.playerHealth).toBe(1);
    game.elapsedMs = 10000;
    game.damagePlayer();
    expect(game.playerHealth).toBe(0);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ phase: "defeat", playerHealth: 0, shieldRemainingMs: 0 }));
  });

  it("renders a fading shield bubble around the original ship for ten seconds", () => {
    const { game } = setup();
    game.updatePlayerVisual();
    expect(game.shieldBubble.fills).toEqual([{ x: 270, y: 959, radius: 45, alpha: 0.14 }]);
    expect(game.shieldRing.alpha).toBeCloseTo(0.9);
    expect(game.player.alpha).toBe(1);

    game.elapsedMs = 5_000;
    game.updatePlayerVisual();
    expect(game.shieldBubble.fills[0].alpha).toBeCloseTo(0.07);
    expect(game.shieldRing.alpha).toBeCloseTo(0.45);

    game.elapsedMs = 10_000;
    game.updatePlayerVisual();
    expect(game.shieldBubble.fills).toHaveLength(0);
    expect(game.shieldRing.alpha).toBe(0);
    expect(game.player.alpha).toBe(1);
  });
});
