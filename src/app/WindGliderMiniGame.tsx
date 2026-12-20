import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { canPassWindGate, WIND_PASS_TOLERANCE, WIND_ROUTE_TARGETS, type WindRoute } from "./gameplayRules";
import "./wind-glider.css";

type WindGliderMiniGameProps = { route: WindRoute; onComplete: () => void };

type StarItem = {
  id: number;
  xNorm: number; // 0..1 relative to canvas width
  yPct: number;  // 12..88 vertical %
  collected: boolean;
  phase: number;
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
  shape: "circle" | "star" | "ring";
};

type FloatingText = {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
};

type WindRibbon = {
  x: number;
  y: number;
  len: number;
  speed: number;
  amp: number;
  phase: number;
  alpha: number;
};

type CloudItem = {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
};

type GameSim = {
  height: number;      // current smoothed kite height (12..88)
  targetHeight: number;// pointer/button desired height (12..88)
  velY: number;        // vertical velocity for pitch tilt
  gateIndex: number;   // 0..targets.length
  gateX: number;       // 0.2..1.05 horizontal position of active gate
  scroll: number;      // parallax offset
  boostTimer: number;  // wind boost dash remaining (seconds)
  shakeTimer: number;  // micro-nudge after soft bump
  gateCooldown: number;// brief grace after soft bump
  gustPhase: number;   // sine clock for gentle gust crosswind
  time: number;        // animation clock
  stars: StarItem[];
  particles: Particle[];
  popups: FloatingText[];
  ribbons: WindRibbon[];
  clouds: CloudItem[];
  starsCollected: number;
  score: number;
  misses: number;
  accuracySum: number;
  accuracyCount: number;
};

const SKY_THEMES = [
  { top: "#2c1842", mid: "#82314f", low: "#e4784d", far: "#4b2b5e", midMtn: "#371f48", near: "#1d122c", sun: "#ffd27d" },
  { top: "#1d3557", mid: "#3f7cac", low: "#f4b860", far: "#355c7d", midMtn: "#27415e", near: "#162438", sun: "#ffe08a" },
  { top: "#133f6b", mid: "#2d89b8", low: "#8ce0f5", far: "#2b6c94", midMtn: "#1f4e6e", near: "#122b40", sun: "#fff5b8" },
  { top: "#2b2160", mid: "#8d43c0", low: "#ff9e66", far: "#502b75", midMtn: "#371e54", near: "#1b102d", sun: "#ffe19c" },
  { top: "#144b66", mid: "#1fa1b8", low: "#fef08a", far: "#266e85", midMtn: "#18475a", near: "#0d2633", sun: "#fffbeb" },
] as const;

const TOTAL_STARS_PER_GATE = 3;
const GLIDER_X_NORM = 0.24;

function clampHeight(value: number): number {
  return Math.max(12, Math.min(88, value));
}

function buildStarsForGate(gateIdx: number, prevY: number, targetY: number): StarItem[] {
  const stars: StarItem[] = [];
  for (let i = 0; i < TOTAL_STARS_PER_GATE; i += 1) {
    const t = (i + 1) / (TOTAL_STARS_PER_GATE + 1);
    const arcLift = Math.sin(t * Math.PI) * (gateIdx % 2 === 0 ? -10 : 10);
    const yPct = clampHeight(prevY + (targetY - prevY) * t + arcLift);
    stars.push({
      id: gateIdx * 10 + i,
      xNorm: 0.44 + i * 0.145,
      yPct,
      collected: false,
      phase: i * 1.1,
    });
  }
  return stars;
}

function createInitialSim(targets: number[]): GameSim {
  const ribbons: WindRibbon[] = Array.from({ length: 10 }, (_, i) => ({
    x: (i * 0.13) % 1.2,
    y: 0.1 + ((i * 19) % 80) / 100,
    len: 0.08 + (i % 3) * 0.045,
    speed: 0.34 + (i % 4) * 0.12,
    amp: 4 + (i % 3) * 3,
    phase: i * 0.9,
    alpha: 0.18 + (i % 3) * 0.12,
  }));

  const clouds: CloudItem[] = Array.from({ length: 6 }, (_, i) => ({
    x: (i * 0.21) % 1.2,
    y: 0.12 + (i % 3) * 0.17,
    scale: 0.65 + (i % 3) * 0.28,
    speed: 0.02 + (i % 3) * 0.012,
    alpha: 0.2 + (i % 2) * 0.12,
  }));

  return {
    height: 50,
    targetHeight: 50,
    velY: 0,
    gateIndex: 0,
    gateX: 0.88,
    scroll: 0,
    boostTimer: 0,
    shakeTimer: 0,
    gateCooldown: 0,
    gustPhase: 0,
    time: 0,
    stars: buildStarsForGate(0, 50, targets[0] ?? 50),
    particles: [],
    popups: [],
    ribbons,
    clouds,
    starsCollected: 0,
    score: 0,
    misses: 0,
    accuracySum: 0,
    accuracyCount: 0,
  };
}

