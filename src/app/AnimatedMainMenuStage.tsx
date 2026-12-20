import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import BackflipRig, { applyPoseToRig, BACKFLIP_FRAMES, createEmptyRigHandle } from "./BackflipRig";
import {
  BACKFLIP_DURATION_MS,
  RIG_HIP_X,
  RIG_HIP_Y,
  RIG_NATIVE_HEIGHT,
  RIG_NATIVE_WIDTH,
  solveBackflipPose,
} from "./backflipPhysics";
import "./animated-main-menu.css";

export const MAIN_MENU_ARTWORK = "/assets/aistudio/1797706104070_e682744d.jpg";
export const MAIN_MENU_BG_CLEAN = "/assets/aistudio/lab_menu_bg_clean.jpg";

export const ADHAM_TURNTABLE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;
export const ADHAM_TURNTABLE_FRAMES = ADHAM_TURNTABLE_ANGLES.map(
  (angle) => `/assets/aistudio/turntable/adham_${String(angle).padStart(3, "0")}.png`,
);

function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestAngleDiff(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

function getTurnWeights(deg: number): number[] {
  const norm = normalizeAngle(deg);
  const step = 45;
  const exactIndex = norm / step;
  const idxA = Math.floor(exactIndex) % 8;
  const idxB = (idxA + 1) % 8;
  const frac = exactIndex - Math.floor(exactIndex);
  const weightB = 0.5 - 0.5 * Math.cos(frac * Math.PI);
  const weights = [0, 0, 0, 0, 0, 0, 0, 0];
  weights[idxA] = 1 - weightB;
  weights[idxB] = weightB;
  return weights;
}

type Props = {
  language: "ar" | "en";
  hasCheckpoint: boolean;
  soundEnabled: boolean;
  fullscreen: boolean;
  vaultEnabled: boolean;
  logicEnabled: boolean;
  galleryEnabled: boolean;
  playLabel: string;
  visualVaultLabel: string;
  logicCoreLabel: string;
  colorForgeLabel: string;
  galleryLabel: string;
  homeLabel: string;
  labLabel: string;
  inventoryLabel: string;
  storeLabel: string;
  achievementsLabel: string;
  comingSoonLabel: string;
  achievementSummary?: string;
  onPlay: () => void;
  onVisualVault?: () => void;
  onColorForge: () => void;
  onLogicCore?: () => void;
  onGallery: () => void;
  onLab: () => void;
  onInventory: () => void;
  onStore: () => void;
  onAchievements?: () => void;
  onOpenChapters: () => void;
  onToggleLanguage: () => void;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
};

type ParallaxEntry = {
  ref: { current: SVGGElement | null };
  depth: number;
};

export default function AnimatedMainMenuStage({
  language,
  hasCheckpoint,
  soundEnabled,
  fullscreen,
  vaultEnabled,
  logicEnabled,
  galleryEnabled,
  playLabel,
  visualVaultLabel,
  logicCoreLabel,
  colorForgeLabel,
  galleryLabel,
  homeLabel,
  labLabel,
  inventoryLabel,
  storeLabel,
  achievementsLabel,
  comingSoonLabel,
  achievementSummary,
  onPlay,
  onVisualVault,
  onColorForge,
  onLogicCore,
  onGallery,
  onLab,
  onInventory,
  onStore,
  onAchievements,
  onOpenChapters,
  onToggleLanguage,
  onToggleFullscreen,
  onToggleSound,
}: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const [bgCleanFailed, setBgCleanFailed] = useState(false);
  const [toast, setToast] = useState("");
  const [turnAngle, setTurnAngle] = useState(0);
  const [isDraggingChar, setIsDraggingChar] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [jumpSide, setJumpSide] = useState<"left" | "right">("left");

  const stageRef = useRef<HTMLDivElement>(null);
  const bgLayerRef = useRef<SVGGElement>(null);
  const portalLayerRef = useRef<SVGGElement>(null);
  const droneLayerRef = useRef<SVGGElement>(null);
  const droneMotionRef = useRef<SVGGElement>(null);
  const droneGlowRef = useRef<SVGEllipseElement>(null);
  const droneEyeRef = useRef<SVGCircleElement>(null);
  const droneScanRef = useRef<SVGPolygonElement>(null);
  const charLayerRef = useRef<SVGGElement>(null);
  const eyeLidLRef = useRef<SVGGElement>(null);
  const eyeLidRRef = useRef<SVGGElement>(null);
  const eyeLashLRef = useRef<SVGPathElement>(null);
  const eyeLashRRef = useRef<SVGPathElement>(null);
  const shadowRef = useRef<SVGGElement>(null);
  const shockwaveRef = useRef<SVGEllipseElement>(null);
  const castShadowRef = useRef<SVGEllipseElement>(null);
  const lightCyanRef = useRef<SVGGElement>(null);
  const lightPurpleRef = useRef<SVGGElement>(null);
  const floorBounceCyanRef = useRef<SVGEllipseElement>(null);
  const floorBouncePurpleRef = useRef<SVGEllipseElement>(null);
  const pedestalShadowsRef = useRef<SVGGElement>(null);
  const buttonSheenRefs = useRef<(SVGRectElement | null)[]>([null, null, null, null, null]);
  const moteRefs = useRef<(SVGCircleElement | null)[]>([null, null, null, null]);
  const mainRigRef = useRef(createEmptyRigHandle());
  const arcTrailRef = useRef<SVGPathElement>(null);
  const titleLayerRef = useRef<SVGGElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const jumpHeightRef = useRef(0);
  const jumpHipXRef = useRef(0);
  const rippleIdRef = useRef(0);
  const rippleTimersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const [ripples, setRipples] = useState<Array<{ id: number; cx: number; cy: number; color: string }>>([]);

  const dragActiveRef = useRef(false);
  const dragPointerIdRef = useRef<number | null>(null);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const dragStartAngleRef = useRef(0);
  const dragStartTimeRef = useRef(0);
  const gestureModeRef = useRef<"pending" | "rotate" | "jump">("pending");
  const jumpTriggeredRef = useRef(false);
  const lastPointerHandledAtRef = useRef(0);
  const jumpTimerRef = useRef<number | null>(null);
  const jumpOriginAngleRef = useRef(0);
  const [jumpOriginFrame, setJumpOriginFrame] = useState<string>(ADHAM_TURNTABLE_FRAMES[0]);
  const jumpRafRef = useRef<number | null>(null);
  const isJumpingRef = useRef(false);
  const lastDragXRef = useRef(0);
  const lastDragTimeRef = useRef(0);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const snapTargetRef = useRef<number | null>(null);
  const spinRafRef = useRef<number | null>(null);

  const isAr = language === "ar";
  const direction = isAr ? "rtl" : "ltr";

  useEffect(() => {
    if (typeof window === "undefined") return;
    for (const url of [...ADHAM_TURNTABLE_FRAMES, ...BACKFLIP_FRAMES]) {
      const preload = new Image();
      preload.src = url;
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const layers: ParallaxEntry[] = [
      { ref: bgLayerRef, depth: 0.02 },
      { ref: titleLayerRef, depth: 0.03 },
      { ref: charLayerRef, depth: 0.04 },
      { ref: portalLayerRef, depth: 0.06 },
      { ref: droneLayerRef, depth: 0.09 },
    ];

    let rafId = 0;
    const tick = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.09;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.09;
      for (const layer of layers) {
        const el = layer.ref.current;
        if (!el) continue;
        const scale = layer.depth * 180;
        const tx = (currentRef.current.x * scale).toFixed(2);
        const ty = (currentRef.current.y * scale).toFixed(2);
        el.style.translate = `${tx}px ${ty}px`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Always-on ambient motion loop for the hovering robot/drone and Adham's eye blinks
  // (runs via rAF SVG transforms so CSS reduced-motion/battery-saver rules cannot freeze it).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;
    const startMs = performance.now();

    const computeBlink = (sec: number): number => {
      const cycle = 3.4;
      const t = sec % cycle;
      const blinkWindow = (start: number, dur: number): number => {
        if (t < start || t > start + dur) return 0;
        const p = (t - start) / dur;
        // Fast close (0..0.42), tiny hold (0.42..0.52), smooth open (0.52..1)
        if (p < 0.42) return Math.sin((p / 0.42) * (Math.PI / 2));
        if (p < 0.52) return 1;
        return Math.cos(((p - 0.52) / 0.48) * (Math.PI / 2));
      };
      const primary = blinkWindow(1.15, 0.21);
      // Every second cycle performs a lively quick double-blink
      const isDoubleCycle = Math.floor(sec / cycle) % 2 === 1;
      const secondary = isDoubleCycle ? blinkWindow(1.48, 0.19) : 0;
      return Math.max(primary, secondary);
    };

    const tick = (now: number) => {
      const sec = (now - startMs) / 1000;

      // 1. Continuous figure-8 hovering flight + tilt for the lab robot/drone
      if (droneMotionRef.current) {
        const dx = Math.sin(sec * 1.35) * 9.5;
        const dy = Math.sin(sec * 2.25) * 13.5 + Math.cos(sec * 0.9) * 3.0;
        const rot = Math.sin(sec * 1.35 + 0.5) * 4.4;
        droneMotionRef.current.setAttribute(
          "transform",
          `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} 940 812)`,
        );
      }
      if (droneGlowRef.current) {
        const pulse = 0.5 + 0.5 * Math.sin(sec * 6.5);
        droneGlowRef.current.setAttribute("rx", (15 + pulse * 6).toFixed(1));
        droneGlowRef.current.setAttribute("ry", (8 + pulse * 4).toFixed(1));
        droneGlowRef.current.setAttribute("opacity", (0.58 + pulse * 0.38).toFixed(2));
      }
      if (droneEyeRef.current) {
        const eyePulse = 0.5 + 0.5 * Math.sin(sec * 3.4);
        droneEyeRef.current.setAttribute("r", (12 + eyePulse * 5).toFixed(1));
        droneEyeRef.current.setAttribute("opacity", (0.3 + eyePulse * 0.48).toFixed(2));
      }
      if (droneScanRef.current) {
        const scanTilt = Math.sin(sec * 1.8) * 6.5;
        const scanOpacity = 0.12 + 0.08 * (0.5 + 0.5 * Math.sin(sec * 3.1));
        droneScanRef.current.setAttribute("transform", `rotate(${scanTilt.toFixed(2)} 939 812)`);
        droneScanRef.current.setAttribute("opacity", scanOpacity.toFixed(2));
      }

      // 2. Smooth natural eye-blink on front-facing Adham
      const blink = computeBlink(sec);
      if (eyeLidLRef.current) {
        eyeLidLRef.current.setAttribute(
          "transform",
          `translate(486 713) scale(1 ${blink.toFixed(3)}) translate(-486 -713)`,
        );
        eyeLidLRef.current.setAttribute("opacity", (blink > 0.02 ? 1 : 0).toFixed(2));
      }
      if (eyeLidRRef.current) {
        eyeLidRRef.current.setAttribute(
          "transform",
          `translate(579 713) scale(1 ${blink.toFixed(3)}) translate(-579 -713)`,
        );
        eyeLidRRef.current.setAttribute("opacity", (blink > 0.02 ? 1 : 0).toFixed(2));
      }
      if (eyeLashLRef.current) {
        const lashY = blink * 24;
        eyeLashLRef.current.setAttribute("transform", `translate(0 ${lashY.toFixed(2)})`);
        eyeLashLRef.current.setAttribute("opacity", (Math.min(1, blink * 1.3)).toFixed(2));
      }
      if (eyeLashRRef.current) {
        const lashY = blink * 24;
        eyeLashRRef.current.setAttribute("transform", `translate(0 ${lashY.toFixed(2)})`);
        eyeLashRRef.current.setAttribute("opacity", (Math.min(1, blink * 1.3)).toFixed(2));
      }

      // 3. Sweeping volumetric ceiling lights + synchronized cast shadows (pure GPU transform/opacity — zero polygon thrashing)
      const lightX = Math.sin(sec * 0.52); // -1 (left) -> +1 (right)
      const lightCyanShift = lightX * 145;
      const lightPurpleShift = Math.sin(sec * 0.44 + 1.9) * 135;
      if (lightCyanRef.current) {
        lightCyanRef.current.setAttribute(
          "transform",
          `translate(${lightCyanShift.toFixed(1)} 0) rotate(${(lightX * 4.2).toFixed(2)} 380 0)`,
        );
        lightCyanRef.current.setAttribute("opacity", (0.24 + 0.09 * (0.5 + 0.5 * Math.sin(sec * 1.25))).toFixed(2));
      }
      if (lightPurpleRef.current) {
        const pNorm = Math.sin(sec * 0.44 + 1.9);
        lightPurpleRef.current.setAttribute(
          "transform",
          `translate(${lightPurpleShift.toFixed(1)} 0) rotate(${(pNorm * 3.8).toFixed(2)} 710 0)`,
        );
        lightPurpleRef.current.setAttribute("opacity", (0.21 + 0.09 * (0.5 + 0.5 * Math.cos(sec * 1.05))).toFixed(2));
      }
      if (floorBounceCyanRef.current) {
        const b = 0.5 + 0.5 * Math.sin(sec * 1.6);
        floorBounceCyanRef.current.setAttribute("transform", `translate(${(lightX * 65).toFixed(1)} 0)`);
        floorBounceCyanRef.current.setAttribute("opacity", (0.22 + b * 0.14).toFixed(2));
      }
      if (floorBouncePurpleRef.current) {
        const b = 0.5 + 0.5 * Math.cos(sec * 1.35);
        floorBouncePurpleRef.current.setAttribute("transform", `translate(${(-lightX * 85).toFixed(1)} 0)`);
        floorBouncePurpleRef.current.setAttribute("opacity", (0.24 + b * 0.14).toFixed(2));
      }

      // Dynamic cast shadow moves opposite the sweeping overhead light and reacts to backflip height (pure transform)
      const h = jumpHeightRef.current;
      const rigScale = 903 / 640;
      if (castShadowRef.current) {
        const tx = jumpHipXRef.current * rigScale - lightX * 78;
        const sx = (0.95 + Math.abs(lightX) * 0.22) * (1 - 0.54 * h);
        const sy = 1 - 0.52 * h;
        const opacity = (0.42 + 0.14 * Math.abs(lightX)) * (1 - 0.72 * h);
        castShadowRef.current.setAttribute(
          "transform",
          `translate(${(540 + tx).toFixed(1)} 1718) scale(${Math.max(0.2, sx).toFixed(3)} ${Math.max(0.2, sy).toFixed(3)})`,
        );
        castShadowRef.current.setAttribute("opacity", opacity.toFixed(2));
      }
      if (pedestalShadowsRef.current) {
        const sx = (-lightX * 16).toFixed(1);
        pedestalShadowsRef.current.setAttribute("transform", `translate(${sx} 0)`);
        pedestalShadowsRef.current.setAttribute("opacity", (0.68 + 0.18 * Math.abs(lightX)).toFixed(2));
      }

      // 4. Diagonal glass sheen gliding across interactive buttons in phase with the lab light
      const sheenTargets: ReadonlyArray<{ startX: number; span: number; cy: number; period: number; offset: number }> = [
        { startX: -40, span: 440, cy: 1373, period: 5.2, offset: 0.0 },
        { startX: 685, span: 440, cy: 1373, period: 5.2, offset: 1.3 },
        { startX: -40, span: 440, cy: 1635, period: 5.2, offset: 2.6 },
        { startX: 685, span: 440, cy: 1635, period: 5.2, offset: 3.9 },
        { startX: 190, span: 700, cy: 1494, period: 4.1, offset: 0.7 },
      ];
      for (let i = 0; i < sheenTargets.length; i += 1) {
        const el = buttonSheenRefs.current[i];
        if (!el) continue;
        const cfg = sheenTargets[i];
        const phase = ((sec + cfg.offset) % cfg.period) / cfg.period;
        const sweep = phase < 0.36 ? phase / 0.36 : -1;
        if (sweep < 0) {
          el.setAttribute("opacity", "0");
        } else {
          const x = cfg.startX + sweep * cfg.span;
          const alpha = Math.sin(sweep * Math.PI) * (i === 4 ? 0.48 : 0.36);
          el.setAttribute("transform", `translate(${x.toFixed(1)} ${cfg.cy}) skewX(-22)`);
          el.setAttribute("opacity", alpha.toFixed(2));
        }
      }

      // 5. Drifting hologram dust motes (also immune to reduced-motion freeze)
      const motesBase: ReadonlyArray<{ x: number; y: number; speed: number; phase: number }> = [
        { x: 220, y: 860, speed: 0.14, phase: 0.0 },
        { x: 840, y: 980, speed: 0.11, phase: 0.28 },
        { x: 340, y: 1120, speed: 0.13, phase: 0.56 },
        { x: 760, y: 640, speed: 0.16, phase: 0.81 },
      ];
      for (let i = 0; i < motesBase.length; i += 1) {
        const mote = moteRefs.current[i];
        if (!mote) continue;
        const cfg = motesBase[i];
        const p = (sec * cfg.speed + cfg.phase) % 1;
        const my = cfg.y + 30 - p * 175;
        const mx = cfg.x + Math.sin(sec * 1.4 + i * 2.1) * 18;
        const alpha = Math.sin(p * Math.PI) * 0.78;
        mote.setAttribute("cx", mx.toFixed(1));
        mote.setAttribute("cy", my.toFixed(1));
        mote.setAttribute("opacity", alpha.toFixed(2));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Apply pose 0 synchronously when BackflipRig mounts so frame 0 never flashes upright before crouch.
  useLayoutEffect(() => {
    if (!isJumping) return;
    const pose0 = solveBackflipPose(0, jumpSide === "right");
    applyPoseToRig(mainRigRef.current, pose0, jumpSide === "right");
    if (arcTrailRef.current) {
      arcTrailRef.current.setAttribute("opacity", "0");
    }
  }, [isJumping, jumpSide]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (spinRafRef.current !== null) {
        window.cancelAnimationFrame(spinRafRef.current);
      }
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
      if (jumpRafRef.current !== null) {
        window.cancelAnimationFrame(jumpRafRef.current);
      }
      for (const timerId of rippleTimersRef.current) {
        window.clearTimeout(timerId);
      }
      rippleTimersRef.current = [];
    };
  }, []);

  const stopSpinLoop = () => {
    if (spinRafRef.current !== null) {
      window.cancelAnimationFrame(spinRafRef.current);
      spinRafRef.current = null;
    }
  };

  const startSpinLoop = () => {
    if (typeof window === "undefined" || spinRafRef.current !== null) return;
    const step = () => {
      if (dragActiveRef.current) {
        spinRafRef.current = null;
        return;
      }

      if (snapTargetRef.current !== null) {
        const diff = snapTargetRef.current - angleRef.current;
        if (Math.abs(diff) < 0.25) {
          angleRef.current = normalizeAngle(snapTargetRef.current);
          snapTargetRef.current = null;
          setTurnAngle(angleRef.current);
          spinRafRef.current = null;
          return;
        }
        angleRef.current += diff * 0.22;
        setTurnAngle(normalizeAngle(angleRef.current));
        spinRafRef.current = window.requestAnimationFrame(step);
        return;
      }

      if (Math.abs(velocityRef.current) > 0.2) {
        angleRef.current = normalizeAngle(angleRef.current + velocityRef.current);
        velocityRef.current *= 0.89;
        setTurnAngle(angleRef.current);
        spinRafRef.current = window.requestAnimationFrame(step);
        return;
      }

      velocityRef.current = 0;
      const nearest = Math.round(angleRef.current / 45) * 45;
      snapTargetRef.current = nearest;
      spinRafRef.current = window.requestAnimationFrame(step);
    };
    spinRafRef.current = window.requestAnimationFrame(step);
  };

  const playJumpSfx = () => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.52);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
      osc.onended = () => {
        void ctx.close().catch(() => undefined);
      };
    } catch {
      /* Audio playback is optional in restricted browsers. */
    }
  };

  const finishJumpFlip = () => {
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }
    if (jumpRafRef.current !== null) {
      window.cancelAnimationFrame(jumpRafRef.current);
      jumpRafRef.current = null;
    }
    jumpHeightRef.current = 0;
    jumpHipXRef.current = 0;
    if (shadowRef.current) {
      shadowRef.current.setAttribute("transform", "translate(540 1715) scale(1 1)");
      shadowRef.current.setAttribute("opacity", "0.62");
    }
    if (shockwaveRef.current) {
      shockwaveRef.current.setAttribute("opacity", "0");
    }
    if (arcTrailRef.current) {
      arcTrailRef.current.setAttribute("opacity", "0");
    }
    if (!isJumpingRef.current) return;
    isJumpingRef.current = false;
    angleRef.current = normalizeAngle(jumpOriginAngleRef.current);
    setTurnAngle(angleRef.current);
    setIsJumping(false);
  };

  const triggerJumpFlip = () => {
    if (isJumpingRef.current) return;
    stopSpinLoop();
    velocityRef.current = 0;
    snapTargetRef.current = null;

    const originAngle = normalizeAngle(angleRef.current);
    jumpOriginAngleRef.current = originAngle;
    const nearestIdx = Math.round(originAngle / 45) % 8;
    setJumpOriginFrame(ADHAM_TURNTABLE_FRAMES[nearestIdx] ?? ADHAM_TURNTABLE_FRAMES[0]);
    // Flip strictly in side profile: left-facing (270°) matches the reference sequence,
    // unless Adham is already turned toward the right profile (45°–135°).
    const useRightProfile = originAngle >= 45 && originAngle <= 135;
    const profileAngle = useRightProfile ? 90 : 270;
    setJumpSide(useRightProfile ? "right" : "left");

    isJumpingRef.current = true;
    angleRef.current = profileAngle;
    setTurnAngle(profileAngle);
    setIsJumping(true);
    playJumpSfx();
    showToast(isAr ? "شقلبة خلفية 360°!" : "360° Backflip!");

    if (typeof window !== "undefined") {
      const startTime = performance.now();
      const totalMs = BACKFLIP_DURATION_MS;
      const rigScale = 903 / 640;

      const animateFlip = (now: number) => {
        if (!isJumpingRef.current) return;
        const elapsed = now - startTime;
        const p = Math.min(1, Math.max(0, elapsed / totalMs));

        const pose = solveBackflipPose(p, useRightProfile);
        applyPoseToRig(mainRigRef.current, pose, useRightProfile);

        // Draw a sleek curved glowing motion trail behind Adham's center of mass while airborne.
        if (arcTrailRef.current) {
          if (p >= 0.22 && p <= 0.84) {
            const hipPivotX = useRightProfile ? RIG_NATIVE_WIDTH - RIG_HIP_X : RIG_HIP_X;
            const samples = 8;
            const pts: string[] = [];
            for (let i = samples; i >= 0; i -= 1) {
              const ep = Math.max(0.21, p - i * 0.032);
              const ePose = solveBackflipPose(ep, useRightProfile);
              const px = hipPivotX + ePose.hipX * 0.82;
              const py = 486 - 255 * ePose.heightRatio;
              pts.push(`${i === samples ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
            }
            const trailAlpha = Math.sin(Math.min(1, (p - 0.22) / 0.62) * Math.PI) * 0.68;
            arcTrailRef.current.setAttribute("d", pts.join(" "));
            arcTrailRef.current.setAttribute("opacity", trailAlpha.toFixed(2));
          } else {
            arcTrailRef.current.setAttribute("opacity", "0");
          }
        }

        // Trigger ground landing shockwave ring strictly at touchdown (p >= 0.80) using pure GPU transform.
        if (shockwaveRef.current) {
          if (p >= 0.80 && p <= 0.99) {
            const sp = (p - 0.80) / 0.19;
            const eased = 1 - (1 - sp) * (1 - sp);
            const sx = 0.8 + eased * 1.35;
            const sy = 0.8 + eased * 1.15;
            const cx = 540 + pose.hipX * rigScale;
            shockwaveRef.current.setAttribute("transform", `translate(${cx.toFixed(1)} 1715) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
            shockwaveRef.current.setAttribute("stroke-width", (6 * (1 - eased) + 1.5).toFixed(1));
            shockwaveRef.current.setAttribute("opacity", ((1 - eased) * 0.88).toFixed(2));
          } else {
            shockwaveRef.current.setAttribute("opacity", "0");
          }
        }

        // Sync dynamic ground contact shadow & cast shadow to real COM position and height via GPU transform.
        jumpHeightRef.current = pose.heightRatio;
        jumpHipXRef.current = pose.hipX;
        if (shadowRef.current) {
          const h = pose.heightRatio;
          const cx = 540 + pose.hipX * rigScale;
          const sx = Math.max(0.28, 1 - 0.56 * h);
          const sy = Math.max(0.28, 1 - 0.54 * h);
          shadowRef.current.setAttribute("transform", `translate(${cx.toFixed(1)} 1715) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
          shadowRef.current.setAttribute("opacity", (0.62 * (1 - 0.72 * h)).toFixed(2));
        }

        if (elapsed >= totalMs) {
          finishJumpFlip();
          return;
        }
        jumpRafRef.current = window.requestAnimationFrame(animateFlip);
      };
      jumpRafRef.current = window.requestAnimationFrame(animateFlip);
    }

    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
    }
    jumpTimerRef.current = window.setTimeout(finishJumpFlip, BACKFLIP_DURATION_MS + 140);
  };

  const isLightUpwardFlick = (totalDx: number, totalDy: number, elapsedMs: number) => {
    if (totalDy <= -12 && Math.abs(totalDy) >= Math.abs(totalDx) * 0.7) {
      return true;
    }
    return totalDy <= -8 && elapsedMs <= 260 && Math.abs(totalDy) >= Math.abs(totalDx) * 0.6;
  };

  const resetCharDrag = () => {
    dragActiveRef.current = false;
    dragPointerIdRef.current = null;
    gestureModeRef.current = "pending";
    setIsDraggingChar(false);
  };

  const launchJumpFromPointer = (target: SVGRectElement, pointerId: number) => {
    lastPointerHandledAtRef.current = performance.now();
    jumpTriggeredRef.current = true;
    gestureModeRef.current = "jump";
    dragActiveRef.current = false;
    dragPointerIdRef.current = null;
    setIsDraggingChar(false);
    angleRef.current = normalizeAngle(dragStartAngleRef.current);
    setTurnAngle(angleRef.current);
    try {
      if (target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }
    } catch {
      /* Ignore release errors. */
    }
    triggerJumpFlip();
  };

  const handleCharPointerDown = (event: PointerEvent<SVGRectElement>) => {
    event.stopPropagation();
    if (isJumpingRef.current) return;
    stopSpinLoop();
    const now = performance.now();
    dragActiveRef.current = true;
    dragPointerIdRef.current = event.pointerId;
    dragStartXRef.current = event.clientX;
    dragStartYRef.current = event.clientY;
    dragStartAngleRef.current = angleRef.current;
    dragStartTimeRef.current = now;
    gestureModeRef.current = "pending";
    jumpTriggeredRef.current = false;
    lastDragXRef.current = event.clientX;
    lastDragTimeRef.current = now;
    velocityRef.current = 0;
    snapTargetRef.current = null;
    setIsDraggingChar(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer capture is optional in headless environments. */
    }
  };

  const handleCharPointerMove = (event: PointerEvent<SVGRectElement>) => {
    if (!dragActiveRef.current || dragPointerIdRef.current !== event.pointerId) return;
    event.stopPropagation();
    const now = performance.now();
    const totalDx = event.clientX - dragStartXRef.current;
    const totalDy = event.clientY - dragStartYRef.current;
    const elapsedMs = now - dragStartTimeRef.current;

    if (!jumpTriggeredRef.current && gestureModeRef.current === "pending") {
      if (isLightUpwardFlick(totalDx, totalDy, elapsedMs)) {
        launchJumpFromPointer(event.currentTarget, event.pointerId);
        return;
      }
      if (Math.abs(totalDx) >= 16 && Math.abs(totalDx) > Math.abs(totalDy) * 1.25) {
        gestureModeRef.current = "rotate";
        lastDragXRef.current = event.clientX;
        lastDragTimeRef.current = now;
      } else {
        return;
      }
    }

    if (gestureModeRef.current !== "rotate") return;

    const dx = event.clientX - lastDragXRef.current;
    const dt = Math.max(8, now - lastDragTimeRef.current);
    lastDragXRef.current = event.clientX;
    lastDragTimeRef.current = now;

    const deltaDeg = dx * 0.85;
    angleRef.current = normalizeAngle(angleRef.current + deltaDeg);
    velocityRef.current = Math.max(-18, Math.min(18, (deltaDeg / dt) * 16));
    setTurnAngle(angleRef.current);
  };

  const endCharDrag = (event: PointerEvent<SVGRectElement>) => {
    if (!dragActiveRef.current || dragPointerIdRef.current !== event.pointerId) return;
    lastPointerHandledAtRef.current = performance.now();
    const totalDx = event.clientX - dragStartXRef.current;
    const totalDy = event.clientY - dragStartYRef.current;
    const elapsedMs = performance.now() - dragStartTimeRef.current;
    const wasPending = gestureModeRef.current === "pending";

    const moveDist = Math.hypot(totalDx, totalDy);
    const isTap = moveDist < 24 && elapsedMs <= 650;

    if (wasPending && !jumpTriggeredRef.current && (isTap || isLightUpwardFlick(totalDx, totalDy, elapsedMs))) {
      launchJumpFromPointer(event.currentTarget, event.pointerId);
      return;
    }

    resetCharDrag();
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* Ignore release errors. */
    }
    if (!jumpTriggeredRef.current) {
      startSpinLoop();
    }
  };

  const handleCharClick = () => {
    if (isJumpingRef.current) return;
    // Only act as a fallback when pointerup didn't already handle this interaction.
    if (performance.now() - lastPointerHandledAtRef.current < 350) return;
    if (gestureModeRef.current === "rotate") return;
    resetCharDrag();
    triggerJumpFlip();
  };

  const rotateByStep = (delta: number) => {
    if (isJumpingRef.current) return;
    stopSpinLoop();
    velocityRef.current = 0;
    const currentNearest = Math.round(angleRef.current / 45) * 45;
    snapTargetRef.current = currentNearest + delta;
    startSpinLoop();
  };

  const resetCharacterFront = () => {
    if (isJumpingRef.current) return;
    stopSpinLoop();
    velocityRef.current = 0;
    const norm = normalizeAngle(angleRef.current);
    snapTargetRef.current = norm > 180 ? 360 : 0;
    startSpinLoop();
  };

  const handleCharKeyDown = (event: KeyboardEvent<SVGRectElement>) => {
    if (event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      triggerJumpFlip();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      rotateByStep(45);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      rotateByStep(-45);
    } else if (event.key === "Home" || event.key === "r" || event.key === "R") {
      event.preventDefault();
      resetCharacterFront();
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
      toastTimerRef.current = null;
    }, 1500);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragActiveRef.current) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    targetRef.current.x = Math.max(-1, Math.min(1, nx));
    targetRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
  };

  const spawnRipple = (cx: number, cy: number, color: string) => {
    const id = rippleIdRef.current + 1;
    rippleIdRef.current = id;
    setRipples((prev) => [...prev.slice(-3), { id, cx, cy, color }]);
    if (typeof window !== "undefined") {
      const timerId = window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
        rippleTimersRef.current = rippleTimersRef.current.filter((t) => t !== timerId);
      }, 620);
      rippleTimersRef.current.push(timerId);
    }
  };

  const triggerZone = (label: string, callback?: () => void, ripple?: { cx: number; cy: number; color: string }) => () => {
    if (ripple) spawnRipple(ripple.cx, ripple.cy, ripple.color);
    showToast(isAr ? `فتح: ${label}` : `Opening: ${label}`);
    callback?.();
  };

  const activateOnKey = (fn?: () => void, disabled?: boolean) => (event: KeyboardEvent<SVGGElement>) => {
    if (disabled || !fn) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fn();
    }
  };

  const frameWeights = getTurnWeights(turnAngle);
  const roundedAngle = Math.round(normalizeAngle(turnAngle)) % 360;
  const frontDist = Math.min(roundedAngle, 360 - roundedAngle);
  const showFrontEyes = frontDist <= 14;
  const shadowScaleX = 0.78 + 0.22 * Math.abs(Math.cos((roundedAngle * Math.PI) / 180));

  return (
    <section
      className="amm-shell"
      aria-label={isAr ? "المعمل الرئيسي لأدهم" : "Adham main lab"}
      dir={direction}
      data-language={language}
      data-view="animated-9x16"
    >
      <div className="amm-controls">
        <div className="amm-controls__group">
          <button
            type="button"
            className="amm-ctrl-btn"
            onClick={onOpenChapters}
          >
            {isAr ? "الفصول" : "Chapters"}
          </button>
        </div>

        <div className="amm-controls__group">
          <button
            type="button"
            className="amm-ctrl-btn amm-ctrl-btn--icon"
            onClick={onToggleLanguage}
            aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
            title={isAr ? "English" : "العربية"}
          >
            {isAr ? "EN" : "ع"}
          </button>
          <button
            type="button"
            className="amm-ctrl-btn amm-ctrl-btn--icon"
            onClick={onToggleFullscreen}
            aria-pressed={fullscreen}
            aria-label={
              fullscreen
                ? isAr
                  ? "الخروج من ملء الشاشة"
                  : "Exit fullscreen"
                : isAr
                  ? "ملء الشاشة"
                  : "Fullscreen"
            }
          >
            {fullscreen ? "↙" : "⛶"}
          </button>
          <button
            type="button"
            className="amm-ctrl-btn amm-ctrl-btn--icon"
            data-sound-toggle
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={
              soundEnabled
                ? isAr
                  ? "إيقاف الصوت"
                  : "Mute sound"
                : isAr
                  ? "تشغيل الصوت"
                  : "Enable sound"
            }
          >
            {soundEnabled ? "◖" : "◌"}
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        id="stage"
        className="amm-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {imageFailed ? (
          <div className="amm-stage__fallback" role="img" aria-label="ADHAM LAB 11 Main Menu">
            <strong>ADHAM LAB 11</strong>
            <small>{isAr ? "اضغط ابدأ المغامرة للمتابعة" : "Tap PLAY to continue"}</small>
          </div>
        ) : (
          <svg
            className="amm-svg"
            viewBox="0 0 1080 1920"
            role="group"
            aria-label={isAr ? "واجهة القائمة الرئيسية المتحركة لمعمل أدهم 11" : "Animated ADHAM LAB 11 main menu"}
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <clipPath id="clip-top-bar">
                <rect x="0" y="0" width="1080" height="145" />
              </clipPath>
              <clipPath id="clip-title">
                <polygon points="150,155 930,155 910,555 170,555" />
              </clipPath>
              <clipPath id="clip-portal">
                <ellipse cx="155" cy="1045" rx="145" ry="225" />
              </clipPath>
              <clipPath id="clip-drone">
                <rect x="828" y="748" width="222" height="136" rx="28" />
              </clipPath>
              <clipPath id="clip-eye-socket-l">
                <ellipse cx="486" cy="728" rx="28" ry="18" />
              </clipPath>
              <clipPath id="clip-eye-socket-r">
                <ellipse cx="579" cy="728" rx="26" ry="18" />
              </clipPath>
              <clipPath id="clip-character">
                <rect x="85" y="495" width="910" height="1260" />
              </clipPath>
              <clipPath id="clip-play-btn">
                <polygon points="325,1414 755,1414 806,1494 755,1574 325,1574 274,1494" />
              </clipPath>
              <clipPath id="clip-bottom-nav">
                <rect x="0" y="1775" width="1080" height="145" />
              </clipPath>
              <filter id="ammNeonGlow" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="ammDepthShadow" x="-16%" y="-12%" width="132%" height="126%">
                <feDropShadow dx="0" dy="20" stdDeviation="18" floodColor="#020612" floodOpacity="0.68" />
              </filter>
              <radialGradient id="ammContactShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#020612" stopOpacity="0.72" />
                <stop offset="65%" stopColor="#04091a" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#04091a" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ammDroneBackdrop" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#141834" stopOpacity="0.96" />
                <stop offset="68%" stopColor="#191b38" stopOpacity="0.76" />
                <stop offset="100%" stopColor="#191b38" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ammDroneThruster" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#d8feff" stopOpacity="1" />
                <stop offset="45%" stopColor="#38e8ff" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#0891b2" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="ammDroneBeam" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#7ef9ff" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#7ef9ff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="ammEyelidL" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#A96846" />
                <stop offset="55%" stopColor="#C9845E" />
                <stop offset="100%" stopColor="#B5724F" />
              </linearGradient>
              <linearGradient id="ammEyelidR" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#BA7B59" />
                <stop offset="55%" stopColor="#DF9E78" />
                <stop offset="100%" stopColor="#CF8F6B" />
              </linearGradient>
              <linearGradient id="ammSpotCyan" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#7ef9ff" stopOpacity="0.65" />
                <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0891b2" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="ammSpotPurple" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#d8b4fe" stopOpacity="0.58" />
                <stop offset="48%" stopColor="#a855f7" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="ammFloorBounceCyan" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#7ef9ff" stopOpacity="0.55" />
                <stop offset="55%" stopColor="#06b6d4" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ammFloorBouncePurple" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#c084fc" stopOpacity="0.5" />
                <stop offset="55%" stopColor="#7e22ce" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="ammBtnSheen" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="50%" stopColor="#dffeff" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id="clip-btn-vault">
                <rect x="35" y="1278" width="285" height="190" rx="24" />
              </clipPath>
              <clipPath id="clip-btn-forge">
                <rect x="760" y="1278" width="285" height="190" rx="24" />
              </clipPath>
              <clipPath id="clip-btn-logic">
                <rect x="35" y="1530" width="285" height="210" rx="24" />
              </clipPath>
              <clipPath id="clip-btn-gallery">
                <rect x="760" y="1530" width="285" height="210" rx="24" />
              </clipPath>
            </defs>

            {/* 1. الخلفية النظيفة (بدون الشخصية الثابتة خلف الدوران) */}
            <g id="layer-bg" ref={bgLayerRef} className="amm-layer amm-layer--bg" data-depth="0.02">
              <image
                href={bgCleanFailed ? MAIN_MENU_ARTWORK : MAIN_MENU_BG_CLEAN}
                x="-18"
                y="-24"
                width="1116"
                height="1968"
                preserveAspectRatio="xMidYMid slice"
                opacity="0.96"
                onError={() => {
                  if (!bgCleanFailed) setBgCleanFailed(true);
                  else setImageFailed(true);
                }}
              />
            </g>

            {/* 1.5 إضاءة حجمية متحركة في الخلفية وانعكاسات أرضية (GPU transform بدون mix-blend-mode لتفادي أي تقطيع أثناء القفز) */}
            <g id="layer-ambient-lighting" style={{ pointerEvents: "none" }} aria-hidden="true">
              <g ref={lightCyanRef} opacity="0.24">
                <polygon points="260,0 490,0 740,1920 180,1920" fill="url(#ammSpotCyan)" />
              </g>
              <g ref={lightPurpleRef} opacity="0.21">
                <polygon points="620,0 850,0 920,1920 340,1920" fill="url(#ammSpotPurple)" />
              </g>
              <ellipse ref={floorBounceCyanRef} cx="265" cy="1470" rx="280" ry="155" fill="url(#ammFloorBounceCyan)" opacity="0.24" />
              <ellipse ref={floorBouncePurpleRef} cx="560" cy="1665" rx="320" ry="135" fill="url(#ammFloorBouncePurple)" opacity="0.26" />
            </g>

            {/* ذرات إضاءة هولوجرام للعمق (متحركة عبر rAF) */}
            <g id="layer-motes" style={{ pointerEvents: "none" }} aria-hidden="true">
              <circle ref={(el) => { moteRefs.current[0] = el; }} cx="220" cy="860" r="4.2" fill="#7ef9ff" opacity="0.65" />
              <circle ref={(el) => { moteRefs.current[1] = el; }} cx="840" cy="980" r="3.8" fill="#c084fc" opacity="0.58" />
              <circle ref={(el) => { moteRefs.current[2] = el; }} cx="340" cy="1120" r="3.4" fill="#fde047" opacity="0.52" />
              <circle ref={(el) => { moteRefs.current[3] = el; }} cx="760" cy="640" r="3.6" fill="#7ef9ff" opacity="0.62" />
            </g>

            {/* 2. البوابة الدوارة */}
            <g
              id="layer-portal"
              ref={portalLayerRef}
              className="amm-layer amm-layer--depth amm-anim-portal"
              data-depth="0.06"
              clipPath="url(#clip-portal)"
            >
              <image
                href={MAIN_MENU_ARTWORK}
                x="0"
                y="0"
                width="1080"
                height="1920"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>

            {/* 3. الطائرة المسيرة / الروبوت المساعد (حركة طيران مستمرة + إضاءة دفع ومسح) */}
            <g id="layer-drone" ref={droneLayerRef} className="amm-layer amm-layer--depth" data-depth="0.09">
              {/* تعتيم ناعم خلف الروبوت لإخفاء النسخة الثابتة في الخلفية */}
              <ellipse cx="940" cy="816" rx="116" ry="70" fill="url(#ammDroneBackdrop)" aria-hidden="true" />
              <g ref={droneMotionRef}>
                <polygon
                  ref={droneScanRef}
                  points="926,812 952,812 868,975 800,960"
                  fill="url(#ammDroneBeam)"
                  opacity="0.14"
                  style={{ pointerEvents: "none" }}
                  aria-hidden="true"
                />
                <g clipPath="url(#clip-drone)">
                  <image
                    href={MAIN_MENU_ARTWORK}
                    x="0"
                    y="0"
                    width="1080"
                    height="1920"
                    preserveAspectRatio="xMidYMid slice"
                  />
                </g>
                <ellipse
                  ref={droneGlowRef}
                  cx="942"
                  cy="852"
                  rx="16"
                  ry="9"
                  fill="url(#ammDroneThruster)"
                  opacity="0.82"
                  style={{ pointerEvents: "none" }}
                  aria-hidden="true"
                />
                <circle
                  ref={droneEyeRef}
                  cx="940"
                  cy="802"
                  r="13"
                  fill="none"
                  stroke="#7ef9ff"
                  strokeWidth="3.5"
                  opacity="0.54"
                  style={{ pointerEvents: "none" }}
                  aria-hidden="true"
                />
              </g>
            </g>

            {/* 4. الشعار والعنوان (خلف الشخصية حتى لا يُقصّ أدهم أثناء القفز 360°) */}
            <g
              id="layer-title"
              ref={titleLayerRef}
              className="amm-layer amm-layer--depth amm-anim-title"
              data-depth="0.03"
              clipPath="url(#clip-title)"
            >
              <image
                href={MAIN_MENU_ARTWORK}
                x="0"
                y="0"
                width="1080"
                height="1920"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>

            {/* حلقة منصة الدوران 360° */}
            <ellipse
              className={`amm-turntable-ring${isDraggingChar || isJumping ? " amm-turntable-ring--active" : ""}`}
              cx="540"
              cy="1712"
              rx="232"
              ry="42"
              aria-hidden="true"
            />
            <ellipse
              className="amm-turntable-ring-inner"
              cx="540"
              cy="1712"
              rx="192"
              ry="31"
              aria-hidden="true"
            />

            {/* ظل إلقاء ديناميكي يتحرك بعكس اتجاه الإضاءة العلوية */}
            <ellipse
              ref={castShadowRef}
              cx="0"
              cy="0"
              rx="220"
              ry="42"
              transform="translate(540 1718)"
              fill="url(#ammContactShadow)"
              opacity="0.44"
              style={{ pointerEvents: "none" }}
              aria-hidden="true"
            />

            {/* ظل تلامس أرضي ديناميكي يتكيف مع زاوية الدوران والقفز (بدون أنيميشن CSS متعارض أثناء القفز) */}
            <g ref={shadowRef} transform="translate(540 1715)" style={{ pointerEvents: "none" }} aria-hidden="true">
              <ellipse
                className={isJumping ? undefined : "amm-anim-char-shadow"}
                cx="0"
                cy="0"
                rx={Math.round(195 * shadowScaleX)}
                ry="36"
                fill="url(#ammContactShadow)"
              />
            </g>

            {/* موجة هبوط أرضية دقيقة تُفعَّل فقط لحظة ملامسة الأرض (p >= 0.80) */}
            <ellipse
              ref={shockwaveRef}
              cx="0"
              cy="0"
              rx="145"
              ry="26"
              transform="translate(540 1715)"
              fill="none"
              stroke="#7ef9ff"
              strokeWidth="6"
              opacity="0"
              style={{ pointerEvents: "none" }}
              aria-hidden="true"
            />

            {/* 5. الشخصية ثلاثية الأبعاد (دوران 360° + شقلبة خلفية 360° بدون تبديل فلتر/clipPath أثناء الطيران) */}
            <g
              id="layer-character"
              ref={charLayerRef}
              className={`amm-layer amm-anim-char${isJumping ? " amm-anim-char--jumping" : ""}`}
              data-depth="0.04"
              data-angle={roundedAngle}
              data-jumping={isJumping ? "true" : "false"}
            >
              {/* أثناء الشقلبة الخلفية: مجسم مفصلي جانبي واقعي + مسار قوس ضوئي ناعم */}
              {isJumping ? (
                <g transform="translate(88.5 504) scale(1.4109375)" aria-hidden="true">
                  <path
                    ref={arcTrailRef}
                    d=""
                    fill="none"
                    stroke="#7ef9ff"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0}
                    style={{ pointerEvents: "none" }}
                  />
                  <BackflipRig
                    idPrefix="amm-main-flip"
                    facingRight={jumpSide === "right"}
                    originFrameSrc={jumpOriginFrame}
                    handle={mainRigRef.current}
                  />
                </g>
              ) : (
                <g className="amm-layer--depth" clipPath="url(#clip-character)">
                  {ADHAM_TURNTABLE_FRAMES.map((frameSrc, idx) => {
                    const weight = frameWeights[idx] ?? 0;
                    return (
                      <image
                        key={frameSrc}
                        href={frameSrc}
                        x="88.5"
                        y="504"
                        width="903"
                        height="1242"
                        preserveAspectRatio="xMidYMid meet"
                        opacity={weight > 0.004 ? Number(weight.toFixed(3)) : 0}
                        style={{ pointerEvents: "none" }}
                      />
                    );
                  })}

                  {/* رمش العين الطبيعي المستمر على الواجهة الأمامية (0°) */}
                  {showFrontEyes && (
                    <g opacity={Math.max(0, 1 - frontDist / 14)} style={{ pointerEvents: "none" }} aria-hidden="true">
                      <g clipPath="url(#clip-eye-socket-l)">
                        <g ref={eyeLidLRef} opacity={0}>
                          <rect x="456" y="708" width="60" height="40" rx="14" fill="url(#ammEyelidL)" />
                        </g>
                        <path
                          ref={eyeLashLRef}
                          d="M 460 715 Q 486 724 512 715"
                          stroke="#2B1811"
                          strokeWidth="4.2"
                          strokeLinecap="round"
                          fill="none"
                          opacity={0}
                        />
                      </g>
                      <g clipPath="url(#clip-eye-socket-r)">
                        <g ref={eyeLidRRef} opacity={0}>
                          <rect x="551" y="708" width="56" height="40" rx="14" fill="url(#ammEyelidR)" />
                        </g>
                        <path
                          ref={eyeLashRRef}
                          d="M 555 715 Q 579 724 603 715"
                          stroke="#2B1811"
                          strokeWidth="4.2"
                          strokeLinecap="round"
                          fill="none"
                          opacity={0}
                        />
                      </g>
                    </g>
                  )}
                </g>
              )}

              {/* منطقة السحب للدوران 360° والقفز 360° (فوق زر PLAY لتجنب أي تداخل) */}
              <rect
                className={`amm-turntable-hitbox${isDraggingChar ? " amm-turntable-hitbox--dragging" : ""}`}
                x="265"
                y="505"
                width="550"
                height="895"
                rx="48"
                fill="transparent"
                role="slider"
                tabIndex={0}
                aria-label={
                  isAr
                    ? "انقر على أدهم للشقلبة الخلفية 360 درجة، أو اسحبه يميناً أو يساراً لتدويره"
                    : "Tap Adham to do a 360-degree backflip, or drag left or right to rotate"
                }
                aria-valuemin={0}
                aria-valuemax={360}
                aria-valuenow={roundedAngle}
                onPointerDown={handleCharPointerDown}
                onPointerMove={handleCharPointerMove}
                onPointerUp={endCharDrag}
                onPointerCancel={resetCharDrag}
                onLostPointerCapture={resetCharDrag}
                onClick={handleCharClick}
                onDoubleClick={resetCharacterFront}
                onKeyDown={handleCharKeyDown}
              />
            </g>

            {/* 6. أزرار القائمة الرئيسية (مناطق تفاعلية مفصولة مع عمق وظلال ولمعان متحرك) */}
            <g id="layer-button-shadows" ref={pedestalShadowsRef} style={{ pointerEvents: "none" }} aria-hidden="true">
              <ellipse cx="178" cy="1474" rx="142" ry="26" fill="url(#ammContactShadow)" opacity="0.62" />
              <ellipse cx="902" cy="1474" rx="142" ry="26" fill="url(#ammContactShadow)" opacity="0.62" />
              <ellipse cx="178" cy="1742" rx="144" ry="28" fill="url(#ammContactShadow)" opacity="0.64" />
              <ellipse cx="902" cy="1742" rx="144" ry="28" fill="url(#ammContactShadow)" opacity="0.64" />
              <ellipse cx="540" cy="1588" rx="268" ry="34" fill="url(#ammContactShadow)" opacity="0.72" />
            </g>

            <g id="layer-buttons">
              <g
                className="amm-btn-zone amm-btn-zone--vault"
                role="button"
                tabIndex={vaultEnabled ? 0 : -1}
                aria-disabled={!vaultEnabled}
                aria-label={
                  vaultEnabled
                    ? `${visualVaultLabel} — VISUAL VAULT`
                    : `${visualVaultLabel} — ${comingSoonLabel}`
                }
                data-action="VISUAL VAULT"
                onClick={vaultEnabled ? triggerZone(visualVaultLabel, onVisualVault, { cx: 178, cy: 1373, color: "#7ef9ff" }) : undefined}
                onKeyDown={activateOnKey(
                  vaultEnabled ? triggerZone(visualVaultLabel, onVisualVault, { cx: 178, cy: 1373, color: "#7ef9ff" }) : undefined,
                  !vaultEnabled,
                )}
              >
                <g clipPath="url(#clip-btn-vault)" style={{ pointerEvents: "none" }}>
                  <rect
                    ref={(el) => { buttonSheenRefs.current[0] = el; }}
                    x="-38"
                    y="-120"
                    width="76"
                    height="240"
                    fill="url(#ammBtnSheen)"
                    transform="translate(-40 1373) skewX(-22)"
                    opacity="0"
                  />
                </g>
                <rect
                  className="amm-btn-zone__surface"
                  x="35"
                  y="1278"
                  width="285"
                  height="190"
                  rx="24"
                  fill="transparent"
                  stroke="transparent"
                />
              </g>

              <g
                className="amm-btn-zone amm-btn-zone--forge"
                role="button"
                tabIndex={0}
                aria-label={`${colorForgeLabel} — COLOR FORGE`}
                data-action="COLOR FORGE"
                onClick={triggerZone(colorForgeLabel, onColorForge, { cx: 902, cy: 1373, color: "#ffc66b" })}
                onKeyDown={activateOnKey(triggerZone(colorForgeLabel, onColorForge, { cx: 902, cy: 1373, color: "#ffc66b" }))}
              >
                <g clipPath="url(#clip-btn-forge)" style={{ pointerEvents: "none" }}>
                  <rect
                    ref={(el) => { buttonSheenRefs.current[1] = el; }}
                    x="-38"
                    y="-120"
                    width="76"
                    height="240"
                    fill="url(#ammBtnSheen)"
                    transform="translate(685 1373) skewX(-22)"
                    opacity="0"
                  />
                </g>
                <rect
                  className="amm-btn-zone__surface"
                  x="760"
                  y="1278"
                  width="285"
                  height="190"
                  rx="24"
                  fill="transparent"
                  stroke="transparent"
                />
              </g>

              <g
                className="amm-btn-zone amm-btn-zone--logic"
                role="button"
                tabIndex={logicEnabled ? 0 : -1}
                aria-disabled={!logicEnabled}
                aria-label={
                  logicEnabled
                    ? `${logicCoreLabel} — LOGIC CORE`
                    : `${logicCoreLabel} — ${comingSoonLabel}`
                }
                data-action="LOGIC CORE"
                onClick={logicEnabled ? triggerZone(logicCoreLabel, onLogicCore, { cx: 178, cy: 1635, color: "#64dca9" }) : undefined}
                onKeyDown={activateOnKey(
                  logicEnabled ? triggerZone(logicCoreLabel, onLogicCore, { cx: 178, cy: 1635, color: "#64dca9" }) : undefined,
                  !logicEnabled,
                )}
              >
                <g clipPath="url(#clip-btn-logic)" style={{ pointerEvents: "none" }}>
                  <rect
                    ref={(el) => { buttonSheenRefs.current[2] = el; }}
                    x="-38"
                    y="-130"
                    width="76"
                    height="260"
                    fill="url(#ammBtnSheen)"
                    transform="translate(-40 1635) skewX(-22)"
                    opacity="0"
                  />
                </g>
                <rect
                  className="amm-btn-zone__surface"
                  x="35"
                  y="1530"
                  width="285"
                  height="210"
                  rx="24"
                  fill="transparent"
                  stroke="transparent"
                />
              </g>

              <g
                className="amm-btn-zone amm-btn-zone--gallery"
                role="button"
                tabIndex={0}
                aria-label={`${galleryLabel} — GALLERY`}
                data-action="GALLERY"
                onClick={triggerZone(galleryLabel, onGallery, { cx: 902, cy: 1635, color: "#c084fc" })}
                onKeyDown={activateOnKey(triggerZone(galleryLabel, onGallery, { cx: 902, cy: 1635, color: "#c084fc" }))}
              >
                <g clipPath="url(#clip-btn-gallery)" style={{ pointerEvents: "none" }}>
                  <rect
                    ref={(el) => { buttonSheenRefs.current[3] = el; }}
                    x="-38"
                    y="-130"
                    width="76"
                    height="260"
                    fill="url(#ammBtnSheen)"
                    transform="translate(685 1635) skewX(-22)"
                    opacity="0"
                  />
                </g>
                <rect
                  className="amm-btn-zone__surface"
                  x="760"
                  y="1530"
                  width="285"
                  height="210"
                  rx="24"
                  fill="transparent"
                  stroke="transparent"
                />
              </g>

              <g
                className="amm-btn-zone amm-btn-zone--play amm-anim-play"
                role="button"
                tabIndex={0}
                aria-label={playLabel}
                data-action="PLAY"
                onClick={triggerZone(playLabel, onPlay, { cx: 540, cy: 1494, color: "#7ef9ff" })}
                onKeyDown={activateOnKey(triggerZone(playLabel, onPlay, { cx: 540, cy: 1494, color: "#7ef9ff" }))}
              >
                <g clipPath="url(#clip-play-btn)">
                  <image
                    href={MAIN_MENU_ARTWORK}
                    x="0"
                    y="0"
                    width="1080"
                    height="1920"
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <rect
                    ref={(el) => { buttonSheenRefs.current[4] = el; }}
                    x="-58"
                    y="-110"
                    width="116"
                    height="220"
                    fill="url(#ammBtnSheen)"
                    transform="translate(190 1494) skewX(-22)"
                    opacity="0"
                    style={{ pointerEvents: "none" }}
                  />
                </g>
                <rect
                  className="amm-play-outline"
                  x="275"
                  y="1410"
                  width="530"
                  height="168"
                  rx="32"
                  filter="url(#ammNeonGlow)"
                />
              </g>

              {ripples.map((r) => (
                <circle
                  key={r.id}
                  className="amm-btn-ripple"
                  cx={r.cx}
                  cy={r.cy}
                  r="42"
                  stroke={r.color}
                  aria-hidden="true"
                />
              ))}
            </g>

            {/* 7. الشريط العلوي */}
            <g id="layer-top-bar" clipPath="url(#clip-top-bar)">
              <image
                href={MAIN_MENU_ARTWORK}
                x="0"
                y="0"
                width="1080"
                height="1920"
                preserveAspectRatio="xMidYMid slice"
              />
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={isAr ? "تبديل ملء الشاشة" : "Toggle fullscreen"}
                data-action="SETTINGS"
                onClick={triggerZone(isAr ? "ملء الشاشة" : "Fullscreen", onToggleFullscreen)}
                onKeyDown={activateOnKey(triggerZone(isAr ? "ملء الشاشة" : "Fullscreen", onToggleFullscreen))}
              >
                <rect className="amm-btn-zone__surface" x="798" y="20" width="84" height="84" rx="16" fill="transparent" stroke="transparent" />
              </g>
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={isAr ? "إشعارات الإنجازات" : "Achievement alerts"}
                data-action="NOTIFICATIONS"
                onClick={() => showToast(achievementSummary ?? (isAr ? "كل الأنظمة جاهزة يا أدهم!" : "All systems ready, Adham!"))}
                onKeyDown={activateOnKey(() =>
                  showToast(achievementSummary ?? (isAr ? "كل الأنظمة جاهزة يا أدهم!" : "All systems ready, Adham!")),
                )}
              >
                <rect className="amm-btn-zone__surface" x="886" y="20" width="84" height="84" rx="16" fill="transparent" stroke="transparent" />
              </g>
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={isAr ? "فتح فصول المغامرة" : "Open adventure chapters"}
                data-action="CHAPTERS"
                onClick={triggerZone(isAr ? "الفصول" : "Chapters", onOpenChapters)}
                onKeyDown={activateOnKey(triggerZone(isAr ? "الفصول" : "Chapters", onOpenChapters))}
              >
                <rect className="amm-btn-zone__surface" x="974" y="20" width="84" height="84" rx="16" fill="transparent" stroke="transparent" />
              </g>
            </g>

            {/* 8. الشريط السفلي */}
            <g id="layer-bottom-nav" clipPath="url(#clip-bottom-nav)">
              <image
                href={MAIN_MENU_ARTWORK}
                x="0"
                y="0"
                width="1080"
                height="1920"
                preserveAspectRatio="xMidYMid slice"
              />
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={`${homeLabel} — HOME`}
                aria-current="page"
                data-action="HOME"
                onClick={() => showToast(isAr ? "أنت الآن في المعمل الرئيسي" : "You are on the Home Hub")}
                onKeyDown={activateOnKey(() => showToast(isAr ? "أنت الآن في المعمل الرئيسي" : "You are on the Home Hub"))}
              >
                <rect className="amm-btn-zone__surface" x="0" y="1775" width="216" height="145" fill="transparent" stroke="transparent" />
              </g>
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={`${labLabel} — LAB`}
                data-action="LAB"
                onClick={triggerZone(labLabel, onLab)}
                onKeyDown={activateOnKey(triggerZone(labLabel, onLab))}
              >
                <rect className="amm-btn-zone__surface" x="216" y="1775" width="216" height="145" fill="transparent" stroke="transparent" />
              </g>
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={`${inventoryLabel} — INVENTORY`}
                data-action="INVENTORY"
                onClick={triggerZone(inventoryLabel, onInventory)}
                onKeyDown={activateOnKey(triggerZone(inventoryLabel, onInventory))}
              >
                <rect className="amm-btn-zone__surface" x="432" y="1775" width="216" height="145" fill="transparent" stroke="transparent" />
              </g>
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={0}
                aria-label={`${storeLabel} — BIRTHDAY`}
                data-action="STORE"
                onClick={triggerZone(storeLabel, onStore)}
                onKeyDown={activateOnKey(triggerZone(storeLabel, onStore))}
              >
                <rect className="amm-btn-zone__surface" x="648" y="1775" width="216" height="145" fill="transparent" stroke="transparent" />
              </g>
              <g
                className="amm-btn-zone"
                role="button"
                tabIndex={galleryEnabled ? 0 : -1}
                aria-disabled={!galleryEnabled}
                aria-label={galleryEnabled ? `${achievementsLabel} — ACHIEVEMENTS` : `${achievementsLabel} — ${comingSoonLabel}`}
                data-action="ACHIEVEMENTS"
                onClick={galleryEnabled ? triggerZone(achievementsLabel, onAchievements) : undefined}
                onKeyDown={activateOnKey(
                  galleryEnabled ? triggerZone(achievementsLabel, onAchievements) : undefined,
                  !galleryEnabled,
                )}
              >
                <rect className="amm-btn-zone__surface" x="864" y="1775" width="216" height="145" fill="transparent" stroke="transparent" />
              </g>
            </g>
          </svg>
        )}

        <div
          className={`amm-rotate-badge${isDraggingChar || isJumping || roundedAngle !== 0 ? " amm-rotate-badge--active" : ""}`}
          aria-live="off"
        >
          {isJumping
            ? isAr
              ? "↻ شقلبة 360°!"
              : "↻ 360° Backflip!"
            : isDraggingChar || roundedAngle !== 0
              ? `⇄ ${roundedAngle}°`
              : isAr
                ? "انقر للشقلبة · ⇄ اسحب"
                : "Tap to flip · ⇄ Drag"}
        </div>

        <div className={`amm-toast${toast ? " amm-toast--show" : ""}`} role="status" aria-live="polite">
          {toast}
        </div>
      </div>

      <footer className="amm-footer">
        {achievementSummary && (
          <p
            className="amm-achievements-line"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-label={isAr ? "إنجازاتك المحفوظة" : "Saved achievements"}
          >
            {achievementSummary}
          </p>
        )}
        <p className="amm-status-line">
          {hasCheckpoint
            ? playLabel
            : isAr
              ? "انقر على أدهم للشقلبة 360° أو اسحب للتدوير"
              : "Tap Adham for a 360° backflip or drag to spin"}
        </p>
        <span className="amm-signature">
          ENGINEERED WITH LOVE BY DAD. <span aria-hidden="true">♥</span>
        </span>
      </footer>
    </section>
  );
}
