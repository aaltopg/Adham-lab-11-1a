import Phaser from "phaser";
import { ASTEROID_GARDEN_TARGET_COUNT, clampShipX, circlesOverlap } from "../spaceShooterRules";
import {
  GALAXY_BOSS_MAX_HEALTH,
  GALAXY_PLAYER_MAX_HEALTH,
  GALAXY_STAGE_ID,
  GALAXY_STAGE_WAVE_COUNT,
  GalaxyMissionSnapshot,
  GalaxyPhase,
  getGalaxyNextPhase,
  getGalaxyWaveEnemyCount,
  getShieldRatio,
  getShieldRemaining,
} from "../galaxyShooterRules";

export type GalaxyShooterCallbacks = {
  onReady?: () => void;
  onProgress?: (snapshot: GalaxyMissionSnapshot) => void;
  onComplete?: (snapshot: GalaxyMissionSnapshot) => void;
  onAssetError?: (key: string) => void;
};

type Rock = {
  visual: Phaser.GameObjects.Image;
  trail: Phaser.GameObjects.Image;
  x: number;
  y: number;
  tier: number;
  hits: number;
  maxHits: number;
  baseRadius: number;
  speed: number;
  drift: number;
  phase: number;
  bornAt: number;
};
type PlayerShot = { visual: Phaser.GameObjects.Rectangle; x: number; y: number };
type EnemyShot = { visual: Phaser.GameObjects.Arc; x: number; y: number; vx: number; vy: number; radius: number };
type Enemy = { visual: Phaser.GameObjects.Image; x: number; y: number; laneX: number; phase: number; speed: number; lastShotAt: number };
type Boss = { visual: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; health: number; maxHealth: number; nextShotAt: number };

const BASE_ROCK_RADIUS = 18;
const MAX_ROCK_TIER = 3;
const PLAYER_SHIP_HALF_WIDTH = 18;
const PLAYER_SHOT_COOLDOWN_MS = 165;
const MAX_ENEMY_SHOTS = 36;
const ASSET_ROOT = "/assets/galaxy-shooter";

/** Portrait-first web port using the supplied APK's stage-one enemy/rock art and boss sprite. */
export class GalaxyShooterScene extends Phaser.Scene {
  private background!: Phaser.GameObjects.TileSprite;
  private player!: Phaser.GameObjects.Image;
  private shieldBubble!: Phaser.GameObjects.Graphics;
  private shieldRing!: Phaser.GameObjects.Image;
  private rocks: Rock[] = [];
  private playerShots: PlayerShot[] = [];
  private enemies: Enemy[] = [];
  private enemyShots: EnemyShot[] = [];
  private boss: Boss | null = null;
  private activePointerId: number | null = null;
  private pointerX = 0;
  private pointerY = 0;
  private elapsedMs = 0;
  private nextShotAt = 0;
  private targetsCleared = 0;
  private enemiesDefeated = 0;
  private score = 0;
  private playerHealth = GALAXY_PLAYER_MAX_HEALTH;
  private invulnerableUntil = 0;
  private phase: GalaxyPhase = "waves";
  private wave = 1;
  private enemiesSpawned = 0;
  private nextEnemyAt = 600;
  private waveTransitionAt = 0;
  private completed = false;
  private lastProgressAt = -1_000;
  private lastWidth = 540;
  private lastHeight = 1170;
  private resizeHandler?: (size: Phaser.Structs.Size) => void;

  constructor(private readonly callbacks?: GalaxyShooterCallbacks) {
    super("GalaxyShooterScene");
  }

