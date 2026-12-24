import Phaser from "phaser";
import {
  ICY_TOWER_DEFAULTS,
  stepPlayer,
  updateCameraFollow,
  updateCombo,
  recordJump,
  recordLanding,
  EMPTY_ICY_TOWER_STATS,
  type HorizontalInput,
  type IcyTowerPlatform,
  type IcyTowerPlayer,
  type IcyTowerStats,
} from "../icyTowerRules";

export type IcyTowerCallbacks = {
  onReady?: () => void;
  onProgress?: (floor: number, score: number, combo: number, bestCombo: number, stats: IcyTowerStats) => void;
  onGameOver?: (score: number, floor: number, stats: IcyTowerStats, canRescue: boolean) => void;
  onAssetError?: (key: string) => void;
};

type RenderedPlatform = IcyTowerPlatform & {
  view: Phaser.GameObjects.Container;
  art: Phaser.GameObjects.Graphics;
};
type RenderedCloud = { view: Phaser.GameObjects.Container; xRatio: number; yRatio: number };

const PLATFORM_HEIGHT = 34;
const PLAYER_WIDTH = 27;
const PLAYER_HEIGHT = 48;
const START_Y_RATIO = 0.68;
const PLATFORM_SPACING_RATIO = 0.103;
const SKY_BANDS = 18;

function blendColor(start: number, end: number, amount: number): number {
  const red = Math.round(((start >> 16) & 0xff) * (1 - amount) + ((end >> 16) & 0xff) * amount);
  const green = Math.round(((start >> 8) & 0xff) * (1 - amount) + ((end >> 8) & 0xff) * amount);
  const blue = Math.round((start & 0xff) * (1 - amount) + (end & 0xff) * amount);
  return (red << 16) | (green << 8) | blue;
}

/** Icy Tower's local playfield with the approved sky, grass platforms, and Dodo art. */
export class IcyTowerScene extends Phaser.Scene {
  private platforms: RenderedPlatform[] = [];
  private clouds: RenderedCloud[] = [];
  private skyBands: Phaser.GameObjects.Rectangle[] = [];
  private player!: IcyTowerPlayer;
  private playerView!: Phaser.GameObjects.Sprite;
  private score = 0;
  private combo = { count: 0, best: 0 };
  private stats: IcyTowerStats = { ...EMPTY_ICY_TOWER_STATS };
  private lastSafePlayer!: IcyTowerPlayer;
  private rescueUsed = false;
  private cameraY = 0;
  private nextFloor = 1;
  private inputDirection: HorizontalInput = 0;
  private pointerDown = false;
  private pointerStartX = 0;
  private jumpQueued = false;
  private gameOver = false;
  private lastWidth = 420;
  private lastHeight = 760;
  private worldWidth = 420;
  private runAnimationElapsed = 0;
  private currentTexture = "icy-dodo-jump";
  private currentFrame = 4;
  private readonly callbacks?: IcyTowerCallbacks;

  constructor(callbacks?: IcyTowerCallbacks) {
    super("IcyTowerScene");
    this.callbacks = callbacks;
  }

