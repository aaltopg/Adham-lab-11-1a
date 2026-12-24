import Phaser from "phaser";
import {
  createMoonlitMaze,
  getMazeNextPosition,
  isMoonlitMazeExitReached,
  type MazeDirection,
  type MazePoint,
} from "../moonlitMazeRules";

const DODO_TEXTURE = "moonlit-hedge-maze-dodo";
export type MoonlitHedgeMazeCallbacks = {
  onReady?: () => void;
  onComplete?: () => void;
  onAssetError?: (key: string) => void;
};

export class MoonlitHedgeMazeScene extends Phaser.Scene {
  private readonly maze = createMoonlitMaze();
  private background!: Phaser.GameObjects.Graphics;
  private mazeArt!: Phaser.GameObjects.Graphics;
  private markers!: Phaser.GameObjects.Graphics;
  private lantern!: Phaser.GameObjects.Graphics;
  private dodo?: Phaser.GameObjects.Image;
  private playerPosition!: MazePoint;
  private trail: MazePoint[] = [];
  private cellSize = 0;
  private originX = 0;
  private originY = 0;
  private completed = false;
  private resizeHandler?: (size: Phaser.Structs.Size) => void;
  private loadErrorHandler?: (file: Phaser.Loader.File) => void;
  private readonly keyboardHandler = (event: KeyboardEvent) => this.handleKeyboard(event);

  constructor(private readonly callbacks?: MoonlitHedgeMazeCallbacks) {
    super("MoonlitHedgeMazeScene");
  }

  preload() {
    this.loadErrorHandler = (file: Phaser.Loader.File) => {
      if (file.key === DODO_TEXTURE) {
        this.events.emit("asset-error", file.key);
        this.callbacks?.onAssetError?.(file.key);
      }
    };
    this.load.on("loaderror", this.loadErrorHandler);
    this.load.image(DODO_TEXTURE, "/assets/adham-hero-optimized.png");
  }

