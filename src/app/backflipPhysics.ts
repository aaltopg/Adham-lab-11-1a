export type BackflipPose = {
  /** Progress of the full sequence [0..1]. */
  progress: number;
  /** Whether Adham is currently airborne (between takeoff and touchdown). */
  airborne: boolean;
  /** Blend factor toward pure side profile [0..1]; strictly 1 throughout flight. */
  profileBlend: number;
  /** Horizontal displacement of the hip relative to standing center, in native 640x880 px. */
  hipX: number;
  /** Vertical displacement of the hip relative to standing hip Y (468), in native 640x880 px. */
  hipY: number;
  /** Whole-body rotation angle in degrees around the hip (positive = backward flip when facing left). */
  bodyAngleDeg: number;
  /** Additional torso pitch relative to bodyAngleDeg (negative = lean forward over knees). */
  torsoOffsetDeg: number;
  /** Head pitch relative to torso (negative = chin down, positive = look back/spot). */
  headDeg: number;
  /** Upper arm angle relative to torso (negative = back behind torso, positive = forward/up). */
  armDeg: number;
  /** Forearm angle relative to upper arm (positive = bend elbow forward/up). */
  elbowDeg: number;
  /** Thigh angle relative to body (positive = swing knee forward/up toward chest). */
  thighDeg: number;
  /** Shin angle relative to thigh (negative = bend knee back/tuck tight). */
  kneeDeg: number;
  /** Normalized height of feet/COM above ground [0..1] for dynamic shadow scaling. */
  heightRatio: number;
  /** Instantaneous angular velocity factor (higher during tight tuck). */
  angularSpeedRatio: number;
};

export const RIG_NATIVE_WIDTH = 640;
export const RIG_NATIVE_HEIGHT = 880;
export const RIG_HIP_X = 298;
export const RIG_HIP_Y = 468;
export const RIG_NECK_X = 312;
export const RIG_NECK_Y = 240;
export const RIG_SHOULDER_X = 315;
export const RIG_SHOULDER_Y = 310;
export const RIG_ELBOW_X = 300;
export const RIG_ELBOW_Y = 410;
export const RIG_KNEE_X = 302;
export const RIG_KNEE_Y = 650;
export const RIG_FOOT_Y = 856;

const THIGH_LEN = RIG_KNEE_Y - RIG_HIP_Y; // 182
const SHIN_LEN = RIG_FOOT_Y - RIG_KNEE_Y; // 206
const STANDING_LEG_DROP = THIGH_LEN + SHIN_LEN; // 388

export const BACKFLIP_DURATION_MS = 1080;
const TAKEOFF_T = 0.21;
const LANDING_T = 0.80;
const PEAK_HEIGHT_PX = 255;
const BACKWARD_DRIFT_PX = 68;

type Keyframe = readonly [number, number];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function sampleStops(t: number, stops: readonly Keyframe[]): number {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    const [t1, v1] = stops[i];
    if (t <= t1) {
      const [t0, v0] = stops[i - 1];
      const local = (t - t0) / Math.max(0.0001, t1 - t0);
      // Cubic smoothstep keeps joint velocities continuous without robotic snaps.
      const eased = local * local * (3 - 2 * local);
      return v0 + (v1 - v0) * eased;
    }
  }
  return stops[stops.length - 1][1];
}

// Joint curves matched to the 9-pose athletic backflip reference (facing LEFT, flipping backward to the RIGHT).
// 0.00–0.21: Anticipation crouch -> explosive set/takeoff
// 0.21–0.80: Airborne parabolic arc (arch -> rising tuck -> inverted apex -> open/spot -> reach)
// 0.80–1.00: Touchdown knee absorption -> upright recovery
const TORSO_STOPS: readonly Keyframe[] = [
  [0.00, 0],
  [0.10, -44], // Deep forward crouch (Pose 1)
  [0.16, -24], // Drive hips up
  [0.21, 14],  // Explosive extension, slight back arch (Pose 2)
  [0.34, 8],   // Hips rise underneath
  [0.50, -6],  // Tight tuck ball at apex (Pose 5)
  [0.68, -4],  // Start opening
  [0.80, -28], // Reach legs forward under COM on touchdown (Pose 8)
  [0.88, -38], // Deep landing absorption (Pose 9)
  [1.00, 0],   // Stand upright
];

const HEAD_STOPS: readonly Keyframe[] = [
  [0.00, 0],
  [0.10, 14],  // Look slightly forward while crouched
  [0.21, 24],  // Look up/back initiating flip
  [0.34, 18],  // Arching backward (Pose 3)
  [0.50, -10], // Tuck chin during tight apex spin
  [0.66, -18], // Spot the floor early (Pose 6)
  [0.80, -12], // Eyes locked on landing
  [0.88, 12],  // Level head during absorption
  [1.00, 0],
];