  preload() {
    this.load.image("galaxy-bg", `${ASSET_ROOT}/stage1.jpg`);
    this.load.image("galaxy-plane", `${ASSET_ROOT}/player_ship.png`);
    this.load.image("galaxy-rock-large", `${ASSET_ROOT}/aerolite1-clean.png`);
    this.load.image("galaxy-rock-small", `${ASSET_ROOT}/aerolite2-clean.png`);
    this.load.image("galaxy-smoke", `${ASSET_ROOT}/yunshi.png`);
    this.load.image("galaxy-enemy21", `${ASSET_ROOT}/enemy21-sprite.png`);
    this.load.image("galaxy-stage1-boss", `${ASSET_ROOT}/boss-stage1.png`);
    this.load.image("galaxy-stage1-boss-glow", `${ASSET_ROOT}/boss-stage1-glow.png`);
    this.load.image("galaxy-shield-ring", `${ASSET_ROOT}/shield-ring.png`);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => this.callbacks?.onAssetError?.(file.key));
  }

  create() {
    const { width, height } = this.scale;
    this.lastWidth = width;
    this.lastHeight = height;
    this.background = this.add.tileSprite(width / 2, height / 2, width, height, "galaxy-bg").setOrigin(0.5).setDepth(-20);
    this.background.setTileScale(Math.max(width / 1080, 0.45), Math.max(width / 1080, 0.45));
    this.player = this.add.image(width / 2, height * 0.82, "galaxy-plane").setDisplaySize(36, 31).setDepth(10);
    this.shieldBubble = this.add.graphics().setDepth(9);
    this.shieldRing = this.add.image(width / 2, height * 0.82, "galaxy-shield-ring")
      .setDisplaySize(96, 96)
      .setTint(0x77e7ff)
      .setAlpha(0)
      .setDepth(11);
    this.resetEntities();
    this.spawnRock(0, false);
    this.spawnRock(1, false);
    this.spawnRock(0, true);

    this.input.on("pointerdown", this.onPointerDown);
    this.input.on("pointermove", this.onPointerMove);
    this.input.on("pointerup", this.onPointerUp);
    this.input.on("pointerupoutside", this.onPointerUp);
    this.resizeHandler = (size) => this.handleResize(size.width, size.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.resizeHandler) this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHandler);
      this.input.off("pointerdown", this.onPointerDown);
      this.input.off("pointermove", this.onPointerMove);
      this.input.off("pointerup", this.onPointerUp);
      this.input.off("pointerupoutside", this.onPointerUp);
      this.clearControls();
    });
    this.emitProgress(true);
    this.events.emit("ready");
    this.callbacks?.onReady?.();
  }

  private onPointerDown = (pointer: Phaser.Input.Pointer) => {
    if (pointer.button !== 0) return;
    this.activePointerId = pointer.id;
    this.pointerX = pointer.worldX;
    this.pointerY = pointer.worldY;
  };

  private onPointerMove = (pointer: Phaser.Input.Pointer) => {
    if (pointer.id !== this.activePointerId || !pointer.isDown) return;
    this.pointerX = pointer.worldX;
    this.pointerY = pointer.worldY;
  };

  private onPointerUp = (pointer: Phaser.Input.Pointer) => {
    if (pointer.id === this.activePointerId) this.activePointerId = null;
  };

  clearControls() { this.activePointerId = null; }

  resetMission() {
    this.clearControls();
    this.elapsedMs = 0;
    this.nextShotAt = 0;
    this.targetsCleared = 0;
    this.enemiesDefeated = 0;
    this.score = 0;
    this.playerHealth = GALAXY_PLAYER_MAX_HEALTH;
    this.invulnerableUntil = 0;
    this.phase = "waves";
    this.wave = 1;
    this.enemiesSpawned = 0;
    this.nextEnemyAt = 600;
    this.waveTransitionAt = 0;
    this.completed = false;
    this.lastProgressAt = -1_000;
    this.resetEntities();
    this.player.setAlpha(1).setPosition(this.scale.width / 2, this.scale.height * 0.82);
    this.updatePlayerVisual();
    this.spawnRock(0, false);
    this.spawnRock(1, false);
    this.spawnRock(0, true);
    this.emitProgress(true);
  }

  private resetEntities() {
    this.rocks.forEach((rock) => { rock.visual.destroy(); rock.trail.destroy(); });
    this.playerShots.forEach((shot) => shot.visual.destroy());
    this.enemies.forEach((enemy) => enemy.visual.destroy());
    this.enemyShots.forEach((shot) => shot.visual.destroy());
    this.boss?.visual.destroy();
    this.boss?.glow.destroy();
    this.rocks = [];
    this.playerShots = [];
    this.enemies = [];
    this.enemyShots = [];
    this.boss = null;
  }

  update(_time: number, delta: number) {
    if (!this.player?.active || this.completed) return;
    const safeDelta = Math.min(Math.max(delta, 0), 48);
    const seconds = safeDelta / 1000;
    this.elapsedMs += safeDelta;
    const { width, height } = this.scale;
    this.background.tilePositionY -= 34 * seconds;
    this.updatePlayerVisual();

    if (this.activePointerId !== null) {
      this.player.setPosition(clampShipX(this.pointerX, width, PLAYER_SHIP_HALF_WIDTH), Phaser.Math.Clamp(this.pointerY, 42, height - 48));
    }
    if (this.activePointerId !== null && this.elapsedMs >= this.nextShotAt) {
      this.spawnPlayerShot();
      this.nextShotAt = this.elapsedMs + PLAYER_SHOT_COOLDOWN_MS;
    }

    this.updateRocks(seconds, height);
    this.updateEnemies(seconds, width, height);
    this.updateEnemyShots(seconds, width, height);
    this.updatePlayerShots(seconds);
    this.updateBoss(seconds, width, height);
    this.resolvePlayerShots();
    this.resolvePlayerCollisions();
    this.updateWaveFlow();
    this.emitProgress(false);
  }

  private updateRocks(seconds: number, height: number) {
    for (const rock of this.rocks) {
      const growthInterval = 6_000 * 2 ** rock.tier;
      if (rock.tier < MAX_ROCK_TIER && this.elapsedMs - rock.bornAt >= growthInterval) {
        rock.tier += 1;
        rock.maxHits = 2 ** rock.tier;
        rock.hits = rock.maxHits;
        const grownRadius = rock.baseRadius * 2 ** rock.tier;
        const texture = rock.tier === 0 ? "galaxy-rock-small" : "galaxy-rock-large";
        const aspectRatio = rock.tier === 0 ? 59 / 49 : 100 / 77;
        rock.visual.setTexture(texture).setDisplaySize(grownRadius * 2, (grownRadius * 2) / aspectRatio);
      }
      rock.y += rock.speed * seconds;
      rock.x += Math.sin((this.elapsedMs + rock.phase) * 0.0014) * rock.drift * seconds;
      const radius = rock.baseRadius * 2 ** rock.tier;
      if (rock.y - radius > height) {
        rock.y = -radius - Phaser.Math.Between(16, 90);
        rock.x = this.randomX(radius);
      }
      rock.trail.setPosition(rock.x, rock.y - radius * 1.1).setDisplaySize(radius * 1.2, radius * 2.2).setAlpha(0.22);
      rock.visual.setPosition(rock.x, rock.y).setAngle(rock.visual.angle + 25 * seconds);
    }
  }

  private updateEnemies(seconds: number, width: number, height: number) {
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      enemy.y += enemy.speed * seconds;
      enemy.x = Phaser.Math.Clamp(enemy.laneX + Math.sin((this.elapsedMs + enemy.phase) * 0.0015) * Math.min(width * 0.11, 54), 28, width - 28);
      enemy.visual.setPosition(enemy.x, enemy.y).setAngle(Math.sin((this.elapsedMs + enemy.phase) * 0.0015) * 4);
      if (this.elapsedMs - enemy.lastShotAt >= 2_250 && this.enemyShots.length < MAX_ENEMY_SHOTS) {
        this.spawnAimedShot(enemy.x, enemy.y + 16, 220, 6);
        enemy.lastShotAt = this.elapsedMs;
      }
      if (enemy.y > height + 64) this.removeEnemy(i, false);
    }
  }

  private updateEnemyShots(seconds: number, width: number, height: number) {
    for (let i = this.enemyShots.length - 1; i >= 0; i -= 1) {
      const shot = this.enemyShots[i];
      shot.x += shot.vx * seconds;
      shot.y += shot.vy * seconds;
      shot.visual.setPosition(shot.x, shot.y);
      if (shot.y > height + 30 || shot.y < -30 || shot.x < -30 || shot.x > width + 30) {
        shot.visual.destroy();
        this.enemyShots.splice(i, 1);
      }
    }
  }

  private updatePlayerShots(seconds: number) {
    for (let i = this.playerShots.length - 1; i >= 0; i -= 1) {
      const shot = this.playerShots[i];
      shot.y -= 650 * seconds;
      shot.visual.setPosition(shot.x, shot.y);
      if (shot.y < -30) this.removePlayerShot(i);
    }
  }

  private updateBoss(_seconds: number, width: number, height: number) {
    if (!this.boss || this.phase !== "boss") return;
    const bossX = width / 2 + Math.sin(this.elapsedMs * 0.00052) * width * 0.13;
    const bossY = height * 0.18 + Math.sin(this.elapsedMs * 0.0008) * 9;
    this.boss.visual.setPosition(bossX, bossY).setAngle(Math.sin(this.elapsedMs * 0.0007) * 2.2);
    this.boss.glow.setPosition(bossX, bossY).setAngle(this.boss.visual.angle).setAlpha(0.7 + Math.sin(this.elapsedMs * 0.0032) * 0.12);
    if (this.elapsedMs >= this.boss.nextShotAt && this.enemyShots.length < MAX_ENEMY_SHOTS) {
      this.spawnBossVolley(bossX, bossY + 76);
      this.boss.nextShotAt = this.elapsedMs + 820;
    }
  }

  private updateWaveFlow() {
    if (this.phase !== "waves") return;
    const enemyCount = getGalaxyWaveEnemyCount(this.wave);
    if (this.enemiesSpawned < enemyCount && this.elapsedMs >= this.nextEnemyAt) {
      this.spawnEnemy();
      this.enemiesSpawned += 1;
      this.nextEnemyAt = this.elapsedMs + Math.max(410, 660 - this.wave * 40);
    }
    if (this.enemiesSpawned !== enemyCount || this.enemies.length > 0) return;
    if (!this.waveTransitionAt) this.waveTransitionAt = this.elapsedMs + 1_250;
    if (this.elapsedMs < this.waveTransitionAt) return;
    const next = getGalaxyNextPhase(this.wave);
    this.wave = next.wave;
    this.waveTransitionAt = 0;
    if (next.phase === "boss") this.startBoss();
    else {
      this.enemiesSpawned = 0;
      this.nextEnemyAt = this.elapsedMs + 500;
    }
    this.emitProgress(true);
  }

  private spawnEnemy() {
    const width = this.scale.width;
    const count = getGalaxyWaveEnemyCount(this.wave);
    const columns = Math.min(4, count);
    const index = this.enemiesSpawned;
    const column = index % columns;
    const row = Math.floor(index / columns);
    const laneX = width * (column + 1) / (columns + 1) + Phaser.Math.Between(-10, 10);
    const x = Phaser.Math.Clamp(laneX, 28, width - 28);
    const y = -38 - row * 52;
    const visual = this.add.image(x, y, "galaxy-enemy21").setDisplaySize(30, 52).setDepth(6);
    this.enemies.push({ visual, x, y, laneX: x, phase: Phaser.Math.Between(0, 8_000), speed: 46 + this.wave * 7, lastShotAt: this.elapsedMs + Phaser.Math.Between(600, 1_400) });
  }

  private startBoss() {
    this.phase = "boss";
    const width = this.scale.width;
    const height = this.scale.height;
    const { displayWidth, displayHeight } = this.getBossDisplaySize(width);
    const visual = this.add.image(width / 2, height * 0.18, "galaxy-stage1-boss").setDisplaySize(displayWidth, displayHeight).setDepth(8);
    const glow = this.add.image(width / 2, height * 0.18, "galaxy-stage1-boss-glow")
      .setDisplaySize(displayWidth, displayHeight)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.7)
      .setDepth(9);
    this.boss = { visual, glow, health: GALAXY_BOSS_MAX_HEALTH, maxHealth: GALAXY_BOSS_MAX_HEALTH, nextShotAt: this.elapsedMs + 850 };
    this.emitProgress(true);
  }

  private getBossDisplaySize(width: number) {
    const displayWidth = Math.min(width * 0.78, 420);
    return { displayWidth, displayHeight: displayWidth * (455 / 640) };
  }

  private spawnRock(tier: number, fromTop: boolean, origin?: { x: number; y: number }) {
    const radius = BASE_ROCK_RADIUS * 2 ** tier;
    const x = origin
      ? Phaser.Math.Clamp(origin.x, radius + 8, Math.max(radius + 8, this.scale.width - radius - 8))
      : this.randomX(radius);
    const y = origin?.y ?? (fromTop ? -radius - Phaser.Math.Between(10, 100) : Phaser.Math.Between(-radius, this.scale.height * 0.48));
    const texture = tier === 0 ? "galaxy-rock-small" : "galaxy-rock-large";
    const aspectRatio = tier === 0 ? 59 / 49 : 100 / 77;
    const diameter = radius * 2;
    const trail = this.add.image(x, y - radius * 1.1, "galaxy-smoke").setDisplaySize(radius * 1.2, radius * 2.2).setAlpha(0.22).setDepth(4);
    const visual = this.add.image(x, y, texture).setDisplaySize(diameter, diameter / aspectRatio).setDepth(5);
    const maxHits = 2 ** tier;
    this.rocks.push({ visual, trail, x, y, tier, hits: maxHits, maxHits, baseRadius: BASE_ROCK_RADIUS, speed: Phaser.Math.Between(45, 78) / (tier + 1), drift: Phaser.Math.Between(7, 18), phase: Phaser.Math.Between(0, 8_000), bornAt: this.elapsedMs });
  }

  private spawnPlayerShot() {
    const visual = this.add.rectangle(this.player.x, this.player.y - 24, 4, 18, 0xffe27c).setDepth(14);
    this.playerShots.push({ visual, x: this.player.x, y: this.player.y - 24 });
  }

  private spawnAimedShot(x: number, y: number, speed: number, radius: number) {
    const dx = this.player.x - x;
    const dy = this.player.y - y;
    const length = Math.max(1, Math.hypot(dx, dy));
    this.spawnEnemyShot(x, y, dx / length * speed, dy / length * speed, radius, 0xffa744);
  }

  private spawnBossVolley(x: number, y: number) {
    const dx = this.player.x - x;
    const dy = this.player.y - y;
    const baseAngle = Math.atan2(dy, dx);
    for (const offset of [-0.28, 0, 0.28]) {
      this.spawnEnemyShot(x, y, Math.cos(baseAngle + offset) * 250, Math.sin(baseAngle + offset) * 250, 7, 0xff9c42);
    }
  }

  private spawnEnemyShot(x: number, y: number, vx: number, vy: number, radius: number, color: number) {
    if (this.enemyShots.length >= MAX_ENEMY_SHOTS) return;
    const visual = this.add.circle(x, y, radius, color).setStrokeStyle(1, 0xffe7a5, 0.8).setDepth(9);
    this.enemyShots.push({ visual, x, y, vx, vy, radius });
  }

  private resolvePlayerShots() {
    for (let shotIndex = this.playerShots.length - 1; shotIndex >= 0; shotIndex -= 1) {
      const shot = this.playerShots[shotIndex];
      const enemyIndex = this.enemies.findIndex((enemy) => circlesOverlap({ x: shot.x, y: shot.y, radius: 5 }, { x: enemy.x, y: enemy.y, radius: 18 }));
      if (enemyIndex >= 0) {
        this.removePlayerShot(shotIndex);
        this.removeEnemy(enemyIndex, true);
        continue;
      }
      if (this.boss && circlesOverlap({ x: shot.x, y: shot.y, radius: 5 }, { x: this.boss.visual.x, y: this.boss.visual.y, radius: this.boss.visual.displayWidth * 0.34 })) {
        this.removePlayerShot(shotIndex);
        this.boss.health = Math.max(0, this.boss.health - 1);
        this.score += 10;
        if (this.boss.health === 0) {
          this.score += 500;
          this.finish("victory");
          return;
        }
        continue;
      }
      const rockIndex = this.rocks.findIndex((rock) => circlesOverlap({ x: shot.x, y: shot.y, radius: 4 }, { x: rock.x, y: rock.y, radius: rock.baseRadius * 2 ** rock.tier * 0.8 }));
      if (rockIndex < 0) continue;
      this.removePlayerShot(shotIndex);
      const rock = this.rocks[rockIndex];
      rock.hits -= 1;
      if (rock.hits > 0) continue;
      rock.visual.destroy();
      rock.trail.destroy();
      this.rocks.splice(rockIndex, 1);
      if (rock.tier > 0) {
        const childOffset = BASE_ROCK_RADIUS * 2 ** (rock.tier - 1);
        this.spawnRock(rock.tier - 1, false, { x: rock.x - childOffset, y: rock.y });
        this.spawnRock(rock.tier - 1, false, { x: rock.x + childOffset, y: rock.y });
      } else {
        this.targetsCleared += 1;
        this.score += 25;
        if (this.targetsCleared < ASTEROID_GARDEN_TARGET_COUNT) this.spawnRock(Phaser.Math.Between(0, 1), true);
      }
    }
  }

  private resolvePlayerCollisions() {
    const shielded = getShieldRemaining(this.elapsedMs) > 0 || this.elapsedMs < this.invulnerableUntil;
    if (shielded) return;
    const enemyIndex = this.enemies.findIndex((enemy) => circlesOverlap({ x: this.player.x, y: this.player.y, radius: 14 }, { x: enemy.x, y: enemy.y, radius: 18 }));
    if (enemyIndex >= 0) {
      this.removeEnemy(enemyIndex, false);
      this.damagePlayer();
      return;
    }
    const rockIndex = this.rocks.findIndex((rock) => circlesOverlap({ x: this.player.x, y: this.player.y, radius: 14 }, { x: rock.x, y: rock.y, radius: Math.min(26, rock.baseRadius * 2 ** rock.tier * 0.35) }));
    if (rockIndex >= 0) {
      const rock = this.rocks[rockIndex];
      rock.visual.destroy();
      rock.trail.destroy();
      this.rocks.splice(rockIndex, 1);
      this.damagePlayer();
      return;
    }
    const shotIndex = this.enemyShots.findIndex((shot) => circlesOverlap({ x: this.player.x, y: this.player.y, radius: 14 }, { x: shot.x, y: shot.y, radius: shot.radius }));
    if (shotIndex >= 0) {
      this.enemyShots[shotIndex].visual.destroy();
      this.enemyShots.splice(shotIndex, 1);
      this.damagePlayer();
    }
  }

  private updatePlayerVisual() {
    const shieldRemaining = getShieldRemaining(this.elapsedMs);
    this.shieldBubble.clear();
    if (shieldRemaining > 0) {
      const ratio = getShieldRatio(shieldRemaining);
      const x = this.player.x;
      const y = this.player.y;
      this.player.setAlpha(1);
      this.shieldBubble.fillStyle(0x2caed9, 0.14 * ratio).fillCircle(x, y, 45);
      this.shieldBubble.lineStyle(1.8 * ratio, 0x80f0ff, 0.58 * ratio);
      this.shieldBubble.beginPath().arc(x, y, 46, this.elapsedMs * 0.00032, this.elapsedMs * 0.00032 + 1.24, false).strokePath();
      this.shieldBubble.beginPath().arc(x, y, 46, this.elapsedMs * -0.00024 + Math.PI, this.elapsedMs * -0.00024 + Math.PI + 0.92, false).strokePath();
      this.shieldRing.setPosition(x, y).setAlpha(0.9 * ratio);
      return;
    }
    this.shieldRing.setAlpha(0);
    if (this.elapsedMs < this.invulnerableUntil) {
      this.player.setAlpha(0.4 + 0.35 * (0.5 + 0.5 * Math.sin(this.elapsedMs * 0.035)));
      return;
    }
    this.player.setAlpha(1);
  }

  private damagePlayer() {
    if (this.elapsedMs < this.invulnerableUntil || getShieldRemaining(this.elapsedMs) > 0) return;
    this.playerHealth = Math.max(0, this.playerHealth - 1);
    this.invulnerableUntil = this.elapsedMs + 850;
    this.player.setAlpha(0.42);
    this.emitProgress(true);
    if (this.playerHealth === 0) this.finish("defeat");
  }

  private removePlayerShot(index: number) {
    this.playerShots[index].visual.destroy();
    this.playerShots.splice(index, 1);
  }

  private removeEnemy(index: number, defeated: boolean) {
    const enemy = this.enemies[index];
    if (!enemy) return;
    enemy.visual.destroy();
    this.enemies.splice(index, 1);
    if (defeated) {
      this.enemiesDefeated += 1;
      this.score += 100;
      this.emitProgress(true);
    }
  }

  private finish(result: "victory" | "defeat") {
    if (this.completed) return;
    this.phase = result;
    this.completed = true;
    this.clearControls();
    const snapshot = this.getSnapshot();
    this.callbacks?.onProgress?.(snapshot);
    this.callbacks?.onComplete?.(snapshot);
  }

  private getSnapshot(): GalaxyMissionSnapshot {
    return {
      stage: GALAXY_STAGE_ID,
      phase: this.phase,
      wave: this.wave,
      waveCount: GALAXY_STAGE_WAVE_COUNT,
      score: this.score,
      targetsCleared: this.targetsCleared,
      enemiesDefeated: this.enemiesDefeated,
      bossHealth: this.boss?.health ?? 0,
      bossMaxHealth: this.boss?.maxHealth ?? GALAXY_BOSS_MAX_HEALTH,
      playerHealth: this.playerHealth,
      playerMaxHealth: GALAXY_PLAYER_MAX_HEALTH,
      shieldRemainingMs: getShieldRemaining(this.elapsedMs),
    };
  }

  private emitProgress(force: boolean) {
    if (!force && this.elapsedMs - this.lastProgressAt < 220) return;
    this.lastProgressAt = this.elapsedMs;
    this.callbacks?.onProgress?.(this.getSnapshot());
  }

  private randomX(radius: number) {
    const max = Math.max(radius + 8, this.scale.width - radius - 8);
    return Phaser.Math.Between(Math.ceil(Math.min(radius + 8, max)), Math.floor(max));
  }

  private handleResize(width: number, height: number) {
    if (!this.player || width <= 0 || height <= 0) return;
    const scaleX = width / this.lastWidth;
    const scaleY = height / this.lastHeight;
    this.background.setPosition(width / 2, height / 2).setSize(width, height);
    this.player.setPosition(clampShipX(this.player.x * scaleX, width, PLAYER_SHIP_HALF_WIDTH), this.player.y * scaleY);
    for (const rock of this.rocks) {
      rock.x *= scaleX;
      rock.y *= scaleY;
      rock.visual.setPosition(rock.x, rock.y);
      rock.trail.setPosition(rock.x, rock.y - rock.baseRadius * 2 ** rock.tier * 1.1);
    }
    for (const enemy of this.enemies) {
      enemy.x *= scaleX;
      enemy.y *= scaleY;
      enemy.laneX *= scaleX;
      enemy.visual.setPosition(enemy.x, enemy.y);
    }
    for (const shot of this.playerShots) {
      shot.x *= scaleX;
      shot.y *= scaleY;
      shot.visual.setPosition(shot.x, shot.y);
    }
    for (const shot of this.enemyShots) {
      shot.x *= scaleX;
      shot.y *= scaleY;
      shot.vx *= scaleX;
      shot.vy *= scaleY;
      shot.visual.setPosition(shot.x, shot.y);
    }
    if (this.boss) {
      const { displayWidth, displayHeight } = this.getBossDisplaySize(width);
      this.boss.visual.setDisplaySize(displayWidth, displayHeight);
      this.boss.glow.setDisplaySize(displayWidth, displayHeight);
      this.boss.visual.setPosition(width / 2, height * 0.18);
      this.boss.glow.setPosition(width / 2, height * 0.18);
    }
    this.lastWidth = width;
    this.lastHeight = height;
  }
}
