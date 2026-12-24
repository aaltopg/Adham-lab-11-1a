import Phaser from "phaser";
import {
  ASTEROID_GARDEN_TARGET_COUNT,
  clampShipX,
  circlesOverlap,
  isAsteroidGardenComplete,
  wrapAsteroidY,
} from "../spaceShooterRules";

export type AsteroidGardenControl = "left" | "right" | "fire";
export type AsteroidGardenCallbacks = {
  onReady?: () => void;
  onProgress?: (targetsCleared: number) => void;
  onComplete?: () => void;
  onAssetError?: (key: string) => void;
};

type Star = { visual: Phaser.GameObjects.Arc; radius: number; speed: number };
type Asteroid = {
  visual: Phaser.GameObjects.Container;
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  driftPhase: number;
  rotationSpeed: number;
};
type EnergyShot = { visual: Phaser.GameObjects.Container; x: number; y: number; radius: number; speed: number };

export class AsteroidGardenScene extends Phaser.Scene {
  private background!: Phaser.GameObjects.Graphics;
  private player!: Phaser.GameObjects.Container;
  private stars: Star[] = [];
  private asteroids: Asteroid[] = [];
  private shots: EnergyShot[] = [];
  private activePointerId: number | null = null;
  private touchX = 0;
  private touchY = 0;
  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private fireKey?: Phaser.Input.Keyboard.Key;
  private resizeHandler?: (size: Phaser.Structs.Size) => void;
  private targetsCleared = 0;
  private completed = false;
  private elapsedMs = 0;
  private nextShotAt = 0;
  private lastWidth = 540;
  private lastHeight = 960;
  private reduceMotion = false;

  constructor(private readonly callbacks?: AsteroidGardenCallbacks) {
    super("AsteroidGardenScene");
  }

