import Phaser from "phaser";
import {
  chooseNextBurrow,
  isBurrowTargetHit,
  isMoonlitBurrowComplete,
  MOONLIT_BURROW_COUNT,
  MOONLIT_BURROW_TARGET_COUNT,
} from "../moonlitBurrowRules";

type Point = { x: number; y: number };
const HAND_MALLET_GRIP = { x: 12, y: -44 } as const;

export type MoonlitBurrowCallbacks = {
  onReady?: () => void;
  onProgress?: (friendsHelped: number) => void;
  onComplete?: () => void;
  onAssetError?: (key: string) => void;
};

type Burrow = {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  friend: Phaser.GameObjects.Container;
};

export class MoonlitBurrowScene extends Phaser.Scene {
  private background!: Phaser.GameObjects.Graphics;
  private burrowBase!: Phaser.GameObjects.Graphics;
  private burrowFront!: Phaser.GameObjects.Graphics;
  private burrows: Burrow[] = [];
  private hand?: Phaser.GameObjects.Container;
  private mallet?: Phaser.GameObjects.Container;
  private resizeHandler?: (size: Phaser.Structs.Size) => void;
  private activeBurrow = -1;
  private previousBurrow = -1;
  private friendsHelped = 0;
  private completed = false;
  private elapsedMs = 0;
  private nextSpawnAt = 0;
  private activeUntil = 0;
  private lastWidth = 540;
  private lastHeight = 960;
  private reduceMotion = false;
  private readonly pointerHandler = (pointer: Phaser.Input.Pointer) => this.handlePointer(pointer);
  private readonly keyboardHandler = (event: KeyboardEvent) => this.handleKeyboard(event);

  constructor(private readonly callbacks?: MoonlitBurrowCallbacks) {
    super("MoonlitBurrowScene");
  }

