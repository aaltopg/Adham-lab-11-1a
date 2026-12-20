import {
  RIG_HIP_X,
  RIG_HIP_Y,
  RIG_NATIVE_HEIGHT,
  RIG_NATIVE_WIDTH,
  type BackflipPose,
} from "./backflipPhysics";

export const BACKFLIP_FRAME_COUNT = 9;
export const BACKFLIP_FRAMES: ReadonlyArray<string> = Array.from(
  { length: BACKFLIP_FRAME_COUNT },
  (_, idx) => `/assets/aistudio/backflip/adham_flip_${idx}.png`,
);

export type BackflipRigHandle = {
  root: SVGGElement | null;
  frames: Array<SVGImageElement | null>;
  originImg: SVGImageElement | null;
  speedGlow: SVGEllipseElement | null;
};

export function createEmptyRigHandle(): BackflipRigHandle {
  return {
    root: null,
    frames: Array.from({ length: BACKFLIP_FRAME_COUNT }, () => null),
    originImg: null,
    speedGlow: null,
  };
}

// Sprite sheet extraction metrics (512x512 RGBA PNGs facing RIGHT, soles grounded at y=487.5).
const SPRITE_SIZE = 512;
const SPRITE_SHOE_CENTER_X = 246;
const SPRITE_SOLE_Y = 487.5;

// Matched to adham_090.png head width (169px vs 101.5px) & shoe height (78px vs 46.5px).
const SPRITE_SCALE = 1.665;
const GROUND_SOLE_Y = 856;
const SPRITE_BASE_Y = GROUND_SOLE_Y - SPRITE_SOLE_Y * SPRITE_SCALE;
const SPRITE_TX_RIGHT = 348 - SPRITE_SHOE_CENTER_X * SPRITE_SCALE;
const SPRITE_TX_LEFT = 292 + SPRITE_SHOE_CENTER_X * SPRITE_SCALE;

// Frame timing schedule aligned tightly with backflipPhysics.ts (TAKEOFF_T = 0.21, LANDING_T = 0.80).
// Grounded poses (0, 7, 8) keep shoes locked strictly on the turntable floor.
const FRAME_END_TIMES: ReadonlyArray<number> = [
  0.13, // 0: Deep crouch, arms thrown back (grounded)
  0.22, // 1: Explosive upward push-off stretch, arms overhead
  0.32, // 2: Mid-air backward arch transitioning into tuck
  0.42, // 3: Rising tuck, knees pulling to chest
  0.55, // 4: Peak inverted vertical tuck ball at apex
  0.67, // 5: Descending arched opening over the top
  0.80, // 6: Descending extended toward floor
  0.87, // 7: Touchdown crouch, knees bent (grounded, shockwave fires at 0.80)
  1.01, // 8: Deep landing absorption crouch (grounded)
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function pickFrameIndex(progress: number): number {
  for (let i = 0; i < FRAME_END_TIMES.length; i += 1) {
    if (progress < FRAME_END_TIMES[i]) return i;
  }
  return BACKFLIP_FRAME_COUNT - 1;
}

/**
 * Drives the 9 real 3D-rendered side-profile backflip sprite frames along the parabolic arc
 * solved by backflipPhysics.ts (zero cutout seams, zero rigid statue spinning, zero flicker).
 */
export function applyPoseToRig(handle: BackflipRigHandle, pose: BackflipPose, _facingRight: boolean): void {
  const t = clamp01(pose.progress);
  const frameIdx = pickFrameIndex(t);

  // Translate vertically using exact parabolic height (strictly 0 when grounded on frames 0, 7, 8).
  const isGroundedFrame = frameIdx === 0 || frameIdx === 7 || frameIdx === 8;
  const worldLiftY = !isGroundedFrame && pose.airborne ? -255 * pose.heightRatio : 0;
  const driftX = pose.hipX * 0.82;

  handle.root?.setAttribute(
    "transform",
    `translate(${driftX.toFixed(2)} ${worldLiftY.toFixed(2)})`,
  );

  // Fast, seamless blend only entering from standing turntable angle (0..0.065)
  // and returning back to standing on recovery (0.925..1.00).
  const enterAlpha = smoothstep(0.0, 0.065, t);
  const exitAlpha = 1 - smoothstep(0.925, 1.0, t);
  const spriteGroupAlpha = Math.min(enterAlpha, exitAlpha);
  const originAlpha = 1 - spriteGroupAlpha;

  handle.originImg?.setAttribute("opacity", originAlpha.toFixed(3));

  for (let i = 0; i < BACKFLIP_FRAME_COUNT; i += 1) {
    const el = handle.frames[i];
    if (!el) continue;
    el.setAttribute("opacity", i === frameIdx ? spriteGroupAlpha.toFixed(3) : "0");
  }

  // Subtle kinetic aura glow behind Adham during peak airborne airtime.
  const glowAlpha = pose.airborne ? Math.sin(pose.heightRatio * Math.PI * 0.5) * 0.32 : 0;
  handle.speedGlow?.setAttribute("opacity", glowAlpha.toFixed(2));
}

type Props = {
  idPrefix: string;
  facingRight: boolean;
  originFrameSrc?: string;
  handle: BackflipRigHandle;
  opacity?: number;
};

/**
 * 9-frame 3D-rendered side-profile backflip sequence for Adham.
 * All 9 transparent sprites stay mounted with opacity toggling via rAF for instant,
 * zero-flicker 60fps playback, mirrored cleanly when flipping from left profile.
 */
export default function BackflipRig({ idPrefix, facingRight, originFrameSrc, handle, opacity = 1 }: Props) {
  const pivotX = facingRight ? RIG_NATIVE_WIDTH - RIG_HIP_X : RIG_HIP_X;
  const glowId = `${idPrefix}-air-glow`;
  const spriteTransform = facingRight
    ? `translate(${SPRITE_TX_RIGHT.toFixed(2)} ${SPRITE_BASE_Y.toFixed(2)}) scale(${SPRITE_SCALE})`
    : `translate(${SPRITE_TX_LEFT.toFixed(2)} ${SPRITE_BASE_Y.toFixed(2)}) scale(${-SPRITE_SCALE} ${SPRITE_SCALE})`;

  return (
    <g opacity={opacity} style={{ pointerEvents: "none" }}>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7ef9ff" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g
        ref={(el) => {
          handle.root = el;
        }}
      >
        <ellipse
          ref={(el) => {
            handle.speedGlow = el;
          }}
          cx={pivotX}
          cy={RIG_HIP_Y}
          rx="195"
          ry="230"
          fill={`url(#${glowId})`}
          opacity={0}
        />

        {originFrameSrc && (
          <image
            ref={(el) => {
              handle.originImg = el;
            }}
            href={originFrameSrc}
            x={0}
            y={0}
            width={RIG_NATIVE_WIDTH}
            height={RIG_NATIVE_HEIGHT}
            preserveAspectRatio="xMidYMid meet"
            opacity={1}
            style={{ pointerEvents: "none" }}
          />
        )}

        <g transform={spriteTransform}>
          {BACKFLIP_FRAMES.map((src, idx) => (
            <image
              key={src}
              ref={(el) => {
                handle.frames[idx] = el;
              }}
              href={src}
              x={0}
              y={0}
              width={SPRITE_SIZE}
              height={SPRITE_SIZE}
              preserveAspectRatio="xMidYMid meet"
              opacity={0}
              style={{ pointerEvents: "none" }}
            />
          ))}
        </g>
      </g>
    </g>
  );
}