  create() {
    const { width, height } = this.scale;
    this.lastWidth = width;
    this.lastHeight = height;
    this.reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    this.background = this.add.graphics().setDepth(-100);
    this.drawBackground(width, height);
    this.createStarfield(width, height);
    this.player = this.createPlayer(width, height);
    for (let index = 0; index < 4; index++) this.asteroids.push(this.createAsteroid(false));

    const keyboard = this.input.keyboard;
    if (keyboard) {
      keyboard.addCapture([
        Phaser.Input.Keyboard.KeyCodes.LEFT,
        Phaser.Input.Keyboard.KeyCodes.RIGHT,
        Phaser.Input.Keyboard.KeyCodes.A,
        Phaser.Input.Keyboard.KeyCodes.D,
        Phaser.Input.Keyboard.KeyCodes.SPACE,
      ]);
      this.leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.aKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.dKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.fireKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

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
    this.events.emit("ready");
    this.callbacks?.onReady?.();
  }

  private onPointerDown = (pointer: Phaser.Input.Pointer) => {
    if (pointer.button !== 0) return;
    this.activePointerId = pointer.id;
    this.touchX = pointer.worldX;
    this.touchY = pointer.worldY;
  };

  private onPointerMove = (pointer: Phaser.Input.Pointer) => {
    if (pointer.id !== this.activePointerId || !pointer.isDown) return;
    this.touchX = pointer.worldX;
    this.touchY = pointer.worldY;
  };

  private onPointerUp = (pointer: Phaser.Input.Pointer) => {
    if (pointer.id === this.activePointerId) this.activePointerId = null;
  }

  clearControls() {
    this.activePointerId = null;
  }

  resetMission() {
    this.clearControls();
    this.targetsCleared = 0;
    this.completed = false;
    this.elapsedMs = 0;
    this.nextShotAt = 0;
    for (const asteroid of this.asteroids) asteroid.visual.destroy();
    for (const shot of this.shots) shot.visual.destroy();
    this.asteroids = [];
    this.shots = [];
    for (let index = 0; index < 4; index++) this.asteroids.push(this.createAsteroid(false));
    this.events.emit("progress", this.targetsCleared);
    this.callbacks?.onProgress?.(this.targetsCleared);
  }

  update(_time: number, delta: number) {
    if (!this.player?.active || this.completed) return;
    const deltaSeconds = Math.min(Math.max(delta, 0), 48) / 1000;
    this.elapsedMs += Math.max(delta, 0);
    const width = this.scale.width;
    const height = this.scale.height;

    if (this.activePointerId !== null) {
      this.player.setPosition(
        clampShipX(this.touchX, width, 58),
        Phaser.Math.Clamp(this.touchY, 72, Math.max(72, height - 72)),
      );
    } else {
      const wantsLeft = Boolean(this.leftKey?.isDown || this.aKey?.isDown);
      const wantsRight = Boolean(this.rightKey?.isDown || this.dKey?.isDown);
      const moveDirection = Number(wantsRight) - Number(wantsLeft);
      this.player.x = clampShipX(this.player.x + moveDirection * 300 * deltaSeconds, width, 58);
    }

    const wantsFire = this.activePointerId !== null || Boolean(this.fireKey?.isDown);
    if (wantsFire && this.elapsedMs >= this.nextShotAt) {
      this.spawnShot();
      this.nextShotAt = this.elapsedMs + 190;
    }

    for (const star of this.stars) {
      const nextY = star.visual.y + star.speed * deltaSeconds;
      star.visual.setY(nextY > height ? -star.radius : nextY);
    }

    for (const asteroid of this.asteroids) {
      asteroid.y += asteroid.speed * deltaSeconds;
      asteroid.x += Math.sin((_time + asteroid.driftPhase) * 0.001) * asteroid.drift * deltaSeconds;
      asteroid.visual.rotation += asteroid.rotationSpeed * deltaSeconds;
      if (asteroid.y - asteroid.radius > height) {
        asteroid.y = wrapAsteroidY(asteroid.y, height, asteroid.radius);
        asteroid.x = this.randomX(asteroid.radius);
      }
      asteroid.visual.setPosition(asteroid.x, asteroid.y);
    }

    for (let shotIndex = this.shots.length - 1; shotIndex >= 0; shotIndex--) {
      const shot = this.shots[shotIndex];
      shot.y -= shot.speed * deltaSeconds;
      shot.visual.setPosition(shot.x, shot.y);
      if (shot.y < -30) {
        shot.visual.destroy();
        this.shots.splice(shotIndex, 1);
      }
    }

    this.resolveHits();
  }

  private drawBackground(width: number, height: number) {
    const g = this.background;
    g.clear();
    g.fillGradientStyle(0x153b61, 0x153b61, 0x071326, 0x071326, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(0x0c3d5c, 0.16);
    g.fillEllipse(width * 0.52, height * 0.34, width * 1.35, height * 0.38);
    g.lineStyle(2, 0x61dff5, 0.16);
    g.strokeEllipse(width * 0.5, height * 0.65, width * 1.28, height * 0.31);
    g.lineStyle(2, 0xf4c96b, 0.12);
    g.strokeEllipse(width * 0.5, height * 0.68, width * 1.55, height * 0.47);
  }

  private createStarfield(width: number, height: number) {
    this.stars = [];
    const starCount = width < 420 ? 26 : 38;
    for (let index = 0; index < starCount; index++) {
      const radius = Phaser.Math.FloatBetween(0.8, 2.1);
      const color = index % 5 === 0 ? 0xf4c96b : 0xb0f9ff;
      const star = this.add.circle(
        Phaser.Math.Between(0, Math.ceil(width)),
        Phaser.Math.Between(0, Math.ceil(height)),
        radius,
        color,
        Phaser.Math.FloatBetween(0.24, 0.68),
      ).setDepth(-80);
      this.stars.push({ visual: star, radius, speed: Phaser.Math.Between(12, 42) });
    }
  }

  private createPlayer(width: number, height: number): Phaser.GameObjects.Container {
    const ship = this.add.container(width / 2, height * 0.8).setDepth(12);

    const exhaust = this.add.graphics();
    exhaust.fillStyle(0x45d8ff, 0.78);
    exhaust.fillTriangle(-20, 43, -13, 69, -7, 43);
    exhaust.fillTriangle(7, 43, 13, 69, 20, 43);
    exhaust.fillStyle(0xf4c96b, 0.9);
    exhaust.fillTriangle(-15, 45, -13, 60, -10, 45);
    exhaust.fillTriangle(10, 45, 13, 60, 15, 45);
    ship.add(exhaust);

    const hull = this.add.graphics();
    hull.fillStyle(0xeaf2f8, 1);
    hull.beginPath();
    hull.moveTo(0, -76);
    hull.lineTo(13, -42);
    hull.lineTo(22, -18);
    hull.lineTo(50, -2);
    hull.lineTo(58, 17);
    hull.lineTo(38, 14);
    hull.lineTo(27, 33);
    hull.lineTo(21, 51);
    hull.lineTo(-21, 51);
    hull.lineTo(-27, 33);
    hull.lineTo(-38, 14);
    hull.lineTo(-58, 17);
    hull.lineTo(-50, -2);
    hull.lineTo(-22, -18);
    hull.lineTo(-13, -42);
    hull.closePath();
    hull.fillPath();
    hull.lineStyle(3, 0x58cdec, 1);
    hull.strokePath();
    ship.add(hull);

    const wingPanels = this.add.graphics();
    wingPanels.fillStyle(0x17334f, 1);
    wingPanels.beginPath();
    wingPanels.moveTo(-12, -29);
    wingPanels.lineTo(-49, -3);
    wingPanels.lineTo(-54, 11);
    wingPanels.lineTo(-31, 8);
    wingPanels.lineTo(-19, 25);
    wingPanels.lineTo(-11, 10);
    wingPanels.closePath();
    wingPanels.fillPath();
    wingPanels.lineStyle(1.5, 0x92eaff, 0.9);
    wingPanels.strokePath();
    wingPanels.beginPath();
    wingPanels.moveTo(12, -29);
    wingPanels.lineTo(49, -3);
    wingPanels.lineTo(54, 11);
    wingPanels.lineTo(31, 8);
    wingPanels.lineTo(19, 25);
    wingPanels.lineTo(11, 10);
    wingPanels.closePath();
    wingPanels.fillPath();
    wingPanels.strokePath();
    wingPanels.fillStyle(0x6dbbd4, 0.9);
    wingPanels.fillTriangle(-45, 4, -33, 4, -39, 9);
    wingPanels.fillTriangle(45, 4, 33, 4, 39, 9);
    ship.add(wingPanels);

    const fuselage = this.add.graphics();
    fuselage.fillStyle(0x294967, 1);
    fuselage.fillTriangle(-13, -43, 13, -43, 0, 42);
    fuselage.fillStyle(0xb5edf6, 0.95);
    fuselage.fillTriangle(0, -70, -5, -42, 0, -25);
    fuselage.fillTriangle(0, -70, 5, -42, 0, -25);
    fuselage.lineStyle(1.5, 0x71d9f0, 0.95);
    fuselage.lineBetween(-11, -36, -3, -14);
    fuselage.lineBetween(11, -36, 3, -14);
    fuselage.fillStyle(0xf4c96b, 1);
    fuselage.fillTriangle(0, -75, -4, -65, 4, -65);
    fuselage.fillStyle(0x142a42, 1);
    fuselage.fillRoundedRect(-21, 31, 13, 22, 4);
    fuselage.fillRoundedRect(8, 31, 13, 22, 4);
    fuselage.fillStyle(0x54dcff, 0.98);
    fuselage.fillRoundedRect(-17, 35, 5, 17, 2);
    fuselage.fillRoundedRect(12, 35, 5, 17, 2);
    ship.add(fuselage);

    const dShield = this.add.graphics();
    dShield.fillStyle(0x0b2944, 0.98);
    dShield.beginPath();
    dShield.moveTo(0, -44);
    dShield.lineTo(17, -37);
    dShield.lineTo(15, -20);
    dShield.lineTo(0, -10);
    dShield.lineTo(-15, -20);
    dShield.lineTo(-17, -37);
    dShield.closePath();
    dShield.fillPath();
    dShield.lineStyle(2.5, 0xf4c96b, 1);
    dShield.strokePath();
    dShield.lineStyle(1, 0x73e3fb, 0.95);
    dShield.lineBetween(-11, -36, -7, -40);
    dShield.lineBetween(11, -36, 7, -40);
    ship.add(dShield);

    const letterD = this.add.text(0, -28, "D", {
      fontFamily: "Georgia, Times New Roman, serif",
      fontSize: "27px",
      fontStyle: "bold",
      color: "#ffda78",
      stroke: "#08253d",
      strokeThickness: 3,
    }).setOrigin(0.5);
    ship.add(letterD);

    const canopy = this.add.graphics();
    canopy.fillStyle(0x0e3956, 0.12);
    canopy.fillEllipse(0, -27, 48, 56);
    canopy.lineStyle(2, 0xb0f9ff, 0.88);
    canopy.strokeEllipse(0, -27, 48, 56);
    canopy.lineStyle(1, 0xf4c96b, 0.78);
    canopy.lineBetween(-17, -6, 17, -6);
    ship.add(canopy);
    return ship;
  }

  private createAsteroid(spawnAtTop: boolean): Asteroid {
    const height = this.scale.height;
    const radius = Phaser.Math.Between(27, 39);
    const x = this.randomX(radius);
    const y = spawnAtTop
      ? -radius - Phaser.Math.Between(18, 120)
      : Phaser.Math.Between(-radius, Math.max(-radius, Math.floor(height * 0.58)));
    const rock = this.add.graphics();
    const vertices = Array.from({ length: 9 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 9 - Math.PI / 2;
      const size = radius * Phaser.Math.FloatBetween(0.75, 1.03);
      return { x: Math.cos(angle) * size, y: Math.sin(angle) * size };
    });
    rock.fillStyle(0x436a7b, 1);
    rock.beginPath();
    rock.moveTo(vertices[0].x, vertices[0].y);
    for (const vertex of vertices.slice(1)) rock.lineTo(vertex.x, vertex.y);
    rock.closePath();
    rock.fillPath();
    rock.lineStyle(2.5, 0x61dff5, 0.9);
    rock.strokePath();
    rock.fillStyle(0x1b4054, 0.98);
    rock.fillCircle(-radius * 0.08, radius * 0.08, radius * 0.43);
    rock.fillStyle(0xf4c96b, 0.98);
    rock.fillTriangle(-radius * 0.26, -radius * 0.08, radius * 0.04, -radius * 0.43, radius * 0.16, radius * 0.11);
    rock.fillTriangle(-radius * 0.04, radius * 0.18, radius * 0.22, -radius * 0.04, radius * 0.28, radius * 0.34);
    rock.lineStyle(1, 0xb0f9ff, 0.55);
    rock.lineBetween(-radius * 0.55, -radius * 0.36, -radius * 0.16, -radius * 0.19);

    const visual = this.add.container(x, y);
    visual.add(rock);
    visual.setDepth(4);
    return {
      visual,
      x,
      y,
      radius,
      speed: Phaser.Math.Between(48, 88),
      drift: Phaser.Math.Between(8, 25),
      driftPhase: Phaser.Math.Between(0, 8000),
      rotationSpeed: Phaser.Math.FloatBetween(-0.45, 0.45),
    };
  }

  private randomX(radius: number): number {
    const width = this.scale.width;
    const min = Math.min(width / 2, radius + 12);
    const max = Math.max(width / 2, width - radius - 12);
    return Phaser.Math.Between(Math.floor(min), Math.floor(max));
  }

  private spawnShot() {
    const visual = this.add.container(this.player.x, this.player.y - 59).setDepth(18);
    const bolt = this.add.graphics();
    bolt.fillStyle(0xf4c96b, 1);
    bolt.fillRect(-4, -11, 8, 26);
    bolt.fillStyle(0xb0f9ff, 0.96);
    bolt.fillRect(-2, -17, 4, 18);
    visual.add(bolt);
    this.shots.push({ visual, x: this.player.x, y: this.player.y - 59, radius: 8, speed: 610 });
  }

  private resolveHits() {
    for (let shotIndex = this.shots.length - 1; shotIndex >= 0; shotIndex--) {
      const shot = this.shots[shotIndex];
      for (let asteroidIndex = this.asteroids.length - 1; asteroidIndex >= 0; asteroidIndex--) {
        const asteroid = this.asteroids[asteroidIndex];
        if (!circlesOverlap(
          { x: shot.x, y: shot.y, radius: shot.radius },
          { x: asteroid.x, y: asteroid.y, radius: asteroid.radius * 0.82 },
        )) continue;

        shot.visual.destroy();
        asteroid.visual.destroy();
        this.shots.splice(shotIndex, 1);
        this.asteroids.splice(asteroidIndex, 1);
        this.targetsCleared += 1;
        this.events.emit("progress", this.targetsCleared);
        this.callbacks?.onProgress?.(this.targetsCleared);
        this.showCrystalBurst(asteroid.x, asteroid.y);
        if (isAsteroidGardenComplete(this.targetsCleared)) {
          this.completed = true;
          this.clearControls();
          this.events.emit("complete");
          this.callbacks?.onComplete?.();
          return;
        }
        this.asteroids.push(this.createAsteroid(true));
        break;
      }
    }
  }

  private showCrystalBurst(x: number, y: number) {
    if (this.reduceMotion) return;
    const burst = this.add.graphics().setPosition(x, y).setDepth(20);
    burst.lineStyle(2, 0xf4c96b, 0.95);
    for (let index = 0; index < 6; index++) {
      const angle = (Math.PI * 2 * index) / 6;
      burst.lineBetween(0, 0, Math.cos(angle) * 15, Math.sin(angle) * 15);
    }
    this.tweens.add({
      targets: burst,
      alpha: 0,
      scale: 1.8,
      duration: 180,
      onComplete: () => burst.destroy(),
    });
  }

  private handleResize(width: number, height: number) {
    if (!this.player || width <= 0 || height <= 0) return;
    const previousWidth = this.lastWidth || width;
    const previousHeight = this.lastHeight || height;
    this.drawBackground(width, height);
    for (const star of this.stars) {
      star.visual.setPosition(star.visual.x / previousWidth * width, star.visual.y / previousHeight * height);
    }
    for (const asteroid of this.asteroids) {
      asteroid.x = clampShipX(asteroid.x / previousWidth * width, width, asteroid.radius);
      asteroid.y = asteroid.y / previousHeight * height;
      asteroid.visual.setPosition(asteroid.x, asteroid.y);
    }
    this.player.setPosition(
      clampShipX(this.player.x / previousWidth * width, width, 58),
      height * 0.8,
    );
    this.lastWidth = width;
    this.lastHeight = height;
  }
}