  create() {
    const { width, height } = this.scale;
    this.lastWidth = width;
    this.lastHeight = height;
    this.reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    this.background = this.add.graphics().setDepth(-100);
    this.burrowBase = this.add.graphics().setDepth(1);
    this.burrowFront = this.add.graphics().setDepth(7);
    this.createFriends();
    this.hand = this.createHand().setDepth(10);
    this.mallet = this.createMallet();
    this.hand.add(this.mallet);
    const grip = this.add.graphics();
    grip.fillStyle(0xe7b38b, 1);
    grip.lineStyle(2, 0x956147, 0.96);
    grip.fillRoundedRect(-2, -50, 21, 10, 5);
    grip.strokeRoundedRect(-2, -50, 21, 10, 5);
    grip.fillRoundedRect(-4, -41, 23, 10, 5);
    grip.strokeRoundedRect(-4, -41, 23, 10, 5);
    grip.fillRoundedRect(-3, -32, 20, 9, 4.5);
    grip.strokeRoundedRect(-3, -32, 20, 9, 4.5);
    grip.fillStyle(0xf0c39a, 1);
    grip.fillEllipse(15, -43, 17, 13);
    grip.lineStyle(2, 0x956147, 0.96);
    grip.strokeEllipse(15, -43, 17, 13);
    grip.lineStyle(1, 0xb87c58, 0.8);
    grip.lineBetween(1, -46, 10, -46);
    grip.lineBetween(0, -37, 10, -37);
    this.hand.add(grip);
    this.drawWorld(width, height);

    this.input.on("pointerdown", this.pointerHandler);
    if (this.input.keyboard) this.input.keyboard.on("keydown", this.keyboardHandler);
    this.resizeHandler = (size) => this.handleResize(size.width, size.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.resizeHandler) this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHandler);
      this.input.off("pointerdown", this.pointerHandler);
      this.input.keyboard?.off("keydown", this.keyboardHandler);
      if (this.mallet) this.tweens.killTweensOf(this.mallet);
      for (const burrow of this.burrows) this.tweens.killTweensOf(burrow.friend);
    });

    this.spawnFriend();
    this.events.emit("ready");
    this.callbacks?.onReady?.();
  }

  update(_time: number, delta: number) {
    if (this.completed) return;
    this.elapsedMs += Math.max(0, delta);
    if (this.activeBurrow >= 0 && this.elapsedMs >= this.activeUntil) {
      this.hideActiveFriend();
      this.nextSpawnAt = this.elapsedMs + 260;
    }
    if (this.activeBurrow < 0 && this.elapsedMs >= this.nextSpawnAt) this.spawnFriend();
  }

  tapBurrow(index: number): boolean {
    if (this.completed || !Number.isInteger(index) || index < 0 || index >= this.burrows.length) return false;
    const burrow = this.burrows[index];
    this.animateMallet(burrow.x, burrow.y - 16);
    if (!isBurrowTargetHit(this.activeBurrow, index)) return false;

    this.tweens.killTweensOf(burrow.friend);
    burrow.friend.setVisible(false).setScale(1);
    this.createSparkles(burrow.x, burrow.y - 18);
    this.activeBurrow = -1;
    this.friendsHelped += 1;
    this.events.emit("progress", this.friendsHelped);
    this.callbacks?.onProgress?.(this.friendsHelped);

    if (isMoonlitBurrowComplete(this.friendsHelped)) {
      this.completed = true;
      this.events.emit("complete");
      this.callbacks?.onComplete?.();
    } else {
      this.nextSpawnAt = this.elapsedMs + 220;
    }
    return true;
  }

  resetMission() {
    if (this.mallet) this.tweens.killTweensOf(this.mallet);
    for (const burrow of this.burrows) {
      this.tweens.killTweensOf(burrow.friend);
      burrow.friend.setVisible(false).setScale(1);
    }
    this.activeBurrow = -1;
    this.previousBurrow = -1;
    this.friendsHelped = 0;
    this.completed = false;
    this.elapsedMs = 0;
    this.nextSpawnAt = 0;
    this.activeUntil = 0;
    this.events.emit("progress", this.friendsHelped);
    this.callbacks?.onProgress?.(this.friendsHelped);
    this.spawnFriend();
  }

  private createFriends() {
    this.burrows = Array.from({ length: MOONLIT_BURROW_COUNT }, (_, index) => {
      const friend = this.createFriend(index).setVisible(false).setScale(1);
      return { x: 0, y: 0, radiusX: 0, radiusY: 0, friend };
    });
  }

  private createFriend(index: number): Phaser.GameObjects.Container {
    const friend = this.add.container(0, 0).setDepth(3 + Math.floor(index / 3));
    const art = this.add.graphics();
    const palettes = [0x9b7052, 0xc89a65, 0x9a8563];
    const fur = palettes[index % palettes.length];
    art.fillStyle(0x061321, 0.22);
    art.fillEllipse(0, 20, 52, 14);
    art.fillStyle(fur, 1);
    art.fillCircle(0, -7, 25);
    art.fillCircle(-17, -24, 11);
    art.fillCircle(17, -24, 11);
    art.fillStyle(0xf1c8a0, 1);
    art.fillCircle(-17, -24, 5.5);
    art.fillCircle(17, -24, 5.5);
    art.fillEllipse(0, 2, 29, 22);
    art.fillStyle(0xffe8cb, 1);
    art.fillEllipse(0, 4, 16, 10);
    art.fillStyle(0x10233a, 1);
    art.fillCircle(-8, -9, 3.2);
    art.fillCircle(8, -9, 3.2);
    art.fillStyle(0xffd9a5, 1);
    art.fillCircle(0, 1, 2.8);
    art.lineStyle(2, 0x3a2830, 0.85);
    art.beginPath();
    art.arc(0, 5, 6, 0.22, Math.PI - 0.22, false);
    art.strokePath();
    friend.add(art);
    return friend;
  }

  private createHand(): Phaser.GameObjects.Container {
    const hand = this.add.container(0, 0);
    const art = this.add.graphics();

    art.fillStyle(0x061321, 0.22);
    art.fillEllipse(0, 3, 40, 8);

    art.fillStyle(0xd6a078, 1);
    art.lineStyle(2.5, 0x956147, 0.96);
    art.fillRoundedRect(-12, -21, 24, 24, 10);
    art.strokeRoundedRect(-12, -21, 24, 24, 10);

    art.fillStyle(0xe5b58e, 1);
    art.fillEllipse(-1, -35, 43, 41);
    art.lineStyle(2.5, 0x956147, 0.96);
    art.strokeEllipse(-1, -35, 43, 41);

    art.fillStyle(0xe7b38b, 1);
    art.fillRoundedRect(-16, -52, 31, 20, 8);
    art.lineStyle(2, 0x956147, 0.9);
    art.strokeRoundedRect(-16, -52, 31, 20, 8);
    art.fillStyle(0xf0c39a, 1);
    art.fillRoundedRect(-11, -55, 23, 11, 5);
    art.lineStyle(1.5, 0xb87c58, 0.8);
    art.strokeRoundedRect(-11, -55, 23, 11, 5);

    hand.add(art);
    return hand;
  }

  private createMallet(): Phaser.GameObjects.Container {
    const mallet = this.add.container(0, 0);
    const art = this.add.graphics();
    art.lineStyle(9, 0xb8874d, 1);
    art.lineBetween(0, 0, 30, -34);
    art.lineStyle(3, 0xffe2a1, 0.92);
    art.lineBetween(1, -1, 30, -34);
    art.fillStyle(0xe7b85f, 1);
    art.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = -Math.PI / 2 + point * Math.PI / 5;
      const radius = point % 2 === 0 ? 20 : 9;
      const x = 36 + Math.cos(angle) * radius;
      const y = -41 + Math.sin(angle) * radius;
      if (point === 0) art.moveTo(x, y); else art.lineTo(x, y);
    }
    art.closePath();
    art.fillPath();
    art.lineStyle(2, 0xfff0c8, 0.96);
    art.strokePath();
    art.fillStyle(0xfff1c4, 0.9);
    art.fillCircle(36, -41, 4);
    mallet.add(art);
    return mallet;
  }

  private drawWorld(width: number, height: number) {
    this.lastWidth = width;
    this.lastHeight = height;
    const portrait = height >= width;
    const g = this.background;
    g.clear();
    g.fillGradientStyle(0x173b64, 0x173b64, 0x071326, 0x071326, 1);
    g.fillRect(0, 0, width, height);

    const moonRadius = Math.max(18, Math.min(width, height) * 0.055);
    const moonX = width * (portrait ? 0.78 : 0.68);
    const moonY = height * 0.13;
    g.fillStyle(0xf4c96b, 0.12);
    g.fillCircle(moonX, moonY, moonRadius * 1.8);
    g.fillStyle(0xf4d98e, 0.96);
    g.fillCircle(moonX, moonY, moonRadius);
    g.fillStyle(0x173b64, 0.98);
    g.fillCircle(moonX - moonRadius * 0.42, moonY - moonRadius * 0.28, moonRadius * 0.86);

    for (let index = 0; index < 28; index++) {
      const x = ((index * 73 + 29) % 997) / 997 * width;
      const y = ((index * 41 + 17) % 523) / 523 * height * 0.56;
      const radius = index % 7 === 0 ? 2.2 : 1.2;
      g.fillStyle(index % 6 === 0 ? 0xf4c96b : 0xb0f9ff, index % 3 === 0 ? 0.78 : 0.45);
      g.fillCircle(x, y, radius);
    }

    const grassTop = height * 0.64;
    g.fillStyle(0x102e3a, 0.96);
    g.fillEllipse(width * 0.22, grassTop + height * 0.08, width * 1.12, height * 0.34);
    g.fillStyle(0x173d43, 1);
    g.fillGradientStyle(0x22564f, 0x22564f, 0x0c2b36, 0x0c2b36, 1);
    g.fillRect(0, grassTop + height * 0.1, width, height * 0.9);
    g.fillEllipse(width * 0.55, grassTop, width * 1.38, height * 0.34);
    g.lineStyle(2, 0x61dff5, 0.18);
    g.strokeEllipse(width * 0.53, grassTop + height * 0.02, width * 1.38, height * 0.34);

    for (let index = 0; index < 20; index++) {
      const x = ((index * 83 + 7) % 991) / 991 * width;
      const y = grassTop + height * (0.19 + ((index * 29) % 91) / 180);
      const color = index % 4 === 0 ? 0xf4c96b : 0x61dff5;
      g.lineStyle(1.5, color, 0.25);
      g.lineBetween(x, y + 8, x - 4, y - 2);
      g.lineBetween(x, y + 8, x + 4, y - 1);
    }

    const columns = portrait ? [0.18, 0.5, 0.82] : [0.1, 0.3, 0.5];
    const rows = portrait ? [0.21, 0.39, 0.57] : [0.22, 0.5, 0.78];
    const radiusX = Math.max(35, Math.min(width * (portrait ? 0.105 : 0.075), 64));
    const radiusY = Math.max(22, Math.min(height * 0.055, 38));
    this.burrowBase.clear();
    this.burrowFront.clear();
    this.burrows.forEach((burrow, index) => {
      const column = index % 3;
      const row = Math.floor(index / 3);
      burrow.x = width * columns[column];
      burrow.y = height * rows[row];
      burrow.radiusX = radiusX;
      burrow.radiusY = radiusY;
      const base = this.burrowBase;
      base.fillStyle(0x0a222d, 0.62);
      base.fillEllipse(burrow.x, burrow.y + radiusY * 0.65, radiusX * 2.7, radiusY * 1.6);
      base.fillStyle(0x31544e, 0.96);
      base.fillEllipse(burrow.x, burrow.y + radiusY * 0.2, radiusX * 2.3, radiusY * 1.35);
      base.lineStyle(2, 0x61dff5, 0.28);
      base.strokeEllipse(burrow.x, burrow.y + radiusY * 0.15, radiusX * 2.3, radiusY * 1.35);
      base.fillStyle(0x071522, 1);
      base.fillEllipse(burrow.x, burrow.y, radiusX * 1.72, radiusY * 0.9);
      base.fillStyle(0x102936, 1);
      base.fillEllipse(burrow.x, burrow.y - radiusY * 0.08, radiusX * 1.43, radiusY * 0.56);

      burrow.friend.setPosition(burrow.x, burrow.y - radiusY * 0.06);
      burrow.friend.setDepth(3 + row);
      if (this.activeBurrow === index && !this.completed) burrow.friend.setVisible(true).setScale(1);
      else burrow.friend.setVisible(false).setScale(1);

      const front = this.burrowFront;
      front.fillStyle(0x274740, 0.96);
      front.fillEllipse(burrow.x, burrow.y + radiusY * 0.44, radiusX * 1.92, radiusY * 0.58);
      front.lineStyle(2.5, 0x8db894, 0.78);
      front.strokeEllipse(burrow.x, burrow.y + radiusY * 0.34, radiusX * 1.94, radiusY * 0.68);
      front.lineStyle(2, 0xf4c96b, 0.42);
      front.beginPath();
      front.arc(burrow.x, burrow.y + radiusY * 0.2, radiusX * 0.86, 0, Math.PI, false);
      front.strokePath();
    });

    if (this.hand) {
      const handScale = Math.max(0.82, Math.min(width / 390, height / 780, 1.05));
      this.hand.setPosition(portrait ? width * 0.5 : width * 0.84, portrait ? height * 0.985 : height * 0.96);
      this.hand.setScale(handScale);
      this.mallet?.setPosition(HAND_MALLET_GRIP.x, HAND_MALLET_GRIP.y).setScale(1).setRotation(0);
    }
  }

  private createSparkles(x: number, y: number) {
    const colors = [0xf4c96b, 0xb0f9ff, 0xffffff, 0x61dff5];
    for (let index = 0; index < colors.length; index++) {
      const angle = index * (Math.PI / 2) + Math.PI / 4;
      const dot = this.add.circle(x, y, index % 2 === 0 ? 3 : 2, colors[index], 0.95).setDepth(12);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * 28,
        y: y + Math.sin(angle) * 25,
        alpha: 0,
        scale: 0.15,
        duration: this.reduceMotion ? 120 : 330,
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFriend() {
    if (this.completed || this.burrows.length !== MOONLIT_BURROW_COUNT) return;
    const next = chooseNextBurrow(this.previousBurrow, Phaser.Math.FloatBetween(0, 1));
    this.previousBurrow = next;
    this.activeBurrow = next;
    const burrow = this.burrows[next];
    this.tweens.killTweensOf(burrow.friend);
    burrow.friend.setPosition(burrow.x, burrow.y - burrow.radiusY * 0.06).setVisible(true);
    burrow.friend.setScale(this.reduceMotion ? 1 : 0.4);
    if (!this.reduceMotion) {
      this.tweens.add({ targets: burrow.friend, scale: 1, duration: 180, ease: "Back.Out" });
    }
    this.activeUntil = this.elapsedMs + (this.reduceMotion ? 2200 : 1700);
  }

  private hideActiveFriend() {
    if (this.activeBurrow < 0) return;
    const burrow = this.burrows[this.activeBurrow];
    this.tweens.killTweensOf(burrow.friend);
    burrow.friend.setVisible(false).setScale(1);
    this.activeBurrow = -1;
  }

  private animateMallet(x: number, y: number) {
    if (!this.mallet) return;
    this.tweens.killTweensOf(this.mallet);
    this.mallet.setPosition(HAND_MALLET_GRIP.x, HAND_MALLET_GRIP.y).setVisible(true).setRotation(0);
    if (this.reduceMotion) return;
    const handScale = this.hand?.scaleX ?? 1;
    const targetX = (x - (this.hand?.x ?? 0)) / handScale - 36;
    const targetY = (y - (this.hand?.y ?? 0)) / handScale + 41;
    this.tweens.add({
      targets: this.mallet,
      x: targetX,
      y: targetY,
      rotation: -0.34,
      duration: 130,
      yoyo: true,
      ease: "Sine.Out",
      onComplete: () => this.mallet?.setPosition(HAND_MALLET_GRIP.x, HAND_MALLET_GRIP.y).setRotation(0),
    });
  }

  private handlePointer(pointer: Phaser.Input.Pointer) {
    const index = this.burrows.findIndex((burrow) => {
      const dx = (pointer.x - burrow.x) / (burrow.radiusX * 1.35);
      const dy = (pointer.y - burrow.y) / (burrow.radiusY * 1.8);
      return dx * dx + dy * dy <= 1;
    });
    if (index >= 0) this.tapBurrow(index);
  }

  private handleKeyboard(event: KeyboardEvent) {
    if (!/^[1-9]$/.test(event.key)) return;
    event.preventDefault();
    this.tapBurrow(Number(event.key) - 1);
  }

  private handleResize(width: number, height: number) {
    if (!width || !height) return;
    if (this.mallet) this.tweens.killTweensOf(this.mallet);
    for (const burrow of this.burrows) this.tweens.killTweensOf(burrow.friend);
    this.drawWorld(width, height);
    if (this.activeBurrow >= 0) {
      const active = this.burrows[this.activeBurrow];
      active.friend.setVisible(true).setScale(1);
    }
  }
}