const ARM_STOPS: readonly Keyframe[] = [
  [0.00, 0],
  [0.10, -112], // Arms thrown far back & up behind torso (Pose 1)
  [0.17, -18],  // Whipping violently forward/up
  [0.21, 168],  // Straight up overhead next to ears (Pose 2)
  [0.32, 132],  // Sweeping over to drive rotation (Pose 3)
  [0.44, 64],   // Pulling in to tuck (Pose 4)
  [0.52, 42],   // Tightly hugging knees (Pose 5)
  [0.66, 86],   // Opening out to slow spin (Pose 6)
  [0.80, 74],   // Forward for balance on landing (Pose 8)
  [0.88, 66],   // Catching balance (Pose 9)
  [1.00, 0],
];

const ELBOW_STOPS: readonly Keyframe[] = [
  [0.00, 0],
  [0.10, 18],
  [0.21, 8],
  [0.34, 24],
  [0.50, 82],  // Bent elbows hugging knees tightly
  [0.66, 28],
  [0.80, 22],
  [0.88, 42],
  [1.00, 0],
];

const THIGH_STOPS: readonly Keyframe[] = [
  [0.00, 0],
  [0.10, 58],  // Deep knee bend crouch (Pose 1)
  [0.16, 28],
  [0.21, -8],  // Full explosive push-off (Pose 2)
  [0.32, 74],  // Knees snapping upward (Pose 3)
  [0.44, 108], // Tight tuck rising (Pose 4)
  [0.52, 122], // Peak tight tuck against chest (Pose 5)
  [0.66, 68],  // Opening legs to slow spin (Pose 6)
  [0.75, 36],  // Reaching feet toward floor (Pose 7)
  [0.80, 26],  // Touchdown contact (Pose 8)
  [0.88, 56],  // Absorb landing impact (Pose 9)
  [1.00, 0],
];

const KNEE_STOPS: readonly Keyframe[] = [
  [0.00, 0],
  [0.10, -102], // Bent back ~102° while feet stay planted
  [0.16, -48],
  [0.21, -6],   // Straight extension off the ground
  [0.32, -88],  // Sweeping shins in
  [0.44, -124], // Tight tuck
  [0.52, -132], // Heels pulled to glutes at apex
  [0.66, -64],  // Extending out to spot landing
  [0.75, -24],  // Reaching straight down
  [0.80, -34],  // Slight bend ready for impact
  [0.88, -96],  // Deep cushion absorb
  [1.00, 0],
];

/** Moment of inertia factor I(u) during airborne flight u ∈ [0..1]. Lower = tighter tuck = faster spin. */
const INERTIA_STOPS: readonly Keyframe[] = [
  [0.00, 1.00], // Extended at takeoff (high I -> slower ω)
  [0.18, 0.72],
  [0.38, 0.40], // Pulling into tight tuck
  [0.52, 0.34], // Peak tight tuck at apex (low I -> fastest ω!)
  [0.72, 0.56], // Opening out
  [0.88, 0.90], // Reaching for landing (high I -> slows spin!)
  [1.00, 1.00],
];

// Pre-integrate angular momentum ω(u) = L / I(u) so θ(0) = 0° and θ(1) = 360° EXACTLY.
const SPIN_SAMPLES = 120;
const spinLut: number[] = [0];
const omegaLut: number[] = [];
let totalIntegral = 0;
for (let i = 0; i < SPIN_SAMPLES; i += 1) {
  const uMid = (i + 0.5) / SPIN_SAMPLES;
  const invI = 1 / sampleStops(uMid, INERTIA_STOPS);
  totalIntegral += invI;
  spinLut.push(totalIntegral);
}
for (let i = 0; i <= SPIN_SAMPLES; i += 1) {
  spinLut[i] /= totalIntegral;
  const invI = 1 / sampleStops(i / SPIN_SAMPLES, INERTIA_STOPS);
  omegaLut.push(invI * SPIN_SAMPLES / totalIntegral);
}

/** Conservation-of-angular-momentum spin fraction [0..1] for airborne progress u ∈ [0..1]. */
export function getBackflipSpinProgress(airProgress: number): { spinFraction: number; angularSpeedRatio: number } {
  const u = clamp01(airProgress);
  const scaled = u * SPIN_SAMPLES;
  const idx = Math.min(SPIN_SAMPLES - 1, Math.floor(scaled));
  const frac = scaled - idx;
  const spinFraction = spinLut[idx] + (spinLut[idx + 1] - spinLut[idx]) * frac;
  const angularSpeedRatio = omegaLut[idx] + (omegaLut[idx + 1] - omegaLut[idx]) * frac;
  return { spinFraction, angularSpeedRatio };
}

