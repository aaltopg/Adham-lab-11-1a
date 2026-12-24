export type HorizontalInput = -1 | 0 | 1;

export type IcyTowerPlatform = {
  id: number;
  floor: number;
  x: number;
  y: number;
  width: number;
};

export type IcyTowerPlayer = {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  grounded: boolean;
  floor: number;
};

export type IcyTowerRulesConfig = {
  horizontalAcceleration: number;
  horizontalFriction: number;
  maxHorizontalSpeed: number;
  jumpVelocity: number;
  gravity: number;
  maxFallSpeed: number;
  cameraStartThreshold: number;
  cameraBaseSpeed: number;
  cameraSpeedUpPerUnit: number;
};

/** These are gameplay defaults for a portable rules model, not recovered APK constants. */
export const ICY_TOWER_DEFAULTS: Readonly<IcyTowerRulesConfig> = {
  horizontalAcceleration: 1800,
  horizontalFriction: 1400,
  maxHorizontalSpeed: 360,
  jumpVelocity: -720,
  gravity: 1900,
  maxFallSpeed: 1100,
  cameraStartThreshold: 220,
  cameraBaseSpeed: 180,
  cameraSpeedUpPerUnit: 0.35,
};

export type ComboState = {
  count: number;
  best: number;
};

export type ComboEvent = "land" | "miss";

export type CameraFollowResult = {
  y: number;
  speed: number;
  scrolling: boolean;
};

export type IcyTowerStats = {
  score: number;
  highestFloor: number;
  longestCombo: number;
  timesJumped: number;
  accumulatedFloors: number;
};

export const EMPTY_ICY_TOWER_STATS: Readonly<IcyTowerStats> = {
  score: 0,
  highestFloor: 0,
  longestCombo: 0,
  timesJumped: 0,
  accumulatedFloors: 0,
};

/** Builds a deterministic alternating staircase; values are local gameplay defaults, not APK constants. */
export function generatePlatforms(firstFloor: number, lastFloor: number, worldWidth: number, spacing: number, width = Math.min(220, Math.max(128, worldWidth * 0.4))): IcyTowerPlatform[] {
  const platforms: IcyTowerPlatform[] = [];
  const inset = Math.min(28, worldWidth * 0.07);
  for (let floor = firstFloor; floor <= lastFloor; floor += 1) {
    const x = floor % 2 === 1 ? inset : Math.max(inset, worldWidth - inset - width);
    platforms.push({ id: floor, floor, x, y: -floor * spacing, width });
  }
  return platforms;
}

function safeDeltaSeconds(deltaSeconds: number): number {
  return Number.isFinite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Applies acceleration while held and friction while released, in world units/second. */
export function updateHorizontalVelocity(
  velocity: number,
  input: HorizontalInput,
  deltaSeconds: number,
  config: IcyTowerRulesConfig = ICY_TOWER_DEFAULTS,
): number {
  const delta = safeDeltaSeconds(deltaSeconds);
  if (input !== 0) {
    return clamp(
      velocity + input * config.horizontalAcceleration * delta,
      -config.maxHorizontalSpeed,
      config.maxHorizontalSpeed,
    );
  }

  const friction = config.horizontalFriction * delta;
  if (Math.abs(velocity) <= friction) return 0;
  return velocity - Math.sign(velocity) * friction;
}

export function requestJump(player: IcyTowerPlayer, config: IcyTowerRulesConfig = ICY_TOWER_DEFAULTS): IcyTowerPlayer {
  if (!player.grounded) return player;
  return { ...player, vy: config.jumpVelocity, grounded: false };
}

export function recordJump(stats: IcyTowerStats): IcyTowerStats {
  return { ...stats, timesJumped: stats.timesJumped + 1 };
}

/** Advances position and resolves a downward crossing of the first overlapping platform. */
export function stepPlayer(
  player: IcyTowerPlayer,
  input: HorizontalInput,
  jumpPressed: boolean,
  deltaSeconds: number,
  platforms: readonly IcyTowerPlatform[],
  config: IcyTowerRulesConfig = ICY_TOWER_DEFAULTS,
): { player: IcyTowerPlayer; landedPlatform?: IcyTowerPlatform } {
  const delta = safeDeltaSeconds(deltaSeconds);
  const horizontalVelocity = updateHorizontalVelocity(player.vx, input, delta, config);
  const jumped = jumpPressed ? requestJump({ ...player, vx: horizontalVelocity }, config) : { ...player, vx: horizontalVelocity };
  if (player.grounded && !jumpPressed) {
    const nextX = player.x + horizontalVelocity * delta;
    const supported = platforms.some((platform) =>
      Math.abs(platform.y - (player.y + player.height)) < 0.01 &&
      nextX < platform.x + platform.width &&
      nextX + player.width > platform.x,
    );
    if (supported) {
      return { player: { ...player, x: nextX, vx: horizontalVelocity, vy: 0, grounded: true } };
    }
  }
  const previousBottom = jumped.y + jumped.height;
  const nextVelocity = Math.min(config.maxFallSpeed, jumped.vy + config.gravity * delta);
  const nextY = jumped.y + nextVelocity * delta;
  const nextX = jumped.x + horizontalVelocity * delta;
  const falling = nextVelocity >= 0;
  const platform = falling
    ? platforms
        .filter((candidate) =>
          previousBottom <= candidate.y &&
          nextY + jumped.height >= candidate.y &&
          nextX < candidate.x + candidate.width &&
          nextX + jumped.width > candidate.x,
        )
        .sort((a, b) => a.y - b.y)[0]
    : undefined;

  if (platform) {
    return {
      landedPlatform: platform,
      player: {
        ...jumped,
        x: nextX,
        y: platform.y - jumped.height,
        vx: horizontalVelocity,
        vy: 0,
        grounded: true,
        floor: Math.max(jumped.floor, platform.floor),
      },
    };
  }

  return {
    player: { ...jumped, x: nextX, y: nextY, vx: horizontalVelocity, vy: nextVelocity, grounded: false },
  };
}

export function updateCombo(state: ComboState, event: ComboEvent): ComboState {
  if (event === "miss") return { count: 0, best: state.best };
  const count = state.count + 1;
  return { count, best: Math.max(state.best, count) };
}

export function recordLanding(stats: IcyTowerStats, floor: number, combo: ComboState): IcyTowerStats {
  return {
    ...stats,
    score: stats.score + 50 + Math.max(0, combo.count - 1) * 15,
    highestFloor: Math.max(stats.highestFloor, floor),
    longestCombo: Math.max(stats.longestCombo, combo.best),
    accumulatedFloors: stats.accumulatedFloors + 1,
  };
}

/** Follows the player upward once the threshold is crossed; speed increases with overshoot. */
export function updateCameraFollow(
  cameraY: number,
  playerY: number,
  deltaSeconds: number,
  config: IcyTowerRulesConfig = ICY_TOWER_DEFAULTS,
): CameraFollowResult {
  const threshold = cameraY + config.cameraStartThreshold;
  if (playerY >= threshold) return { y: cameraY, speed: 0, scrolling: false };

  const overshoot = threshold - playerY;
  const speed = config.cameraBaseSpeed + overshoot * config.cameraSpeedUpPerUnit;
  const distance = speed * safeDeltaSeconds(deltaSeconds);
  return { y: Math.max(playerY - config.cameraStartThreshold, cameraY - distance), speed, scrolling: distance > 0 };
}
