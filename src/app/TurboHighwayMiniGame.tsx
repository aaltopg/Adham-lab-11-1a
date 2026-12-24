import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import FirstTimeGameTutorial from "./FirstTimeGameTutorial";
import "./turbo-highway.css";

export type HighwayTheme = "highway" | "canyon" | "city";

type PowerUpKind = "turbo" | "magnet" | "shield";

type Props = {
  initialTheme?: HighwayTheme;
  playerColor?: string;
  carLabel?: string;
  roundSeconds?: number;
  previewOnly?: boolean;
  onBack: () => void;
  onComplete?: (score: number, coins: number) => void;
};

type Entity = {
  id: number;
  kind: "truck" | "car" | "coin" | "chest" | "rocket";
  lane: number;
  y: number;
  speedMul: number;
  color: string;
  collected?: boolean;
};

type SideProp = {
  side: "left" | "right";
  kind: "tree" | "house" | "cactus" | "rock" | "tower" | "helipad";
  y: number;
  size: number;
  color: string;
  offset: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
};

type Popup = {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
};

type SimState = {
  phase: "ready" | "playing" | "done";
  timeLeft: number;
  elapsed: number;
  score: number;
  coins: number;
  chests: number;
  laneCount: number;       // 2 -> 3 -> 4 expanding lanes!
  laneCountDisplay: number;// smoothed visual width
  playerLane: number;      // discrete target lane index
  playerXNorm: number;     // smoothed horizontal offset (-1..1 across road)
  prevXNorm: number;
  roadOffset: number;
  spawnTimer: number;
  coinTimer: number;
  chestTimer: number;
  powerUp: PowerUpKind | null;
  powerTimer: number;
  shakeTimer: number;
  invulnTimer: number;
  entities: Entity[];
  props: SideProp[];
  particles: Particle[];
  popups: Popup[];
  nextId: number;
};

const ROUND_SECONDS = 45;
const THEME_META: Record<
  HighwayTheme,
  {
    label: string;
    english: string;
    bg: string;
    shoulder: string;
    asphalt: string;
    stripe: string;
    centerLine: string;
  }
> = {
  highway: {
    label: "الطريق السريع",
    english: "HIGHWAY",
    bg: "#07101f",
    shoulder: "#123346",
    asphalt: "#354154",
    stripe: "#61dff5",
    centerLine: "#f4c96b",
  },
  canyon: {
    label: "الوادي الصخري",
    english: "CANYON",
    bg: "#0b1223",
    shoulder: "#20394a",
    asphalt: "#3a4354",
    stripe: "#61dff5",
    centerLine: "#f4c96b",
  },
  city: {
    label: "المدينة",
    english: "CITY",
    bg: "#070e20",
    shoulder: "#16384b",
    asphalt: "#303e52",
    stripe: "#8aeafa",
    centerLine: "#f4c96b",
  },
};