function spawnBurst(
  sim: GameSim,
  x: number,
  y: number,
  count: number,
  colors: readonly string[],
  includeRing = false,
) {
  if (includeRing) {
    sim.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.55,
      size: 20,
      color: colors[0] ?? "#fde047",
      shape: "ring",
    });
  }
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
    const speed = 55 + Math.random() * 145;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 0.45 + Math.random() * 0.45,
      size: 3 + Math.random() * 4.5,
      color: colors[i % colors.length] ?? "#fde047",
      shape: i % 3 === 0 ? "star" : "circle",
    });
  }
}

function playTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  freqs: number[],
  duration = 0.14,
  type: OscillatorType = "triangle",
  gainPeak = 0.08,
) {
  if (!enabled || typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.075);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + idx * 0.075 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.075 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + duration + 0.03);
    });
  } catch {
    // Ignore audio errors on restricted devices.
  }
}

function drawMountainRange(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseY: number,
  amp: number,
  offset: number,
  peaks: number,
  color: string,
  ridgeHighlight?: string,
) {
  ctx.beginPath();
  ctx.moveTo(0, h);
  const step = w / 28;
  for (let x = 0; x <= w + step; x += step) {
    const worldX = x + offset;
    const wave =
      Math.sin((worldX / w) * Math.PI * peaks) * amp +
      Math.sin((worldX / w) * Math.PI * (peaks * 2.1) + 1.4) * (amp * 0.36) +
      Math.cos((worldX / w) * Math.PI * (peaks * 0.7) - 0.8) * (amp * 0.25);
    ctx.lineTo(x, baseY - Math.abs(wave));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  if (ridgeHighlight) {
    ctx.strokeStyle = ridgeHighlight;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawStarShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, rot = 0) {
  const innerR = outerR * 0.45;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKiteGlider(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilt: number,
  time: number,
  aligned: boolean,
  boosting: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  // Tail streamers (fluttering behind kite in world space slightly tilted)
  const ribbonColors = boosting ? ["#67e8f9", "#fde047"] : ["#c084fc", "#fbbf24"];
  for (let r = 0; r < 2; r += 1) {
    const yOffset = r === 0 ? -4 : 6;
    ctx.beginPath();
    ctx.moveTo(-22, yOffset);
    for (let s = 1; s <= 6; s += 1) {
      const rx = -22 - s * 11;
      const wave = Math.sin(time * (boosting ? 18 : 11) - s * 0.9 + r * 1.4) * (4 + s * 1.1);
      ctx.lineTo(rx, yOffset + wave + tilt * -14 * (s / 6));
    }
    ctx.strokeStyle = ribbonColors[r];
    ctx.lineWidth = r === 0 ? 3.2 : 2.6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Small bows along primary streamer
    if (r === 0) {
      const bowX = -46;
      const bowY = yOffset + Math.sin(time * 11 - 2.1) * 6;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(bowX, bowY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.rotate(tilt);

  // Radiant Tiger / Wind aura
  const auraRadius = boosting ? 48 : aligned ? 38 : 30;
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
  if (boosting) {
    aura.addColorStop(0, "rgba(103, 232, 249, 0.72)");
    aura.addColorStop(0.5, "rgba(253, 224, 71, 0.34)");
    aura.addColorStop(1, "rgba(103, 232, 249, 0)");
  } else if (aligned) {
    aura.addColorStop(0, "rgba(74, 222, 128, 0.56)");
    aura.addColorStop(1, "rgba(74, 222, 128, 0)");
  } else {
    aura.addColorStop(0, "rgba(251, 146, 60, 0.34)");
    aura.addColorStop(1, "rgba(251, 146, 60, 0)");
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
  ctx.fill();

  // Diamond glider wings (inspired by Adham's purple kite in the Fire Tiger comic!)
  const sailTop = ctx.createLinearGradient(-22, -20, 26, 4);
  sailTop.addColorStop(0, "#6d28d9");
  sailTop.addColorStop(0.55, "#a855f7");
  sailTop.addColorStop(1, "#38bdf8");

  const sailBot = ctx.createLinearGradient(-22, 0, 26, 20);
  sailBot.addColorStop(0, "#4c1d95");
  sailBot.addColorStop(0.6, "#7c3aed");
  sailBot.addColorStop(1, "#0ea5e9");

  // Upper wing
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-6, -21);
  ctx.lineTo(-24, -2);
  ctx.closePath();
  ctx.fillStyle = sailTop;
  ctx.fill();

  // Lower wing
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-6, 21);
  ctx.lineTo(-24, 2);
  ctx.closePath();
  ctx.fillStyle = sailBot;
  ctx.fill();

  // Golden lightning stripe
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-4, -9);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-4, 9);
  ctx.closePath();
  ctx.fillStyle = "rgba(253, 224, 71, 0.85)";
  ctx.fill();

  // Crisp glowing cyan rim
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-6, -21);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-6, 21);
  ctx.closePath();
  ctx.strokeStyle = aligned ? "#86efac" : "#e0f2fe";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Nose spar
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(28, 0);
  ctx.strokeStyle = "#fef9c3";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}

function drawGateArc(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  rx: number,
  ry: number,
  half: "back" | "front",
  aligned: boolean,
  isGust: boolean,
  time: number,
) {
  const startAngle = half === "back" ? Math.PI * 0.5 : -Math.PI * 0.5;
  const endAngle = half === "back" ? Math.PI * 1.5 : Math.PI * 0.5;
  const mainColor = aligned ? "#4ade80" : isGust ? "#c084fc" : "#38bdf8";
  const glowColor = aligned ? "#fde047" : isGust ? "#f0abfc" : "#a5f3fc";

  ctx.save();
  // Outer soft glow
  ctx.beginPath();
  ctx.ellipse(gx, gy, rx, ry, 0, startAngle, endAngle);
  ctx.strokeStyle = mainColor;
  ctx.globalAlpha = half === "back" ? 0.34 : 0.48;
  ctx.lineWidth = 16 + Math.sin(time * 5) * 2.5;
  ctx.lineCap = "round";
  ctx.stroke();

  // Solid energy ring
  ctx.globalAlpha = half === "back" ? 0.72 : 1;
  ctx.beginPath();
  ctx.ellipse(gx, gy, rx, ry, 0, startAngle, endAngle);
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Inner bright core
  ctx.beginPath();
  ctx.ellipse(gx, gy, rx, ry, 0, startAngle, endAngle);
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.restore();
}

export default function WindGliderMiniGame({ route, onComplete }: WindGliderMiniGameProps) {
  const targets = WIND_ROUTE_TARGETS[route];
  const isGust = route === "gust";

  const [height, setHeight] = useState(50);
  const [gateIndex, setGateIndex] = useState(0);
  const [starsCollected, setStarsCollected] = useState(0);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [accuracyPct, setAccuracyPct] = useState(100);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [message, setMessage] = useState("اسحب الطائرة جوه الحلقة أو اضغط «اعبر الحلقة».");
  const [isGoodFeedback, setIsGoodFeedback] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<GameSim>(createInitialSim(targets));
  const draggingRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const lastUiSyncRef = useRef(0);

  soundEnabledRef.current = soundEnabled;

  const totalPossibleStars = targets.length * TOTAL_STARS_PER_GATE;
  const completed = gateIndex >= targets.length;
  const activeTarget = targets[gateIndex] ?? targets[targets.length - 1];
  const isAligned = !completed && canPassWindGate(height, activeTarget);
  const diff = activeTarget - height;

  const syncHudFromSim = useCallback((sim: GameSim, force = false) => {
    const now = performance.now();
    if (!force && now - lastUiSyncRef.current < 80) return;
    lastUiSyncRef.current = now;
    setHeight(sim.height);
    setGateIndex(sim.gateIndex);
    setStarsCollected(sim.starsCollected);
    setScore(sim.score);
    setMisses(sim.misses);
    if (sim.accuracyCount > 0) {
      setAccuracyPct(Math.round(sim.accuracySum / sim.accuracyCount));
    }
  }, []);

  const clearCurrentGate = useCallback(
    (sim: GameSim, w: number, h: number) => {
      const target = targets[sim.gateIndex];
      if (target === undefined) return;
      const err = Math.abs(sim.height - target);
      const runAcc = Math.max(0, Math.round(100 - (err / WIND_PASS_TOLERANCE) * 32));
      sim.accuracySum += runAcc;
      sim.accuracyCount += 1;

      const bonus = runAcc >= 88 ? 150 : 100;
      sim.score += bonus;
      sim.misses = 0;
      sim.boostTimer = 0.55;
      sim.gateCooldown = 0.25;

      const gx = GLIDER_X_NORM * w;
      const gy = (sim.height / 100) * h;
      spawnBurst(sim, gx + 14, gy, 24, ["#fde047", "#4ade80", "#67e8f9", "#fb923c"], true);
      sim.popups.push({
        x: gx + 20,
        y: gy - 26,
        vy: -58,
        life: 0,
        maxLife: 1.05,
        text: runAcc >= 88 ? `ممتاز! +${bonus}` : `عبرت! +${bonus}`,
        color: "#fde047",
      });

      const nextIdx = sim.gateIndex + 1;
      sim.gateIndex = nextIdx;

      if (nextIdx >= targets.length) {
        sim.stars = [];
        playTone(audioRef, soundEnabledRef.current, [523, 659, 784, 1046], 0.24, "triangle", 0.095);
        spawnBurst(sim, w * 0.5, h * 0.35, 32, ["#fde047", "#67e8f9", "#fb923c", "#4ade80"], true);
        spawnBurst(sim, w * 0.72, h * 0.52, 22, ["#fde047", "#c084fc", "#f9fafb"], false);
        setMessage("رائع يا أدهم! وصلت الطائرة بسلام لمنصة المراقبة.");
        setIsGoodFeedback(true);
      } else {
        const pitchBase = 440 + nextIdx * 65;
        playTone(audioRef, soundEnabledRef.current, [pitchBase, pitchBase * 1.25], 0.16, "triangle", 0.085);
        sim.gateX = 0.96;
        sim.stars = buildStarsForGate(nextIdx, target, targets[nextIdx]);
        setMessage(runAcc >= 88 ? "عبور مثالي! كمّل للحلقة الجاية." : "عدّت الحلقة! وجّهها للي بعدها.");
        setIsGoodFeedback(true);
      }

      syncHudFromSim(sim, true);
    },
    [syncHudFromSim, targets],
  );

  const nudgeHeight = useCallback(
    (delta: number) => {
      const sim = simRef.current;
      if (sim.gateIndex >= targets.length) return;
      sim.targetHeight = clampHeight(sim.targetHeight + delta);
      sim.height = clampHeight(sim.height + delta * 0.65);
      syncHudFromSim(sim, true);
    },
    [syncHudFromSim, targets.length],
  );

  const triggerBoostOrPass = useCallback(() => {
    const sim = simRef.current;
    if (sim.gateIndex >= targets.length) return;
    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 560;
    const h = canvas?.clientHeight || 340;
    const target = targets[sim.gateIndex];
    sim.boostTimer = 0.48;

    if (canPassWindGate(sim.height, target)) {
      clearCurrentGate(sim, w, h);
    } else {
      sim.misses += 1;
      sim.shakeTimer = 0.22;
      playTone(audioRef, soundEnabledRef.current, [240, 195], 0.12, "sine", 0.06);
      const hintDir = target < sim.height ? "ارفع الطائرة" : "اخفض الطائرة";
      setMessage(
        sim.misses >= 2
          ? `${hintDir} شوية لارتفاع ${target}٪ عشان تعبر بسهولة.`
          : `${hintDir} قليلًا — عندك وقت كفاية.`,
      );
      setIsGoodFeedback(false);
      syncHudFromSim(sim, true);
    }
  }, [clearCurrentGate, syncHudFromSim, targets]);

  const restart = useCallback(() => {
    const fresh = createInitialSim(targets);
    simRef.current = fresh;
    draggingRef.current = false;
    setHeight(50);
    setGateIndex(0);
    setStarsCollected(0);
    setScore(0);
    setMisses(0);
    setAccuracyPct(100);
    setIsGoodFeedback(false);
    setMessage("بدأنا من أول حلقة — خُد نفس ووجّه الطائرة بهدوء.");
    playTone(audioRef, soundEnabledRef.current, [392, 523], 0.12, "sine", 0.06);
  }, [targets]);

  useEffect(() => {
    const fresh = createInitialSim(targets);
    simRef.current = fresh;
    setHeight(50);
    setGateIndex(0);
    setStarsCollected(0);
    setScore(0);
    setMisses(0);
    setAccuracyPct(100);
  }, [route, targets]);

  const updatePointerHeight = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const sim = simRef.current;
    if (sim.gateIndex >= targets.length) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.height) return;
    const pct = ((event.clientY - bounds.top) / bounds.height) * 100;
    sim.targetHeight = clampHeight(pct);
    sim.height = clampHeight(sim.height + (sim.targetHeight - sim.height) * 0.45);
    syncHudFromSim(sim, true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (completed) return;
    if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
      event.preventDefault();
      nudgeHeight(-10);
    } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
      event.preventDefault();
      nudgeHeight(10);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      nudgeHeight(-22);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      nudgeHeight(22);
    } else if (event.key === "Home") {
      event.preventDefault();
      nudgeHeight(-100);
    } else if (event.key === "End") {
      event.preventDefault();
      nudgeHeight(100);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      triggerBoostOrPass();
    }
  };

  // Main 60fps flight canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 560;
      const h = canvas.clientHeight || 340;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sim = simRef.current;
      sim.time += dt;
      if (sim.boostTimer > 0) sim.boostTimer = Math.max(0, sim.boostTimer - dt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      if (sim.gateCooldown > 0) sim.gateCooldown = Math.max(0, sim.gateCooldown - dt);

      const speedMul = reducedMotion ? 0.35 : sim.boostTimer > 0 ? 2.15 : 1;
      sim.scroll += dt * (isGust ? 96 : 74) * speedMul;

      // Gentle live breeze on gust route (subtle, never punishes)
      if (isGust && sim.gateIndex < targets.length && !draggingRef.current && !reducedMotion) {
        sim.gustPhase += dt * 1.9;
        sim.targetHeight = clampHeight(sim.targetHeight + Math.sin(sim.gustPhase) * dt * 4.2);
      }

      // Smooth spring motion toward targetHeight
      const prevH = sim.height;
      sim.height += (sim.targetHeight - sim.height) * Math.min(1, dt * 11);
      sim.velY = (sim.height - prevH) / dt;

      // Update clouds
      for (const cloud of sim.clouds) {
        cloud.x -= dt * cloud.speed * speedMul;
        if (cloud.x < -0.22) cloud.x = 1.18;
      }

      // Update wind ribbons
      for (const rib of sim.ribbons) {
        rib.x -= dt * rib.speed * speedMul;
        if (rib.x < -rib.len - 0.08) {
          rib.x = 1.08 + Math.random() * 0.25;
          rib.y = 0.08 + Math.random() * 0.82;
        }
      }

      const curTarget = targets[sim.gateIndex];
      const gliderX = GLIDER_X_NORM * w;
      const gliderY = (sim.height / 100) * h;

      // Update stars & gate movement during active flight
      if (curTarget !== undefined) {
        const starSpeed = (isGust ? 0.14 : 0.115) * (reducedMotion ? 0 : speedMul);
        for (const star of sim.stars) {
          if (star.collected) continue;
          star.xNorm -= dt * starSpeed;
          const sx = star.xNorm * w;
          const sy = (star.yPct / 100) * h + Math.sin(sim.time * 4 + star.phase) * 5;
          const dist = Math.hypot(sx - gliderX, sy - gliderY);
          if (dist < 38) {
            star.collected = true;
            sim.starsCollected += 1;
            sim.score += 50;
            spawnBurst(sim, sx, sy, 12, ["#fde047", "#fef9c3", "#67e8f9"]);
            sim.popups.push({
              x: sx,
              y: sy - 10,
              vy: -42,
              life: 0,
              maxLife: 0.72,
              text: "★ +50",
              color: "#fef08a",
            });
            playTone(audioRef, soundEnabledRef.current, [784 + sim.starsCollected * 25], 0.1, "sine", 0.065);
            syncHudFromSim(sim, true);
          } else if (star.xNorm < -0.06) {
            star.xNorm = 1.02;
          }
        }

        // Smoothly glide the ring toward the kite; slow down politely when close so kids never feel rushed
        if (!reducedMotion && sim.gateCooldown <= 0) {
          const distToGate = sim.gateX - GLIDER_X_NORM;
          const baseGateSpeed = isGust ? 0.085 : 0.068;
          const adaptiveSpeed = distToGate < 0.2 ? baseGateSpeed * 0.62 : baseGateSpeed;
          sim.gateX -= dt * adaptiveSpeed * (sim.boostTimer > 0 ? 1.85 : 1);

          if (sim.gateX <= GLIDER_X_NORM + 0.025) {
            if (canPassWindGate(sim.height, curTarget)) {
              clearCurrentGate(sim, w, h);
            } else {
              // Soft encouraging bounce — gate drifts gently back right, no lost progress
              sim.gateX = 0.64;
              sim.gateCooldown = 0.35;
              sim.misses += 1;
              sim.shakeTimer = 0.22;
              playTone(audioRef, soundEnabledRef.current, [240, 195], 0.12, "sine", 0.06);
              const dir = curTarget < sim.height ? "ارفع الطائرة" : "اخفض الطائرة";
              setMessage(`${dir} بهدوء عشان تدخل وسط الحلقة!`);
              setIsGoodFeedback(false);
              syncHudFromSim(sim, true);
            }
          }
        }
      }

      // Update particles
      sim.particles = sim.particles.filter((p) => {
        p.life += dt;
        if (p.life >= p.maxLife) return false;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.shape === "ring") p.size += dt * 190;
        return true;
      });

      // Update floating popups
      sim.popups = sim.popups.filter((pop) => {
        pop.life += dt;
        pop.y += pop.vy * dt;
        return pop.life < pop.maxLife;
      });

      // Gentle camera shake on soft bump
      const shakeX = sim.shakeTimer > 0 ? Math.sin(now * 0.08) * 5 * (sim.shakeTimer / 0.22) : 0;
      const shakeY = sim.shakeTimer > 0 ? Math.cos(now * 0.09) * 3 * (sim.shakeTimer / 0.22) : 0;
      ctx.translate(shakeX, shakeY);

      // 1. Dynamic sky gradient
      const theme = SKY_THEMES[Math.min(sim.gateIndex, SKY_THEMES.length - 1)];
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, theme.top);
      sky.addColorStop(0.55, theme.mid);
      sky.addColorStop(1, theme.low);
      ctx.fillStyle = sky;
      ctx.fillRect(-10, -10, w + 20, h + 20);

      // 2. Radiant sun rising per cleared gate
      const sunX = w * 0.78;
      const sunY = h * (0.58 - sim.gateIndex * 0.09);
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
      sunGlow.addColorStop(0, theme.sun);
      sunGlow.addColorStop(0.35, "rgba(255, 224, 138, 0.35)");
      sunGlow.addColorStop(1, "rgba(255, 224, 138, 0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fffbeb";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // 3. Soft drifting clouds
      for (const cloud of sim.clouds) {
        const cx = cloud.x * w;
        const cy = cloud.y * h;
        ctx.fillStyle = `rgba(255, 248, 232, ${cloud.alpha})`;
        const r = 22 * cloud.scale;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.9, cy - r * 0.25, r * 0.82, 0, Math.PI * 2);
        ctx.arc(cx + r * 1.75, cy + r * 0.08, r * 0.7, 0, Math.PI * 2);
        ctx.arc(cx - r * 0.85, cy + r * 0.14, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Parallax Wind Passage mountain ranges
      drawMountainRange(ctx, w, h, h * 0.78, h * 0.14, sim.scroll * 0.18, 3.2, theme.far);
      drawMountainRange(ctx, w, h, h * 0.86, h * 0.13, sim.scroll * 0.36, 4.1, theme.midMtn, "rgba(255,220,160,0.22)");
      drawMountainRange(ctx, w, h, h * 0.95, h * 0.1, sim.scroll * 0.62, 5.4, theme.near, "rgba(103,232,249,0.2)");

      // 5. Animated flowing wind ribbons
      for (const rib of sim.ribbons) {
        const rx = rib.x * w;
        const ry = rib.y * h;
        const rlen = rib.len * w;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(
          rx + rlen * 0.5,
          ry + Math.sin(sim.time * 4 + rib.phase) * rib.amp,
          rx + rlen,
          ry,
        );
        ctx.strokeStyle =
          sim.boostTimer > 0
            ? `rgba(165, 243, 252, ${Math.min(0.75, rib.alpha * 1.9)})`
            : isGust
              ? `rgba(232, 121, 249, ${rib.alpha})`
              : `rgba(224, 242, 254, ${rib.alpha})`;
        ctx.lineWidth = sim.boostTimer > 0 ? 3 : 2;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // 6. Subtle elevation target line + active gate BACK arc
      const alignedNow = curTarget !== undefined && canPassWindGate(sim.height, curTarget);
      if (curTarget !== undefined) {
        const gx = sim.gateX * w;
        const gy = (curTarget / 100) * h;
        const rx = 24;
        const ry = Math.max(46, Math.min(62, (WIND_PASS_TOLERANCE / 100) * h));

        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(gliderX, gy);
        ctx.lineTo(gx, gy);
        ctx.strokeStyle = alignedNow ? "rgba(74, 222, 128, 0.72)" : "rgba(224, 242, 254, 0.35)";
        ctx.lineWidth = alignedNow ? 2.2 : 1.3;
        ctx.stroke();
        ctx.restore();

        // Back half of 3D ring
        drawGateArc(ctx, gx, gy, rx, ry, "back", alignedNow, isGust, sim.time);

        // Helpful target arrow on ring if player missed once
        if (sim.misses > 0 && !alignedNow) {
          const arrowDir = curTarget < sim.height ? -1 : 1;
          const ay = gliderY + arrowDir * 38 + Math.sin(sim.time * 8) * 4;
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.moveTo(gliderX, ay + arrowDir * 12);
          ctx.lineTo(gliderX - 9, ay);
          ctx.lineTo(gliderX + 9, ay);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 7. Collectible golden stars
      for (const star of sim.stars) {
        if (star.collected) continue;
        const sx = star.xNorm * w;
        const sy = (star.yPct / 100) * h + Math.sin(sim.time * 4 + star.phase) * 5;
        ctx.save();
        const starGlow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 22);
        starGlow.addColorStop(0, "rgba(253, 224, 71, 0.78)");
        starGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = starGlow;
        ctx.beginPath();
        ctx.arc(sx, sy, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fde047";
        drawStarShape(ctx, sx, sy, 11, sim.time * 1.4 + star.phase);
        ctx.fillStyle = "#fffbeb";
        drawStarShape(ctx, sx, sy, 5.5, sim.time * 1.4 + star.phase);
        ctx.restore();
      }

      // 8. Adham's purple diamond kite / glider
      const tilt = Math.max(-0.42, Math.min(0.42, sim.velY * 0.006));
      drawKiteGlider(ctx, gliderX, gliderY, tilt, sim.time, alignedNow, sim.boostTimer > 0);

      // 9. Active gate FRONT arc (drawn OVER glider so it flies INSIDE the ring!)
      if (curTarget !== undefined) {
        const gx = sim.gateX * w;
        const gy = (curTarget / 100) * h;
        const rx = 24;
        const ry = Math.max(46, Math.min(62, (WIND_PASS_TOLERANCE / 100) * h));
        drawGateArc(ctx, gx, gy, rx, ry, "front", alignedNow, isGust, sim.time);
      }

      // 10. Particles
      for (const p of sim.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.shape === "ring") {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4 * alpha;
          ctx.stroke();
        } else if (p.shape === "star") {
          ctx.fillStyle = p.color;
          drawStarShape(ctx, p.x, p.y, p.size * 1.25, p.life * 4);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 11. Floating Arabic celebration popups
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const pop of sim.popups) {
        const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "900 18px system-ui, -apple-system, sans-serif";
        ctx.strokeStyle = "rgba(8, 12, 28, 0.85)";
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      syncHudFromSim(sim, false);
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [clearCurrentGate, isGust, syncHudFromSim, targets]);

  return (
    <section
      className={`wg-shell${isGust ? " wg-shell--gust" : ""}`}
      dir="rtl"
      aria-labelledby="wind-title"
      data-stage="wind-glider-game"
    >
      <header className="wg-header">
        <div className="wg-title-group">
          <span className="wg-eyebrow">المرحلة الثانية · ممر الرياح</span>
          <h2 id="wind-title" className="wg-title">
            طيران أدهم الشراعي
          </h2>
        </div>

        <div className="wg-header-actions">
          <button
            type="button"
            className="wg-icon-btn"
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? "كتم أصوات اللعبة" : "تشغيل أصوات اللعبة"}
            onClick={() => setSoundEnabled((v) => !v)}
          >
            {soundEnabled ? "♫" : "✕"}
          </button>
          <button
            type="button"
            className="wg-icon-btn"
            aria-label="إعادة التحدي من البداية"
            onClick={restart}
          >
            ↻
          </button>
        </div>
      </header>

      <div className="wg-hud" aria-label="تقدم الطيران">
        <div className="wg-hud-pips" role="status" aria-label={`الحلقات المجتازة ${Math.min(gateIndex, targets.length)} من ${targets.length}`}>
          {targets.map((_, idx) => (
            <span
              key={idx}
              className={`wg-pip${idx < gateIndex ? " wg-pip--done" : idx === gateIndex ? " wg-pip--current" : ""}`}
              aria-hidden="true"
            />
          ))}
        </div>

        <div className="wg-hud-stats">
          <span className="wg-stat-route">{isGust ? "دفعة هواء" : "مراقبة الريح"}</span>
          <span className="wg-stat-star" aria-label={`النجوم ${starsCollected} من ${totalPossibleStars}`}>
            ★ {starsCollected}/{totalPossibleStars}
          </span>
          <span className="wg-stat-score">{score}</span>
        </div>
      </div>

      <p id="wind-keyboard-help" className="wg-sr-only">
        اسحب الطائرة لأعلى أو لأسفل أو استخدم سهم الأعلى والأسفل ثم اضغط مسافة أو إدخال لعبور الحلقة.
      </p>

      <div
        ref={arenaRef}
        className="wg-arena"
        tabIndex={0}
        role="slider"
        aria-orientation="vertical"
        aria-valuemin={12}
        aria-valuemax={88}
        aria-valuenow={Math.round(height)}
        aria-valuetext={`ارتفاع الطائرة ${Math.round(height)} بالمئة؛ مستوى الحلقة ${activeTarget} بالمئة`}
        aria-disabled={completed}
        aria-keyshortcuts="ArrowUp ArrowDown PageUp PageDown Home End Enter Space"
        aria-describedby="wind-keyboard-help"
        aria-label={`الحلقة ${Math.min(gateIndex + 1, targets.length)} من ${targets.length}`}
        onKeyDown={handleKeyDown}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || completed) return;
          draggingRef.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          updatePointerHeight(event);
        }}
        onPointerMove={updatePointerHeight}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        onLostPointerCapture={() => {
          draggingRef.current = false;
        }}
      >
        <canvas ref={canvasRef} className="wg-canvas" aria-hidden="true" />

        {!completed && (
          <div className={`wg-align-chip${isAligned ? " wg-align-chip--ready" : ""}`} aria-hidden="true">
            {isAligned
              ? "مظبوط ✓ اعبر الحلقة!"
              : diff < 0
                ? "ارفع الطائرة ↑"
                : "اخفض الطائرة ↓"}
          </div>
        )}

        {!completed && gateIndex === 0 && misses === 0 && (
          <div className="wg-gesture-tip" aria-hidden="true">
            اسحب الشاشة فوق وتحت واجمع النجوم ★
          </div>
        )}

        {completed && (
          <div className="wg-victory" role="dialog" aria-label="نتيجة تحدي الطائرة">
            <h3>أحسنت يا أدهم!</h3>
            <p>عدّيت ممر الرياح وحلّقت فوق السحاب بسلام!</p>
            <div className="wg-victory-stats">
              <div className="wg-victory-stat">
                <span>الحلقات</span>
                <strong>
                  {targets.length}/{targets.length}
                </strong>
              </div>
              <div className="wg-victory-stat">
                <span>النجوم</span>
                <strong>
                  ★ {starsCollected}/{totalPossibleStars}
                </strong>
              </div>
              <div className="wg-victory-stat">
                <span>الدقة</span>
                <strong>{accuracyPct}%</strong>
              </div>
              <div className="wg-victory-stat">
                <span>النقاط</span>
                <strong>{score}</strong>
              </div>
            </div>
            <div className="wg-victory-actions">
              <button type="button" className="wg-btn" onClick={restart}>
                ↻ العب تاني
              </button>
              <button type="button" className="wg-btn wg-btn--next" onClick={onComplete}>
                تابع إلى ورشة الضوء ←
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="wg-controls" role="group" aria-label="التحكم بالطائرة الشراعية">
        <button
          type="button"
          className="wg-btn"
          aria-label="ارفع الطائرة"
          disabled={completed || height <= 12}
          onClick={() => nudgeHeight(-11)}
        >
          ▲
        </button>
        <button
          type="button"
          className={`wg-btn ${isAligned ? "wg-btn--ready" : "wg-btn--pass"}`}
          disabled={completed}
          onClick={triggerBoostOrPass}
        >
          {completed ? "وصلت للمنصة" : isAligned ? "اعبر الحلقة ✓" : "اندفاع هواء"}
        </button>
        <button
          type="button"
          className="wg-btn"
          aria-label="اخفض الطائرة"
          disabled={completed || height >= 88}
          onClick={() => nudgeHeight(11)}
        >
          ▼
        </button>
      </div>

      <div className="wg-feedback">
        <span className={isGoodFeedback ? "wg-feedback--good" : undefined} aria-live="polite">
          {message}
        </span>
        {!completed && (
          <span className="wg-height-readout">
            {Math.round(height)}٪ / {activeTarget}٪
          </span>
        )}
      </div>
    </section>
  );
}
