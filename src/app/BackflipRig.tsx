import {
  RIG_HIP_X,
  RIG_HIP_Y,
  RIG_NATIVE_HEIGHT,
  RIG_NATIVE_WIDTH,
  type BackflipPose,
} from "./backflipPhysics";

export type BackflipRigHandle = {
  root: SVGGElement | null;
  squash: SVGGElement | null;
  skew: SVGGElement | null;
  profileImg: SVGImageElement | null;
  originImg: SVGImageElement | null;
  speedGlow: SVGEllipseElement | null;
};

export function createEmptyRigHandle(): BackflipRigHandle {
  return {
    root: null,
    squash: null,
    skew: null,
    profileImg: null,
    originImg: null,
    speedGlow: null,
  };
}

const FOOT_PIVOT_Y = 856;
const COM_PIVOT_Y = 486;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerpKeyframes(t: number, stops: ReadonlyArray<readonly [number, number]>): number {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    const [t1, v1] = stops[i];
    if (t <= t1) {
      const [t0, v0] = stops[i - 1];
      const u = (t - t0) / Math.max(0.0001, t1 - t0);
      const eased = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * eased;
    }
  }
  return stops[stops.length - 1][1];
}

// Smooth whole-body squash/stretch & forward-lean curves synchronized with backflipPhysics.ts timing
// (0.00-0.21 anticipation crouch -> takeoff; 0.21-0.80 airborne parabolic tuck flip; 0.80-1.00 absorb -> stand).
const SCALE_X_STOPS: ReadonlyArray<readonly [number, number]> = [
  [0.00, 1.00],
  [0.10, 1.13], // Deep loaded crouch
  [0.17, 1.04],
  [0.22, 0.88], // Explosive vertical push-off stretch
  [0.34, 0.94],
  [0.50, 0.90], // Compact aerodynamic tuck
  [0.68, 0.94],
  [0.77, 0.90], // Extending to spot landing
  [0.82, 1.14], // Impact absorption squash
  [0.91, 0.97], // Subtle elastic rebound
  [1.00, 1.00],
];

const SCALE_Y_STOPS: ReadonlyArray<readonly [number, number]> = [
  [0.00, 1.00],
  [0.10, 0.78], // Low anticipation coil (feet pinned on floor!)
  [0.17, 0.94],
  [0.22, 1.14], // Explosive launch stretch
  [0.34, 0.86], // Gathering into tuck
  [0.50, 0.75], // Tightest ball at apex
  [0.68, 0.88], // Uncoiling
  [0.77, 1.10], // Reaching feet straight toward floor
  [0.82, 0.79], // Deep landing cushion
  [0.91, 1.03], // Elastic settle
  [1.00, 1.00],
];

// Subtle forward/back lean (skewX in deg) when facing left; negated when facing right.
const SKEW_X_STOPS: ReadonlyArray<readonly [number, number]> = [
  [0.00, 0],
  [0.10, 8],   // Forward crouch lean over toes when facing left (pivot at feet!)
  [0.21, -5],  // Subtle backward arch drive at takeoff
  [0.36, 0],
  [0.68, 0],
  [0.80, 4],   // Slightly forward on touchdown
  [0.87, 7],   // Natural landing cushion lean
  [0.94, -2],
  [1.00, 0],
];

/**
 * Applies a physically grounded, seamless whole-body backflip transform directly to the intact
 * 3D-rendered side-profile image (zero cutout seams, zero flat joint patches, zero duplicate limbs).
 */