function readBestScore(): number {
  try {
    const n = Number(localStorage.getItem("adham-highway-best-score") ?? 0);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function makeSideProps(theme: HighwayTheme): SideProp[] {
  const props: SideProp[] = [];
  for (let i = 0; i < 14; i += 1) {
    const side = i % 2 === 0 ? "left" : "right";
    const y = (i * 88) % 900 - 120;
    if (theme === "highway") {
      const isHouse = i % 5 === 1;
      const treeColors = ["#16434c", "#1b5960", "#22535a", "#163e51", "#334f57"];
      props.push({
        side,
        kind: isHouse ? "house" : "tree",
        y,
        size: isHouse ? 46 : 24 + (i % 3) * 7,
        color: isHouse ? "#174356" : treeColors[i % treeColors.length],
        offset: 14 + (i % 3) * 14,
      });
    } else if (theme === "canyon") {
      const isCactus = i % 3 !== 0;
      props.push({
        side,
        kind: isCactus ? "cactus" : "rock",
        y,
        size: isCactus ? 22 + (i % 2) * 8 : 30 + (i % 3) * 10,
        color: isCactus ? "#2e6f67" : "#394a5c",
        offset: 16 + (i % 3) * 16,
      });
    } else {
      const isHeli = i % 5 === 2;
      const towerColors = ["#17283e", "#1b334b", "#174458", "#26384c"];
      props.push({
        side,
        kind: isHeli ? "helipad" : "tower",
        y,
        size: isHeli ? 48 : 42 + (i % 2) * 14,
        color: towerColors[i % towerColors.length],
        offset: 12 + (i % 2) * 16,
      });
    }
  }
  return props;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function createInitialSim(theme: HighwayTheme, duration = ROUND_SECONDS): SimState {
  return {
    phase: "ready",
    timeLeft: duration,
    elapsed: 0,
    score: 0,
    coins: 0,
    chests: 0,
    laneCount: 2,
    laneCountDisplay: 2,
    playerLane: 0,
    playerXNorm: -0.5,
    prevXNorm: -0.5,
    roadOffset: 0,
    spawnTimer: 0.7,
    coinTimer: 0.5,
    chestTimer: 5.5,
    powerUp: null,
    powerTimer: 0,
    shakeTimer: 0,
    invulnTimer: 0,
    entities: [],
    props: makeSideProps(theme),
    particles: [],
    popups: [],
    nextId: 1,
  };
}

function laneToNorm(lane: number, count: number): number {
  if (count <= 1) return 0;
  return -1 + ((lane + 0.5) / count) * 2;
}

function playBeep(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  freqs: number[],
  dur = 0.12,
  type: OscillatorType = "triangle",
  gainPeak = 0.075,
) {
  if (!enabled || typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      gain.gain.setValueAtTime(0.0001, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + i * 0.065 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + dur + 0.02);
    });
  } catch {
    // Ignore restricted audio environments.
  }
}

function spawnSparkles(sim: SimState, x: number, y: number, colors: readonly string[], count = 12) {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 50 + Math.random() * 110;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0,
      maxLife: 0.38 + Math.random() * 0.32,
      size: 2.5 + Math.random() * 3.5,
      color: colors[i % colors.length] ?? "#fde047",
    });
  }
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function TurboHighwayMiniGame({
  initialTheme = "highway",
  playerColor = "#0b2140",
  carLabel,
  roundSeconds = ROUND_SECONDS,
  previewOnly = false,
  onBack,
  onComplete,
}: Props) {
  const [theme, setTheme] = useState<HighwayTheme>(initialTheme);
  const [phase, setPhase] = useState<"ready" | "playing" | "done">("ready");
  const [timeLeft, setTimeLeft] = useState(roundSeconds);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [chests, setChests] = useState(0);
  const [laneCount, setLaneCount] = useState(2);
  const [powerUp, setPowerUp] = useState<PowerUpKind | null>(null);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<SimState>(createInitialSim(initialTheme, roundSeconds));
  const themeRef = useRef<HighwayTheme>(theme);
  const playerColorRef = useRef(playerColor);
  const soundRef = useRef(soundEnabled);
  const onCompleteRef = useRef(onComplete);
  const roundSecondsRef = useRef(roundSeconds);
  const audioRef = useRef<AudioContext | null>(null);
  const pointerStartXRef = useRef<number | null>(null);
  const lastUiSyncRef = useRef(0);

  themeRef.current = theme;
  playerColorRef.current = playerColor;
  soundRef.current = soundEnabled;
  onCompleteRef.current = onComplete;
  roundSecondsRef.current = roundSeconds;

  const syncHud = useCallback((sim: SimState, force = false) => {
    const now = performance.now();
    if (!force && now - lastUiSyncRef.current < 100) return;
    lastUiSyncRef.current = now;
    setPhase(sim.phase);
    setTimeLeft(sim.timeLeft);
    setScore(Math.floor(sim.score));
    setCoins(sim.coins);
    setChests(sim.chests);
    setLaneCount(sim.laneCount);
    setPowerUp(sim.powerUp);
  }, []);

  const changeTheme = (nextTheme: HighwayTheme) => {
    setTheme(nextTheme);
    simRef.current.props = makeSideProps(nextTheme);
  };

  const startRace = useCallback(() => {
    const fresh = createInitialSim(themeRef.current, roundSecondsRef.current);
    fresh.phase = "playing";
    simRef.current = fresh;
    syncHud(fresh, true);
    stageRef.current?.focus();
    playBeep(audioRef, soundRef.current, [392, 523, 659], 0.14, "triangle", 0.08);
  }, [syncHud]);

  const steer = useCallback((dir: -1 | 1) => {
    const sim = simRef.current;
    if (sim.phase !== "playing") return;
    sim.playerLane = Math.max(0, Math.min(sim.laneCount - 1, sim.playerLane + dir));
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      steer(-1);
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      steer(1);
    } else if ((event.key === " " || event.key === "Enter") && phase !== "playing") {
      event.preventDefault();
      startRace();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (simRef.current.phase !== "playing") return;
    pointerStartXRef.current = event.clientX;
  };

  const handlePointerCancel = () => {
    pointerStartXRef.current = null;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (simRef.current.phase !== "playing") return;
    const startX = pointerStartXRef.current;
    pointerStartXRef.current = null;
    if (startX !== null && Math.abs(event.clientX - startX) >= 24) {
      steer(event.clientX > startX ? 1 : -1);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const clickRatio = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0.5;
    steer(clickRatio < 0.5 ? -1 : 1);
  };

  // Main 60fps flat-vector highway engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const driverImage = new Image();
    driverImage.decoding = "async";
    driverImage.src = "/assets/adham-hero-optimized.png";

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 380;
      const h = canvas.clientHeight || 520;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sim = simRef.current;
      const palette = THEME_META[themeRef.current];

      // Determine road geometry (expands 2 -> 3 -> 4 lanes as the race heats up!)
      if (sim.phase === "playing") {
        sim.elapsed += dt;
        sim.timeLeft = Math.max(0, sim.timeLeft - dt);
        const targetLanes = sim.elapsed >= 22 ? 4 : sim.elapsed >= 10 ? 3 : 2;
        if (targetLanes !== sim.laneCount) {
          sim.laneCount = targetLanes;
          sim.playerLane = Math.min(sim.playerLane, sim.laneCount - 1);
          sim.popups.push({
            x: w / 2,
            y: h * 0.34,
            vy: -32,
            life: 0,
            maxLife: 1.1,
            text: `${targetLanes} حارات!`,
            color: "#67e8f9",
          });
        }

        if (sim.timeLeft <= 0) {
          sim.phase = "done";
          const finalScore = Math.floor(sim.score);
          if (!previewOnly && finalScore > 0) {
            try {
              const prevBest = readBestScore();
              const nextBest = Math.max(prevBest, finalScore);
              localStorage.setItem("adham-highway-best-score", String(nextBest));
              setBestScore(nextBest);
            } catch {
              // Optional local save.
            }
          }
          playBeep(audioRef, soundRef.current, [523, 659, 784, 1046], 0.22, "triangle", 0.09);
          syncHud(sim, true);
          onCompleteRef.current?.(finalScore, sim.coins);
        }
      }

      sim.laneCountDisplay += (sim.laneCount - sim.laneCountDisplay) * Math.min(1, dt * 4);
      const laneW = Math.min(112, (w * 0.84) / sim.laneCountDisplay);
      const roadW = laneW * sim.laneCountDisplay;
      const roadWidthAt = (y: number) => roadW * (0.74 + 0.26 * Math.max(0, Math.min(1, y / h)));
      const roadLeftAt = (y: number) => (w - roadWidthAt(y)) / 2;
      const shoulderW = Math.max(18, Math.min(32, w * 0.07));

      const baseSpeed = sim.phase === "playing" ? 265 + Math.min(140, sim.elapsed * 4) : 130;
      const speed = (reducedMotion ? baseSpeed * 0.5 : baseSpeed) * (sim.powerUp === "turbo" ? 1.65 : 1);
      sim.roadOffset = (sim.roadOffset + speed * dt) % 64;

      if (sim.powerTimer > 0) {
        sim.powerTimer = Math.max(0, sim.powerTimer - dt);
        if (sim.powerTimer === 0) sim.powerUp = null;
      }
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);

      // Update player smooth horizontal position
      const targetNorm = laneToNorm(sim.playerLane, sim.laneCount);
      sim.prevXNorm = sim.playerXNorm;
      sim.playerXNorm += (targetNorm - sim.playerXNorm) * Math.min(1, dt * 13);
      const playerY = h * 0.74;
      const playerX = w / 2 + sim.playerXNorm * (roadWidthAt(playerY) / 2);

      // Scroll roadside props
      for (const prop of sim.props) {
        prop.y += speed * dt;
        if (prop.y > h + 90) {
          prop.y = -90 - Math.random() * 80;
          prop.offset = 12 + Math.random() * 20;
        }
      }

      if (sim.phase === "playing") {
        sim.score += dt * (sim.powerUp === "turbo" ? 65 : 32);

        // Spawn traffic vehicles (always keep at least 1 lane clear)
        sim.spawnTimer -= dt;
        if (sim.spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * sim.laneCount);
          const isTruck = Math.random() < 0.36;
          sim.entities.push({
            id: sim.nextId++,
            kind: isTruck ? "truck" : "car",
            lane,
            y: -70,
            speedMul: isTruck ? 0.56 : 0.68,
            color: isTruck ? "#687b8d" : Math.random() < 0.5 ? "#36556e" : "#4d6478",
          });
          sim.spawnTimer = Math.max(0.72, 1.35 - sim.elapsed * 0.012);
        }

        // Spawn coin line trails
        sim.coinTimer -= dt;
        if (sim.coinTimer <= 0) {
          const lane = Math.floor(Math.random() * sim.laneCount);
          const count = 3 + Math.floor(Math.random() * 3);
          for (let i = 0; i < count; i += 1) {
            sim.entities.push({
              id: sim.nextId++,
              kind: "coin",
              lane,
              y: -36 - i * 38,
              speedMul: 1,
              color: "#fde047",
            });
          }
          sim.coinTimer = 1.9 + Math.random() * 0.9;
        }

        // Spawn Secret Upgrade Treasure Chest or Rocket Boost!
        sim.chestTimer -= dt;
        if (sim.chestTimer <= 0) {
          const lane = Math.floor(Math.random() * sim.laneCount);
          const isRocket = Math.random() < 0.45;
          sim.entities.push({
            id: sim.nextId++,
            kind: isRocket ? "rocket" : "chest",
            lane,
            y: -48,
            speedMul: 0.95,
            color: isRocket ? "#38bdf8" : "#facc15",
          });
          sim.chestTimer = 6.5 + Math.random() * 3.5;
        }

        // Update entities & check collisions
        for (const ent of sim.entities) {
          if (ent.collected) continue;
          ent.y += speed * ent.speedMul * dt;
          const safeLane = Math.min(ent.lane, sim.laneCount - 1);
          let ex = w / 2 + laneToNorm(safeLane, sim.laneCount) * (roadWidthAt(ent.y) / 2);

          // Magnet attracts nearby coins smoothly!
          if (ent.kind === "coin" && sim.powerUp === "magnet") {
            const dist = Math.hypot(ex - playerX, ent.y - playerY);
            if (dist < 165) {
              ex += (playerX - ex) * Math.min(1, dt * 10);
              ent.y += (playerY - ent.y) * Math.min(1, dt * 10);
            }
          }

          const dx = Math.abs(ex - playerX);
          const dy = Math.abs(ent.y - playerY);

          if (ent.kind === "coin" && dx < 32 && dy < 34) {
            ent.collected = true;
            sim.coins += 1;
            sim.score += 20;
            spawnSparkles(sim, ex, ent.y, ["#fde047", "#fef9c3"], 6);
            playBeep(audioRef, soundRef.current, [880], 0.08, "sine", 0.055);
          } else if (ent.kind === "chest" && dx < 34 && dy < 36) {
            ent.collected = true;
            sim.chests += 1;
            sim.score += 120;
            const upgrades: PowerUpKind[] = ["turbo", "magnet", "shield"];
            const picked = upgrades[sim.chests % upgrades.length];
            sim.powerUp = picked;
            sim.powerTimer = picked === "magnet" ? 6 : 5;
            spawnSparkles(sim, ex, ent.y, ["#fde047", "#67e8f9", "#4ade80"], 18);
            sim.popups.push({
              x: ex,
              y: ent.y - 16,
              vy: -48,
              life: 0,
              maxLife: 1.0,
              text:
                picked === "turbo"
                  ? "🚀 تيربو!"
                  : picked === "magnet"
                    ? "🧲 مغناطيس!"
                    : "🛡️ درع!",
              color: "#fde047",
            });
            playBeep(audioRef, soundRef.current, [523, 659, 784], 0.14, "triangle", 0.085);
          } else if (ent.kind === "rocket" && dx < 34 && dy < 36) {
            ent.collected = true;
            sim.powerUp = "turbo";
            sim.powerTimer = 4.2;
            sim.score += 80;
            spawnSparkles(sim, ex, ent.y, ["#67e8f9", "#fde047", "#fff"], 16);
            sim.popups.push({
              x: ex,
              y: ent.y - 16,
              vy: -52,
              life: 0,
              maxLife: 0.9,
              text: "صاروخ! +80",
              color: "#67e8f9",
            });
            playBeep(audioRef, soundRef.current, [440, 660, 990], 0.12, "sawtooth", 0.05);
          } else if ((ent.kind === "truck" || ent.kind === "car") && dx < 28 && dy < (ent.kind === "truck" ? 48 : 38)) {
            if (sim.powerUp === "turbo") {
              ent.collected = true;
              sim.score += 60;
              spawnSparkles(sim, ex, ent.y, ["#fb923c", "#fde047"], 12);
            } else if (sim.powerUp === "shield") {
              ent.collected = true;
              sim.powerUp = null;
              sim.powerTimer = 0;
              sim.invulnTimer = 1.0;
              spawnSparkles(sim, playerX, playerY, ["#67e8f9", "#fff"], 16);
              sim.popups.push({
                x: playerX,
                y: playerY - 30,
                vy: -40,
                life: 0,
                maxLife: 0.9,
                text: "حماية!",
                color: "#67e8f9",
              });
              playBeep(audioRef, soundRef.current, [330, 520], 0.12, "sine", 0.07);
            } else if (sim.invulnTimer <= 0) {
              // Gentle kid-friendly bump: lose 2s and brief shake, never harsh game-over!
              ent.collected = true;
              sim.invulnTimer = 1.1;
              sim.shakeTimer = 0.25;
              sim.timeLeft = Math.max(0, sim.timeLeft - 2);
              sim.popups.push({
                x: playerX,
                y: playerY - 32,
                vy: -42,
                life: 0,
                maxLife: 0.85,
                text: "خلي بالك!",
                color: "#fb7185",
              });
              playBeep(audioRef, soundRef.current, [180, 140], 0.14, "sine", 0.075);
            }
          }
        }

        sim.entities = sim.entities.filter((e) => !e.collected && e.y < h + 90);
      }

      // Particles & Popups
      sim.particles = sim.particles.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        return p.life < p.maxLife;
      });
      sim.popups = sim.popups.filter((p) => {
        p.life += dt;
        p.y += p.vy * dt;
        return p.life < p.maxLife;
      });

      // Camera micro-shake
      const shakeX = sim.shakeTimer > 0 ? Math.sin(now * 0.09) * 5 : 0;
      ctx.save();
      ctx.translate(shakeX, 0);

      // 1. Deep navy night field
      ctx.fillStyle = palette.bg;
      ctx.fillRect(-10, -10, w + 20, h + 20);

      const topLeft = roadLeftAt(0);
      const topRight = topLeft + roadWidthAt(0);
      const bottomLeft = roadLeftAt(h);
      const bottomRight = bottomLeft + roadWidthAt(h);

      // 2. Perspective shoulders and asphalt, matching the approved portrait preview
      ctx.fillStyle = palette.shoulder;
      ctx.beginPath();
      ctx.moveTo(topLeft - shoulderW, 0);
      ctx.lineTo(topRight + shoulderW, 0);
      ctx.lineTo(bottomRight + shoulderW, h);
      ctx.lineTo(bottomLeft - shoulderW, h);
      ctx.closePath();
      ctx.fill();

      // Asphalt surface
      ctx.fillStyle = palette.asphalt;
      ctx.beginPath();
      ctx.moveTo(topLeft, 0);
      ctx.lineTo(topRight, 0);
      ctx.lineTo(bottomRight, h);
      ctx.lineTo(bottomLeft, h);
      ctx.closePath();
      ctx.fill();

      // Cyan edge rails and warm roadside studs
      ctx.strokeStyle = "rgba(97,223,245,0.88)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(topLeft + 2, 0);
      ctx.lineTo(bottomLeft + 2, h);
      ctx.moveTo(topRight - 2, 0);
      ctx.lineTo(bottomRight - 2, h);
      ctx.stroke();
      for (let y = -76 + sim.roadOffset; y < h + 76; y += 76) {
        const leftEdge = roadLeftAt(y);
        const rightEdge = leftEdge + roadWidthAt(y);
        for (const side of [-1, 1]) {
          const studX = side < 0 ? leftEdge - shoulderW * 0.52 : rightEdge + shoulderW * 0.52;
          ctx.fillStyle = "rgba(244,201,107,0.24)";
          ctx.beginPath();
          ctx.arc(studX, y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f4c96b";
          ctx.beginPath();
          ctx.arc(studX, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Lane markings (double yellow center when even lanes!)
      const lanesInt = Math.max(2, Math.round(sim.laneCountDisplay));
      for (let i = 1; i < lanesInt; i += 1) {
        const laneRatio = i / lanesInt;
        const topX = topLeft + roadWidthAt(0) * laneRatio;
        const bottomX = bottomLeft + roadWidthAt(h) * laneRatio;
        if (lanesInt % 2 === 0 && i === lanesInt / 2) {
          ctx.strokeStyle = palette.centerLine;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(topX, 0);
          ctx.lineTo(bottomX, h);
          ctx.stroke();
        } else {
          ctx.strokeStyle = palette.stripe;
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.78;
          for (let y = -64 + sim.roadOffset; y < h + 64; y += 64) {
            const y2 = Math.min(h, y + 28);
            const x1 = w / 2 + laneToNorm(i - 0.5, lanesInt) * (roadWidthAt(y) / 2);
            const x2 = w / 2 + laneToNorm(i - 0.5, lanesInt) * (roadWidthAt(y2) / 2);
            ctx.beginPath();
            ctx.moveTo(x1 - 1.2, y);
            ctx.lineTo(x1 + 1.2, y);
            ctx.lineTo(x2 + 1.2, y2);
            ctx.lineTo(x2 - 1.2, y2);
            ctx.closePath();
            ctx.fillStyle = palette.stripe;
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // 4. Roadside flat-design scenery matching the attached screenshot
      for (const prop of sim.props) {
        const px =
          prop.side === "left"
            ? roadLeftAt(prop.y) - shoulderW - prop.offset
            : roadLeftAt(prop.y) + roadWidthAt(prop.y) + shoulderW + prop.offset;

        if (prop.kind === "tree") {
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          ctx.beginPath();
          ctx.arc(px + 5, prop.y + 6, prop.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = prop.color;
          ctx.beginPath();
          ctx.arc(px, prop.y, prop.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.16)";
          ctx.beginPath();
          ctx.arc(px - prop.size * 0.25, prop.y - prop.size * 0.25, prop.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.kind === "house") {
          // Quiet roadside house in the same midnight palette.
          ctx.fillStyle = "#10283a";
          ctx.fillRect(px - 22, prop.y - 26, 44, 52);
          ctx.fillStyle = prop.color;
          ctx.beginPath();
          ctx.moveTo(px - 24, prop.y - 26);
          ctx.lineTo(px + 24, prop.y - 26);
          ctx.lineTo(px + 24, prop.y + 8);
          ctx.lineTo(px - 24, prop.y + 8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#f4c96b";
          ctx.fillRect(px - 12, prop.y + 13, 8, 8);
          ctx.fillRect(px + 4, prop.y + 13, 8, 8);
        } else if (prop.kind === "cactus") {
          ctx.fillStyle = prop.color;
          ctx.beginPath();
          drawRoundRect(ctx, px - 6, prop.y - prop.size, 12, prop.size * 1.6, 6);
          drawRoundRect(ctx, px - 16, prop.y - prop.size * 0.4, 14, 7, 4);
          drawRoundRect(ctx, px + 2, prop.y - prop.size * 0.7, 14, 7, 4);
          ctx.fill();
        } else if (prop.kind === "rock") {
          ctx.fillStyle = prop.color;
          ctx.beginPath();
          ctx.ellipse(px, prop.y, prop.size * 0.85, prop.size * 0.6, 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.kind === "helipad") {
          // City rooftop helicopter parking pad (H)!
          ctx.fillStyle = "#334155";
          ctx.fillRect(px - 24, prop.y - 24, 48, 48);
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, prop.y, 17, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#facc15";
          ctx.font = "900 18px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("H", px, prop.y + 1);
        } else {
          // Sleek skyscraper roof
          ctx.fillStyle = prop.color;
          ctx.fillRect(px - 22, prop.y - 26, 44, 52);
          ctx.fillStyle = "rgba(103,232,249,0.28)";
          ctx.fillRect(px - 14, prop.y - 18, 10, 10);
          ctx.fillRect(px + 4, prop.y - 18, 10, 10);
          ctx.fillRect(px - 14, prop.y + 2, 10, 10);
          ctx.fillRect(px + 4, prop.y + 2, 10, 10);
        }
      }

      // 5. Entities (coins, chests, rockets, traffic vehicles)
      for (const ent of sim.entities) {
        if (ent.collected) continue;
        const safeLane = Math.min(ent.lane, sim.laneCount - 1);
        const ex = w / 2 + laneToNorm(safeLane, sim.laneCount) * (roadWidthAt(ent.y) / 2);

        if (ent.kind === "coin") {
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.arc(ex, ent.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(ex, ent.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fffbeb";
          ctx.beginPath();
          ctx.arc(ex - 2, ent.y - 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.kind === "chest") {
          // Glowing Secret Upgrade Treasure Chest!
          ctx.save();
          ctx.fillStyle = "rgba(253,224,71,0.26)";
          ctx.beginPath();
          ctx.arc(ex, ent.y, 24 + Math.sin(now * 0.01) * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#b45309";
          ctx.beginPath();
          drawRoundRect(ctx, ex - 15, ent.y - 12, 30, 24, 5);
          ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.fillRect(ex - 15, ent.y - 2, 30, 5);
          ctx.fillStyle = "#fef9c3";
          ctx.fillRect(ex - 4, ent.y - 4, 8, 9);
          ctx.restore();
        } else if (ent.kind === "rocket") {
          ctx.save();
          ctx.fillStyle = "rgba(103,232,249,0.28)";
          ctx.beginPath();
          ctx.arc(ex, ent.y, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.moveTo(ex, ent.y - 15);
          ctx.lineTo(ex + 9, ent.y + 8);
          ctx.lineTo(ex, ent.y + 3);
          ctx.lineTo(ex - 9, ent.y + 8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(ex, ent.y - 1, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (ent.kind === "truck") {
          ctx.fillStyle = "rgba(0,0,0,0.32)";
          ctx.beginPath();
          drawRoundRect(ctx, ex - 15, ent.y - 31, 36, 70, 7);
          ctx.fill();
          ctx.fillStyle = ent.color;
          ctx.beginPath();
          drawRoundRect(ctx, ex - 17, ent.y - 34, 34, 68, 7);
          ctx.fill();
          ctx.fillStyle = "#fef3c7";
          ctx.fillRect(ex - 13, ent.y - 26, 26, 12);
        } else {
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.beginPath();
          drawRoundRect(ctx, ex - 12, ent.y - 22, 29, 48, 8);
          ctx.fill();
          ctx.fillStyle = ent.color;
          ctx.beginPath();
          drawRoundRect(ctx, ex - 14, ent.y - 24, 28, 48, 8);
          ctx.fill();
          ctx.fillStyle = "#bfdbfe";
          ctx.beginPath();
          drawRoundRect(ctx, ex - 10, ent.y - 11, 20, 14, 4);
          ctx.fill();
        }
      }

      // 6. Player's navy racer with Dodo visible in the cockpit
      const yaw = (sim.playerXNorm - sim.prevXNorm) * 2.2;
      ctx.save();
      ctx.translate(playerX, playerY);
      ctx.rotate(Math.max(-0.28, Math.min(0.28, yaw)));

      if (sim.powerUp === "shield") {
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
      } else if (sim.powerUp === "magnet") {
        ctx.strokeStyle = "rgba(253,224,71,0.5)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 36 + Math.sin(now * 0.015) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Soft exhaust glow
      const flameLen = (sim.powerUp === "turbo" ? 24 : 13) + Math.sin(now * 0.04) * 4;
      ctx.fillStyle = sim.powerUp === "turbo" ? "#f4c96b" : "#61dff5";
      ctx.beginPath();
      ctx.moveTo(-12, 30);
      ctx.lineTo(-7, 30 + flameLen);
      ctx.lineTo(-3, 30);
      ctx.moveTo(3, 30);
      ctx.lineTo(7, 30 + flameLen);
      ctx.lineTo(12, 30);
      ctx.fill();

      // Dark body with compact tires and the selected garage color as trim.
      ctx.fillStyle = "#050c18";
      ctx.fillRect(-23, -22, 6, 18);
      ctx.fillRect(17, -22, 6, 18);
      ctx.fillRect(-23, 13, 6, 18);
      ctx.fillRect(17, 13, 6, 18);
      ctx.fillStyle = sim.invulnTimer > 0 && Math.floor(now / 80) % 2 === 0 ? "#cbd5e1" : "#0b1d33";
      ctx.beginPath();
      drawRoundRect(ctx, -19, -34, 38, 68, 12);
      ctx.fill();
      ctx.strokeStyle = "rgba(97,223,245,0.86)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Cyan roofline and warm headlights
      ctx.fillStyle = playerColorRef.current;
      ctx.beginPath();
      drawRoundRect(ctx, -2.5, -28, 5, 54, 3);
      ctx.fill();
      ctx.fillStyle = "#f4c96b";
      ctx.fillRect(-14, -31, 8, 3);
      ctx.fillRect(6, -31, 8, 3);

      // Cockpit glass clips the existing local Dodo artwork; no external asset is loaded.
      ctx.save();
      ctx.beginPath();
      drawRoundRect(ctx, -13, -23, 26, 30, 7);
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = "#102b43";
      ctx.fillRect(-13, -23, 26, 30);
      if (driverImage.complete && driverImage.naturalWidth > 0) {
        ctx.drawImage(driverImage, 68, 10, 172, 188, -13, -25, 26, 34);
      } else {
        ctx.fillStyle = "#f4c96b";
        ctx.beginPath();
        ctx.arc(0, -10, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = "#61dff5";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      drawRoundRect(ctx, -13, -23, 26, 30, 7);
      ctx.stroke();

      // Rear cyan trim
      ctx.fillStyle = "#61dff5";
      ctx.fillRect(-16, 28, 32, 3);
      ctx.restore();

      // 7. Particles
      for (const p of sim.particles) {
        const a = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Popups
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const pop of sim.popups) {
        const a = Math.max(0, 1 - pop.life / pop.maxLife);
        ctx.globalAlpha = a;
        ctx.font = "900 17px system-ui, sans-serif";
        ctx.strokeStyle = "rgba(2, 10, 20, 0.85)";
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      syncHud(sim, false);
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [previewOnly, syncHud]);

  const themeMeta = THEME_META[theme];

  return (
    <section
      className={`th-shell th-shell--${theme}`}
      dir="rtl"
      aria-label="سباق عفريت الأسفلت"
      data-stage="turbo-highway-game"
    >
      <header className="th-topbar">
        <div className="th-topbar__group">
          <button type="button" className="th-ctrl-btn" onClick={onBack}>
            ← القائمة
          </button>
          <button
            type="button"
            className="th-ctrl-btn th-ctrl-btn--icon"
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? "كتم الصوت" : "تشغيل الصوت"}
            onClick={() => setSoundEnabled((v) => !v)}
          >
            {soundEnabled ? "♫" : "✕"}
          </button>
        </div>

        <h1 className="th-title">عِفْرِيتُ الأَسْفَلْتِ</h1>

        <div className="th-theme-tabs" role="group" aria-label="اختر خلفية الطريق">
          {(["highway", "canyon", "city"] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="th-theme-tab"
              aria-pressed={theme === t}
              onClick={() => changeTheme(t)}
            >
              {THEME_META[t].label}
            </button>
          ))}
        </div>
      </header>

      <div className="th-hud" aria-label="حالة السباق">
        <span className={`th-pill th-pill--time${phase === "playing" && timeLeft <= 10 ? " th-pill--time-low" : ""}`}>
          ⏱ {formatTime(timeLeft)}
        </span>
        <span className="th-pill th-pill--coins">🪙 {coins}</span>
        <span className="th-pill th-pill--score">★ {score}</span>
      </div>

      <div
        ref={stageRef}
        className="th-stage"
        tabIndex={0}
        role="application"
        aria-label="مسار سباق الطريق السريع، استخدم الأسهم يمين ويسار لتغيير الحارة"
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <canvas ref={canvasRef} className="th-canvas" aria-hidden="true" />

        <div className="th-lane-badge" aria-hidden="true" dir="ltr">
          {themeMeta.english} · {laneCount} LANES
        </div>

        {powerUp && phase === "playing" && (
          <div className="th-power-pill" role="status">
            {powerUp === "turbo"
              ? "🚀 صاروخ التيربو فعّال!"
              : powerUp === "magnet"
                ? "🧲 مغناطيس العملات فعّال!"
                : "🛡️ درع الحماية فعّال!"}
          </div>
        )}

        {phase === "ready" && (
          <div className="th-overlay">
            <h2>{carLabel ? `سباق ${carLabel}` : "عِفْرِيتُ الأَسْفَلْتِ"}</h2>
            <p>
              اتنقل بين الحارات لتتفادى الشاحنات، اجمع العملات وصناديق التطوير السري في{" "}
              <strong>{themeMeta.label}</strong>!
            </p>
            <button type="button" className="th-primary-btn" onClick={startRace}>
              ▶ ابدأ السباق
            </button>
          </div>
        )}

        {phase === "done" && (
          <div className="th-overlay" role="dialog" aria-label="نتيجة السباق">
            <h2>عاش يا بطل!</h2>
            <div className="th-overlay-stats">
              <div className="th-stat-card">
                <span>النقاط</span>
                <strong>★ {score}</strong>
              </div>
              <div className="th-stat-card">
                <span>العملات</span>
                <strong>🪙 {coins}</strong>
              </div>
              <div className="th-stat-card">
                <span>الصناديق</span>
                <strong>🧰 {chests}</strong>
              </div>
              <div className="th-stat-card">
                <span>أفضل نتيجة</span>
                <strong>{bestScore}</strong>
              </div>
            </div>
            <button type="button" className="th-primary-btn" onClick={startRace}>
              ↻ العب تاني
            </button>
          </div>
        )}
      </div>

      <div className="th-controls" role="group" aria-label="التحكم في توجيه العربية">
        <button
          type="button"
          className="th-steer-btn"
          aria-label="تحرك لليمين"
          disabled={phase !== "playing"}
          onClick={() => steer(1)}
        >
          <span aria-hidden="true">→</span>
        </button>
        <button
          type="button"
          className="th-steer-btn"
          aria-label="تحرك لليسار"
          disabled={phase !== "playing"}
          onClick={() => steer(-1)}
        >
          <span aria-hidden="true">←</span>
        </button>
      </div>
      {!previewOnly && <FirstTimeGameTutorial
        gameId="turbo-highway"
        title="عِفْرِيتُ الأَسْفَلْتِ"
        instructions="اسحب يمينًا أو يسارًا لتغيير الحارة، أو استخدم أزرار التوجيه والأسهم. اجمع العملات وتفادَ الشاحنات."
        ready
        onStart={startRace}
      />}
    </section>
  );
}