  preload() {
    this.load.spritesheet("icy-dodo-run", "/assets/adham-run.png", { frameWidth: 192, frameHeight: 320 });
    this.load.spritesheet("icy-dodo-jump", "/assets/adham-jump.png", { frameWidth: 192, frameHeight: 320 });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: { key?: string }) => this.callbacks?.onAssetError?.(file.key ?? "unknown"));
  }

  create() {
    this.lastWidth = this.scale.width;
    this.lastHeight = this.scale.height;
    this.worldWidth = this.lastWidth;
    this.drawSky(this.lastWidth, this.lastHeight);
    this.createClouds();
    this.createInitialPlatforms();
    this.player = {
      x: this.worldWidth * 0.55 - PLAYER_WIDTH / 2,
      y: this.startY() - PLAYER_HEIGHT,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      grounded: true,
      floor: 0,
    };
    this.lastSafePlayer = { ...this.player };
    this.playerView = this.add.sprite(this.player.x + PLAYER_WIDTH / 2, this.player.y + PLAYER_HEIGHT / 2, "icy-dodo-jump", 4)
      .setDisplaySize(PLAYER_WIDTH, PLAYER_HEIGHT)
      .setDepth(8);

    this.input.on("pointerdown", this.onPointerDown, this);
    this.input.on("pointermove", this.onPointerMove, this);
    this.input.on("pointerup", this.onPointerUp, this);
    this.input.on("pointerupoutside", this.onPointerUp, this);
    this.input.on("pointerout", this.onPointerUp, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.callbacks?.onReady?.();
  }

  update(_time: number, deltaMs: number) {
    if (this.gameOver) return;
    const dt = Math.min(0.033, Math.max(0, deltaMs / 1000));
    const wasGrounded = this.player.grounded;
    const requestedJump = this.jumpQueued && wasGrounded;
    const result = stepPlayer(this.player, this.inputDirection, this.jumpQueued, dt, this.platforms, ICY_TOWER_DEFAULTS);
    this.jumpQueued = false;
    if (requestedJump) this.stats = recordJump(this.stats);
    this.player = { ...result.player, x: Phaser.Math.Clamp(result.player.x, 0, this.worldWidth - result.player.width) };

    if (result.landedPlatform) {
      this.combo = updateCombo(this.combo, "land");
      this.stats = recordLanding(this.stats, this.player.floor, this.combo);
      this.score = this.stats.score;
      this.lastSafePlayer = { ...this.player };
      this.callbacks?.onProgress?.(this.player.floor, this.score, this.combo.count, this.combo.best, this.stats);
    }
    if (this.player.floor + 5 > this.nextFloor) this.generatePlatformsThrough(this.player.floor + 12);
    if (this.player.y > this.cameraY + this.lastHeight + 180) {
      this.combo = updateCombo(this.combo, "miss");
      this.endGame();
      return;
    }

    const follow = updateCameraFollow(this.cameraY, this.player.y, dt, ICY_TOWER_DEFAULTS);
    this.cameraY = follow.y;
    this.cameras.main.scrollY = this.cameraY;
    this.updatePlayerAppearance(deltaMs);
    for (const platform of this.platforms) {
      platform.view.setVisible(platform.y > this.cameraY - 100 && platform.y < this.cameraY + this.lastHeight + 180);
    }
  }

  /** Called by the overlaid JUMP image button; gameplay-area touches remain movement-only. */
  pressJump() {
    if (!this.gameOver) this.jumpQueued = true;
  }

  rescuePlayer(): boolean {
    if (!this.gameOver || this.rescueUsed) return false;
    this.rescueUsed = true;
    this.gameOver = false;
    this.player = { ...this.lastSafePlayer, vx: 0, vy: ICY_TOWER_DEFAULTS.jumpVelocity * 0.45, grounded: false };
    this.cameraY = Math.min(0, this.player.y - this.lastHeight * 0.55);
    this.cameras.main.scrollY = this.cameraY;
    this.playerView.setPosition(this.player.x + PLAYER_WIDTH / 2, this.player.y + PLAYER_HEIGHT / 2);
    this.callbacks?.onProgress?.(this.player.floor, this.stats.score, this.combo.count, this.combo.best, this.stats);
    return true;
  }

  clearControls() {
    this.pointerDown = false;
    this.inputDirection = 0;
    this.jumpQueued = false;
  }

  resetGame() {
    this.clearControls();
    this.platforms.forEach((platform) => platform.view.destroy());
    this.platforms = [];
    this.nextFloor = 1;
    this.score = 0;
    this.combo = { count: 0, best: 0 };
    this.stats = { ...EMPTY_ICY_TOWER_STATS };
    this.rescueUsed = false;
    this.cameraY = 0;
    this.gameOver = false;
    this.runAnimationElapsed = 0;
    this.createInitialPlatforms();
    this.player = {
      x: this.worldWidth * 0.55 - PLAYER_WIDTH / 2,
      y: this.startY() - PLAYER_HEIGHT,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      grounded: true,
      floor: 0,
    };
    this.lastSafePlayer = { ...this.player };
    this.setDodoFrame("icy-dodo-jump", 4);
    this.playerView.setPosition(this.player.x + PLAYER_WIDTH / 2, this.player.y + PLAYER_HEIGHT / 2).setFlipX(false);
    this.cameras.main.scrollY = 0;
    this.callbacks?.onProgress?.(0, 0, 0, 0, this.stats);
  }

  private startY() { return this.lastHeight * START_Y_RATIO; }

  private platformSpacing() { return Phaser.Math.Clamp(this.lastHeight * PLATFORM_SPACING_RATIO, 78, 110); }

  private drawSky(width: number, height: number) {
    const top = 0x121a39;
    const bottom = 0x274f7b;
    const bandHeight = height / SKY_BANDS;
    for (let index = 0; index < SKY_BANDS; index += 1) {
      const color = blendColor(top, bottom, index / Math.max(1, SKY_BANDS - 1));
      let band = this.skyBands[index];
      if (!band) {
        band = this.add.rectangle(0, 0, width, bandHeight + 2, color, 1).setOrigin(0).setScrollFactor(0).setDepth(-30);
        this.skyBands[index] = band;
      }
      band.setPosition(0, index * bandHeight).setSize(width, bandHeight + 2).setFillStyle(color, 1);
    }
  }

  private createClouds() {
    const placements = [
      { x: 0.17, y: 0.10, scale: 0.78 },
      { x: 0.82, y: 0.23, scale: 0.94 },
      { x: 0.22, y: 0.35, scale: 0.75 },
      { x: 0.83, y: 0.49, scale: 0.88 },
      { x: 0.12, y: 0.65, scale: 0.95 },
      { x: 0.58, y: 0.75, scale: 0.68 },
    ];
    this.clouds = placements.map(({ x, y, scale }) => {
      const art = this.add.graphics();
      art.fillStyle(0x6587a8, 0.18).fillRoundedRect(-38, 6, 76, 18, 9);
      art.fillStyle(0xffffff, 0.96);
      art.fillRoundedRect(-39, -1, 78, 19, 10);
      art.fillCircle(-20, -8, 15);
      art.fillCircle(0, -15, 22);
      art.fillCircle(19, -7, 16);
      const view = this.add.container(x * this.lastWidth, y * this.lastHeight).setDepth(1).setScrollFactor(0.14);
      view.add(art).setScale(scale);
      return { view, xRatio: x, yRatio: y };
    });
  }

  private createInitialPlatforms() {
    this.addPlatform({ id: 0, floor: 0, x: this.worldWidth * 0.35, y: this.startY(), width: this.worldWidth * 0.43 });
    this.addPlatform({ id: -1, floor: -1, x: this.worldWidth * 0.08, y: this.startY() + this.platformSpacing(), width: this.worldWidth * 0.43 });
    this.generatePlatformsThrough(16);
  }

  private generatePlatformsThrough(lastFloor: number) {
    while (this.nextFloor <= lastFloor) {
      const floor = this.nextFloor;
      const { x, width } = this.platformGeometry(floor);
      this.addPlatform({ id: floor, floor, x, y: this.startY() - floor * this.platformSpacing(), width });
      this.nextFloor += 1;
    }
  }

  private platformGeometry(floor: number) {
    const width = Math.min(220, Math.max(128, this.worldWidth * 0.4));
    const inset = Math.min(28, this.worldWidth * 0.07);
    const x = floor % 2 === 1
      ? inset
      : Math.max(inset, this.worldWidth - inset - width);
    return { x, width };
  }

  private addPlatform(platform: IcyTowerPlatform) {
    const view = this.add.container(platform.x, platform.y).setDepth(4);
    const art = this.add.graphics();
    this.drawPlatform(art, platform.width);
    view.add(art);
    this.platforms.push({ ...platform, view, art });
  }

  private drawPlatform(art: Phaser.GameObjects.Graphics, width: number) {
    art.clear();
    art.fillStyle(0x102947, 0.32).fillRoundedRect(5, 9, width, PLATFORM_HEIGHT, 11);
    art.fillStyle(0x101a38, 1).fillRoundedRect(0, 4, width, PLATFORM_HEIGHT - 3, 10);
    art.fillStyle(0x1a2850, 1).fillRoundedRect(1, 5, width - 2, PLATFORM_HEIGHT - 8, 9);
    art.fillStyle(0x09b6c8, 1).fillRoundedRect(0, 0, width, 12, 8);
    art.fillStyle(0x69e8ed, 1).fillRoundedRect(0, 0, width, 4, 4);
    art.fillStyle(0xf2bc50, 0.9).fillCircle(width * 0.2, 19, 3.2);
    art.fillStyle(0x0d1935, 0.9).fillCircle(width * 0.5, 26, 2.2);
    art.fillStyle(0xf2bc50, 0.8).fillCircle(width * 0.78, 18, 2.6);
  }

  private updatePlayerAppearance(deltaMs: number) {
    const moving = Math.abs(this.player.vx) > 20;
    if (this.player.grounded && moving) this.runAnimationElapsed += deltaMs;
    else this.runAnimationElapsed = 0;

    let texture = "icy-dodo-jump";
    let frame = this.player.vy < 0 || this.player.grounded ? 4 : 6;
    if (this.player.grounded && moving) {
      const runFrames = [0, 1, 2, 4, 5, 6];
      texture = "icy-dodo-run";
      frame = runFrames[Math.floor(this.runAnimationElapsed / 95) % runFrames.length];
    }
    this.setDodoFrame(texture, frame);
    this.playerView.setPosition(this.player.x + PLAYER_WIDTH / 2, this.player.y + PLAYER_HEIGHT / 2).setFlipX(this.player.vx < -20);
  }

  private setDodoFrame(texture: string, frame: number) {
    if (this.currentTexture === texture && this.currentFrame === frame) return;
    this.currentTexture = texture;
    this.currentFrame = frame;
    this.playerView?.setTexture(texture, frame).setDisplaySize(PLAYER_WIDTH, PLAYER_HEIGHT);
  }

  private endGame() {
    if (this.gameOver) return;
    this.gameOver = true;
    this.clearControls();
    this.combo = updateCombo(this.combo, "miss");
    this.callbacks?.onGameOver?.(this.stats.score, this.player.floor, this.stats, !this.rescueUsed);
  }

  private onPointerDown(pointer: Phaser.Input.Pointer) {
    if (this.gameOver || pointer.button !== 0) return;
    this.pointerDown = true;
    this.pointerStartX = pointer.x;
    this.inputDirection = 0;
  }

  private onPointerMove(pointer: Phaser.Input.Pointer) {
    if (!this.pointerDown || this.gameOver) return;
    const dx = pointer.x - this.pointerStartX;
    this.inputDirection = dx > 14 ? 1 : dx < -14 ? -1 : 0;
  }

  private onPointerUp() { this.pointerDown = false; this.inputDirection = 0; }

  private onResize(size: Phaser.Structs.Size) {
    if (size.width <= 0 || size.height <= 0 || !this.player) return;
    const widthRatio = size.width / Math.max(1, this.lastWidth);
    const heightRatio = size.height / Math.max(1, this.lastHeight);
    this.worldWidth = size.width;
    this.player.x = Phaser.Math.Clamp(this.player.x * widthRatio, 0, size.width - this.player.width);
    this.player.y = (this.player.y + this.player.height) * heightRatio - this.player.height;
    this.cameraY *= heightRatio;
    this.lastWidth = size.width;
    this.lastHeight = size.height;

    this.drawSky(size.width, size.height);
    for (const cloud of this.clouds) cloud.view.setPosition(cloud.xRatio * size.width, cloud.yRatio * size.height);
    for (const platform of this.platforms) {
      const geometry = platform.floor === 0
        ? { x: size.width * 0.35, width: size.width * 0.43 }
        : platform.floor === -1
          ? { x: size.width * 0.08, width: size.width * 0.43 }
          : this.platformGeometry(platform.floor);
      platform.x = geometry.x;
      platform.width = geometry.width;
      platform.y = this.startY() - platform.floor * this.platformSpacing();
      platform.view.setPosition(platform.x, platform.y);
      this.drawPlatform(platform.art, platform.width);
    }
    this.playerView.setPosition(this.player.x + PLAYER_WIDTH / 2, this.player.y + PLAYER_HEIGHT / 2);
    this.cameras.main.scrollY = this.cameraY;
  }

  private cleanup() {
    this.input.off("pointerdown", this.onPointerDown, this);
    this.input.off("pointermove", this.onPointerMove, this);
    this.input.off("pointerup", this.onPointerUp, this);
    this.input.off("pointerupoutside", this.onPointerUp, this);
    this.input.off("pointerout", this.onPointerUp, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.clearControls();
  }
}