export function applyPoseToRig(handle: BackflipRigHandle, pose: BackflipPose, facingRight: boolean): void {
  const t = clamp01(pose.progress);
  const sideSign = facingRight ? -1 : 1;
  const pivotX = facingRight ? RIG_NATIVE_WIDTH - RIG_HIP_X : RIG_HIP_X;

  const sx = lerpKeyframes(t, SCALE_X_STOPS);
  const sy = lerpKeyframes(t, SCALE_Y_STOPS);
  const skew = lerpKeyframes(t, SKEW_X_STOPS) * sideSign;

  // Keep grounded phases pinned strictly to the floor soles (FOOT_PIVOT_Y = 856),
  // and blend seamlessly to the Center of Mass (COM_PIVOT_Y = 486) during airborne tuck spin.
  const airBlend = smoothstep(0.21, 0.30, t) * (1 - smoothstep(0.70, 0.80, t));
  const localPivotY = FOOT_PIVOT_Y + (COM_PIVOT_Y - FOOT_PIVOT_Y) * airBlend;

  // Translate vertically using exact parabolic height from physics solver (0 when grounded!).
  const worldLiftY = pose.airborne ? -255 * pose.heightRatio : 0;
  const driftX = pose.hipX * 0.85;

  // Rotate strictly in side profile around the true Center of Mass.
  handle.root?.setAttribute(
    "transform",
    `translate(${driftX.toFixed(2)} ${worldLiftY.toFixed(2)}) rotate(${pose.bodyAngleDeg.toFixed(2)} ${pivotX} ${COM_PIVOT_Y})`,
  );

  // Squash/stretch around the blended foot-to-COM pivot so soles NEVER sink or float on crouch/landing.
  handle.squash?.setAttribute(
    "transform",
    `translate(${pivotX} ${localPivotY.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-pivotX} ${-localPivotY.toFixed(1)})`,
  );

  // Subtle athletic lean anchored at the soles while grounded.
  handle.skew?.setAttribute(
    "transform",
    `translate(${pivotX} ${FOOT_PIVOT_Y}) skewX(${skew.toFixed(2)}) translate(${-pivotX} ${-FOOT_PIVOT_Y})`,
  );

  // Smoothly crossfade from the user's starting turntable angle into the pure side profile (0..0.11)
  // and smoothly back out on recovery (0.89..1.00) so there is zero harsh teleport snap!
  const turnIn = smoothstep(0.0, 0.11, t);
  const turnOut = 1 - smoothstep(0.89, 1.0, t);
  const profileAlpha = Math.min(turnIn, turnOut);
  const originAlpha = 1 - profileAlpha;

  handle.profileImg?.setAttribute("opacity", profileAlpha.toFixed(3));
  handle.originImg?.setAttribute("opacity", originAlpha.toFixed(3));

  // Subtle kinetic aura glow behind Adham only while spinning fast at peak height.
  const glowAlpha = pose.airborne ? Math.sin(pose.heightRatio * Math.PI * 0.5) * 0.34 : 0;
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
 * Seamless intact-render backflip actor for Adham.
 * Renders the real 3D side-profile artwork directly (adham_270.png left, adham_090.png right)
 * with smooth turn-in/turn-out crossfade from originFrameSrc, so the character stays crisp and
 * natural from anticipation crouch through the 360° tuck flip and cushioned landing.
 */
export default function BackflipRig({ idPrefix, facingRight, originFrameSrc, handle, opacity = 1 }: Props) {
  const profileSrc = facingRight
    ? "/assets/aistudio/turntable/adham_090.png"
    : "/assets/aistudio/turntable/adham_270.png";
  const showOriginBlend = Boolean(originFrameSrc && originFrameSrc !== profileSrc);
  const pivotX = facingRight ? RIG_NATIVE_WIDTH - RIG_HIP_X : RIG_HIP_X;
  const glowId = `${idPrefix}-air-glow`;

  return (
    <g opacity={opacity} style={{ pointerEvents: "none" }}>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7ef9ff" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.22" />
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
          rx="200"
          ry="240"
          fill={`url(#${glowId})`}
          opacity={0}
        />
        <g
          ref={(el) => {
            handle.squash = el;
          }}
        >
          <g
            ref={(el) => {
              handle.skew = el;
            }}
          >
            {showOriginBlend && (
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
            <image
              ref={(el) => {
                handle.profileImg = el;
              }}
              href={profileSrc}
              x={0}
              y={0}
              width={RIG_NATIVE_WIDTH}
              height={RIG_NATIVE_HEIGHT}
              preserveAspectRatio="xMidYMid meet"
              opacity={showOriginBlend ? 0 : 1}
              style={{ pointerEvents: "none" }}
            />
          </g>
        </g>
      </g>
    </g>
  );
}