  create() {
    if (this.loadErrorHandler) this.load.off("loaderror", this.loadErrorHandler);
    this.playerPosition = { ...this.maze.start };
    this.trail = [{ ...this.maze.start }];
    this.background = this.add.graphics().setDepth(-10);
    this.mazeArt = this.add.graphics().setDepth(1);
    this.markers = this.add.graphics().setDepth(5);
    this.lantern = this.add.graphics().setDepth(8);
    this.dodo = this.add.image(0, 0, DODO_TEXTURE).setOrigin(0.5, 0.5).setDepth(10);
    this.drawWorld(this.scale.width, this.scale.height);

    const keyboard = this.input.keyboard;
    keyboard?.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.W,
      Phaser.Input.Keyboard.KeyCodes.A,
      Phaser.Input.Keyboard.KeyCodes.S,
      Phaser.Input.Keyboard.KeyCodes.D,
    ]);
    keyboard?.on("keydown", this.keyboardHandler);

    this.resizeHandler = (size) => this.drawWorld(size.width, size.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.resizeHandler) this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHandler);
      if (this.loadErrorHandler) this.load.off("loaderror", this.loadErrorHandler);
      this.input.keyboard?.off("keydown", this.keyboardHandler);
    });
    this.events.emit("ready");
    this.callbacks?.onReady?.();
  }

  movePlayer(direction: MazeDirection): boolean {
    if (this.completed) return false;
    const mazeDirection = direction === "up" ? "down" : direction === "down" ? "up" : direction;
    const next = getMazeNextPosition(this.maze, this.playerPosition, mazeDirection);
    if (!next) return false;

    this.playerPosition = next;
    this.trail.push({ ...next });
    this.positionPlayer();
    if (isMoonlitMazeExitReached(this.playerPosition, this.maze.exit)) {
      this.completed = true;
      this.events.emit("complete");
      this.callbacks?.onComplete?.();
    }
    return true;
  }

  resetMaze() {
    this.completed = false;
    this.playerPosition = { ...this.maze.start };
    this.trail = [{ ...this.maze.start }];
    this.positionPlayer();
  }

  private handleKeyboard(event: KeyboardEvent) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const direction: MazeDirection | undefined = key === "arrowup" || key === "w" ? "up"
      : key === "arrowdown" || key === "s" ? "down"
        : key === "arrowleft" || key === "a" ? "left"
          : key === "arrowright" || key === "d" ? "right" : undefined;
    if (!direction) return;
    event.preventDefault();
    this.movePlayer(direction);
  }

  private screenRow(row: number) {
    return this.maze.rows - 1 - row;
  }

  private drawWorld(width: number, height: number) {
    if (!width || !height || !this.background || !this.mazeArt || !this.markers) return;
    this.drawBackground(width, height);

    const horizontalPadding = Math.max(14, width * 0.055);
    const verticalPadding = Math.max(12, height * 0.045);
    this.cellSize = Math.max(8, Math.min(
      (width - horizontalPadding * 2) / this.maze.columns,
      (height - verticalPadding * 2) / this.maze.rows,
    ));
    const boardWidth = this.cellSize * this.maze.columns;
    const boardHeight = this.cellSize * this.maze.rows;
    this.originX = (width - boardWidth) / 2;
    this.originY = (height - boardHeight) / 2;

    const g = this.mazeArt;
    g.clear();
    g.fillStyle(0x071923, 0.82);
    g.fillRoundedRect(this.originX - 4, this.originY - 4, boardWidth + 8, boardHeight + 8, this.cellSize * 0.22);

    for (let row = 0; row < this.maze.rows; row += 1) {
      for (let col = 0; col < this.maze.columns; col += 1) {
        const x = this.originX + col * this.cellSize;
        const y = this.originY + this.screenRow(row) * this.cellSize;
        const open = this.maze.cells[row][col] === 0;
        if (open) {
          g.fillStyle(0x10243a, 1);
          g.fillRoundedRect(x + 0.5, y + 0.5, this.cellSize - 1, this.cellSize - 1, this.cellSize * 0.1);
          g.lineStyle(1, 0x8db5c5, 0.2);
          g.strokeRoundedRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2, this.cellSize * 0.1);
          if ((row * 7 + col * 11) % 17 === 0) {
            g.lineStyle(1, 0x61dff5, 0.28);
            g.lineBetween(x + this.cellSize * 0.27, y + this.cellSize * 0.52, x + this.cellSize * 0.73, y + this.cellSize * 0.52);
          }
          continue;
        }

        const inset = this.cellSize * 0.055;
        g.fillStyle(0x06121a, 0.84);
        g.fillRoundedRect(x + inset, y + this.cellSize * 0.15, this.cellSize - inset * 2, this.cellSize * 0.82, this.cellSize * 0.16);
        g.fillStyle(0x17606b, 0.98);
        g.fillRoundedRect(x + inset, y + inset, this.cellSize - inset * 2, this.cellSize * 0.82, this.cellSize * 0.16);
        g.lineStyle(1.2, 0x78ded7, 0.76);
        g.strokeRoundedRect(x + inset, y + inset, this.cellSize - inset * 2, this.cellSize * 0.82, this.cellSize * 0.16);
        g.lineStyle(1, 0xb0f9ff, 0.4);
        g.lineBetween(x + this.cellSize * 0.25, y + this.cellSize * 0.2, x + this.cellSize * 0.69, y + this.cellSize * 0.2);
        if ((row * 5 + col * 3) % 9 === 0) {
          g.fillStyle(0xa4e9d8, 0.52);
          g.fillCircle(x + this.cellSize * 0.34, y + this.cellSize * 0.62, this.cellSize * 0.075);
          g.fillCircle(x + this.cellSize * 0.62, y + this.cellSize * 0.46, this.cellSize * 0.06);
        }
      }
    }

    this.drawGateMarkers();
    this.positionPlayer();
  }

  private drawBackground(width: number, height: number) {
    const g = this.background;
    g.clear();
    g.fillGradientStyle(0x193e67, 0x193e67, 0x071326, 0x071326, 1);
    g.fillRect(0, 0, width, height);

    const moonX = width * 0.8;
    const moonY = height * 0.12;
    const moonRadius = Math.max(14, Math.min(width, height) * 0.045);
    g.fillStyle(0xf4c96b, 0.08);
    g.fillCircle(moonX, moonY, moonRadius * 2.1);
    g.fillStyle(0xf5e6bb, 0.85);
    g.fillCircle(moonX, moonY, moonRadius);
    g.fillStyle(0x15385e, 0.94);
    g.fillCircle(moonX - moonRadius * 0.38, moonY - moonRadius * 0.24, moonRadius * 0.84);

    for (let index = 0; index < 26; index += 1) {
      const x = ((index * 71 + 19) % 997) / 997 * width;
      const y = ((index * 43 + 11) % 313) / 313 * Math.min(height * 0.52, 380);
      g.fillStyle(index % 6 === 0 ? 0xf4c96b : 0xb0f9ff, index % 3 === 0 ? 0.72 : 0.42);
      g.fillCircle(x, y, index % 7 === 0 ? 1.8 : 1.1);
    }

    g.fillStyle(0x0a2439, 0.42);
    g.fillEllipse(width * 0.12, height * 0.92, width * 0.45, height * 0.32);
    g.fillEllipse(width * 0.9, height * 0.95, width * 0.4, height * 0.3);
    this.drawGardenLantern(width * 0.075, height * 0.48);
    this.drawGardenLantern(width * 0.925, height * 0.48);
  }

  private drawGardenLantern(x: number, y: number) {
    const g = this.background;
    g.fillStyle(0xf4c96b, 0.12);
    g.fillCircle(x, y, 24);
    g.fillStyle(0x162943, 0.98);
    g.fillRoundedRect(x - 5, y - 10, 10, 16, 2);
    g.lineStyle(1.5, 0xf4c96b, 0.92);
    g.strokeRoundedRect(x - 5, y - 10, 10, 16, 2);
    g.lineStyle(1.2, 0xf4c96b, 0.84);
    g.lineBetween(x, y - 14, x, y - 10);
    g.fillStyle(0xffdc83, 0.96);
    g.fillCircle(x, y - 2, 2.6);
  }

  private drawGateMarkers() {
    const g = this.markers;
    g.clear();
    if (this.trail.length > 1) {
      const trailPoints = this.trail.map((point) => ({
        x: this.originX + (point.col + 0.5) * this.cellSize,
        y: this.originY + (this.screenRow(point.row) + 0.5) * this.cellSize,
      }));
      g.lineStyle(Math.max(5, this.cellSize * 0.24), 0x28c8e5, 0.18);
      for (let index = 1; index < trailPoints.length; index += 1) {
        g.lineBetween(trailPoints[index - 1].x, trailPoints[index - 1].y, trailPoints[index].x, trailPoints[index].y);
      }
      g.lineStyle(Math.max(2, this.cellSize * 0.09), 0x61eaff, 0.98);
      for (let index = 1; index < trailPoints.length; index += 1) {
        g.lineBetween(trailPoints[index - 1].x, trailPoints[index - 1].y, trailPoints[index].x, trailPoints[index].y);
      }
    }
    const exitX = this.originX + (this.maze.exit.col + 0.5) * this.cellSize;
    const exitY = this.originY + (this.screenRow(this.maze.exit.row) + 0.5) * this.cellSize;
    g.fillStyle(0xf4c96b, 0.16);
    g.fillCircle(exitX, exitY, this.cellSize * 0.72);
    g.fillStyle(0xf4c96b, 0.26);
    g.fillCircle(exitX, exitY, this.cellSize * 0.48);
    g.lineStyle(Math.max(2, this.cellSize * 0.085), 0xf4c96b, 0.98);
    g.strokeRoundedRect(exitX - this.cellSize * 0.31, exitY - this.cellSize * 0.45, this.cellSize * 0.62, this.cellSize * 0.88, this.cellSize * 0.23);
    g.lineStyle(Math.max(1.2, this.cellSize * 0.04), 0xb0f9ff, 0.82);
    g.lineBetween(exitX - this.cellSize * 0.16, exitY + this.cellSize * 0.12, exitX + this.cellSize * 0.16, exitY + this.cellSize * 0.12);

    const startX = this.originX + (this.maze.entrance.col + 0.5) * this.cellSize;
    const startY = this.originY + (this.screenRow(this.maze.entrance.row) + 0.5) * this.cellSize;
    g.fillStyle(0x61dff5, 0.24);
    g.fillCircle(startX, startY, this.cellSize * 0.32);
    g.lineStyle(Math.max(1.5, this.cellSize * 0.055), 0x61dff5, 0.72);
    g.strokeCircle(startX, startY, this.cellSize * 0.2);
  }

  private positionPlayer() {
    if (!this.dodo || !this.cellSize || !this.lantern) return;
    const x = this.originX + (this.playerPosition.col + 0.5) * this.cellSize;
    const y = this.originY + (this.screenRow(this.playerPosition.row) + 0.5) * this.cellSize;
    this.dodo.setCrop(0, 0, 366, 455);
    this.dodo.setDisplaySize(this.cellSize * 0.76, this.cellSize * 0.94).setPosition(x, y);

    this.lantern.clear();
    const lightX = x + this.cellSize * 0.28;
    const lightY = y - this.cellSize * 0.04;
    this.lantern.fillStyle(0x61dff5, 0.22);
    this.lantern.fillCircle(lightX, lightY, this.cellSize * 0.25);
    this.lantern.fillStyle(0xf4c96b, 0.98);
    this.lantern.fillCircle(lightX, lightY, this.cellSize * 0.075);
    this.lantern.lineStyle(1.4, 0xb0f9ff, 0.96);
    this.lantern.lineBetween(lightX, lightY - this.cellSize * 0.16, lightX, lightY + this.cellSize * 0.16);
    this.lantern.lineBetween(lightX - this.cellSize * 0.15, lightY, lightX + this.cellSize * 0.15, lightY);
  }
}