/** Compute vertical distance from hip to bottom of feet in native px, keeping grounded poses planted. */
function computeGroundLegDrop(thighDeg: number, kneeDeg: number): number {
  const tRad = (thighDeg * Math.PI) / 180;
  const kRad = ((thighDeg + kneeDeg) * Math.PI) / 180;
  const drop = THIGH_LEN * Math.cos(tRad) + SHIN_LEN * Math.cos(kRad);
  return Math.max(120, Math.min(STANDING_LEG_DROP + 4, drop));
}

function normZero(value: number): number {
  return value === 0 ? 0 : value;
}

/**
 * Solves the physically accurate articulated pose for a backflip at normalized time `progress ∈ [0..1]`.
 * @param progress Normalized animation progress [0..1]
 * @param facingRight When true, mirrors horizontal drift and flips backward counter-clockwise (-360°).
 */
export function solveBackflipPose(progress: number, facingRight = false): BackflipPose {
  const t = clamp01(progress);
  const sideSign = facingRight ? -1 : 1;

  // Profile turns completely sideways BEFORE takeoff so the flip is strictly a backflip, never a cartwheel.
  let profileBlend = 1;
  if (t < 0.11) {
    const local = t / 0.11;
    profileBlend = local * local * (3 - 2 * local);
  } else if (t > 0.90) {
    const local = (1 - t) / 0.10;
    profileBlend = local * local * (3 - 2 * local);
  }

  const torsoRaw = sampleStops(t, TORSO_STOPS);
  const headRaw = sampleStops(t, HEAD_STOPS);
  const armRaw = sampleStops(t, ARM_STOPS);
  const elbowRaw = sampleStops(t, ELBOW_STOPS);
  const thighRaw = sampleStops(t, THIGH_STOPS);
  const kneeRaw = sampleStops(t, KNEE_STOPS);

  const airborne = t >= TAKEOFF_T && t <= LANDING_T;

  let hipX = 0;
  let hipY = 0;
  let bodyAngleRaw = 0;
  let heightRatio = 0;
  let angularSpeedRatio = 0;

  if (t < TAKEOFF_T) {
    // Grounded anticipation crouch: keep sneakers strictly planted on the turntable floor.
    const drop = computeGroundLegDrop(thighRaw, kneeRaw);
    hipY = STANDING_LEG_DROP - drop;
    // Slight backward shift while loading heels before takeoff.
    const loadU = t / TAKEOFF_T;
    hipX = sampleStops(loadU, [[0, 0], [0.5, -14], [1, -4]]);
  } else if (airborne) {
    const u = (t - TAKEOFF_T) / (LANDING_T - TAKEOFF_T);
    // Exact parabolic trajectory under constant gravity: h(u) = 4 * PEAK * u * (1 - u).
    const parabola = 4 * u * (1 - u);
    const heightPx = PEAK_HEIGHT_PX * parabola;
    heightRatio = parabola;
    // Blend grounded hipY at takeoff and touchdown so height transitions cleanly with zero pop.
    const takeoffHipY = STANDING_LEG_DROP - computeGroundLegDrop(sampleStops(TAKEOFF_T, THIGH_STOPS), sampleStops(TAKEOFF_T, KNEE_STOPS));
    const landingHipY = STANDING_LEG_DROP - computeGroundLegDrop(sampleStops(LANDING_T, THIGH_STOPS), sampleStops(LANDING_T, KNEE_STOPS));
    const baseHipY = takeoffHipY * (1 - u) + landingHipY * u;
    // Slight backward travel opposite facing direction, matching real backflip physics.
    hipX = -4 + BACKWARD_DRIFT_PX * u;
    hipY = baseHipY - heightPx;
    const spin = getBackflipSpinProgress(u);
    bodyAngleRaw = 360 * spin.spinFraction;
    angularSpeedRatio = spin.angularSpeedRatio;
  } else {
    // Grounded touchdown absorption & upright recovery: feet stay planted, drift returns smoothly to center.
    bodyAngleRaw = 360;
    const drop = computeGroundLegDrop(thighRaw, kneeRaw);
    hipY = STANDING_LEG_DROP - drop;
    const recU = (t - LANDING_T) / (1 - LANDING_T);
    const easedRec = recU * recU * (3 - 2 * recU);
    hipX = (-4 + BACKWARD_DRIFT_PX) * (1 - easedRec);
  }

  return {
    progress: t,
    airborne,
    profileBlend,
    hipX: normZero(hipX * sideSign),
    hipY: normZero(hipY),
    bodyAngleDeg: normZero(bodyAngleRaw * sideSign),
    torsoOffsetDeg: normZero(torsoRaw * sideSign),
    headDeg: normZero(headRaw * sideSign),
    armDeg: normZero(armRaw * sideSign),
    elbowDeg: normZero(elbowRaw * sideSign),
    thighDeg: normZero(thighRaw * sideSign),
    kneeDeg: normZero(kneeRaw * sideSign),
    heightRatio,
    angularSpeedRatio,
  };
}
