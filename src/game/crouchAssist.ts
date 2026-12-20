export const STANDING_BODY_HEIGHT = 300;
export const STANDING_BODY_BOTTOM_OFFSET = 150;
export const CROUCH_SCALE_X = 1.06;
export const CROUCH_SCALE_Y = 0.62;
export const CROUCH_MOVE_SPEED = 175;
export const FAST_FALL_VELOCITY = 420;
export const DROP_THROUGH_WINDOW_MS = 280;
export const DROP_THROUGH_NUDGE_VELOCITY = 120;

export type HorizontalBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export function getCrouchedHeightPx(heroHeight: number): number {
  const baseScaleY = heroHeight / 320;
  return STANDING_BODY_HEIGHT * baseScaleY * CROUCH_SCALE_Y;
}

export function isStandingOnPlatform(
  player: HorizontalBounds,
  platform: HorizontalBounds,
  onGround: boolean,
  dropThroughMs: number,
): boolean {
  if (!onGround || dropThroughMs > 0) return false;
  const onTop = Math.abs(player.bottom - platform.top) <= 6;
  const horizontalOverlap = player.right > platform.left + 2 && player.left < platform.right - 2;
  return onTop && horizontalOverlap;
}

export function hasHeadroomToStand(
  player: HorizontalBounds,
  platform: HorizontalBounds,
  standingHeightPx: number,
  crouching: boolean,
): boolean {
  if (!crouching) return true;
  const horizontalOverlap = player.right > platform.left + 2 && player.left < platform.right - 2;
  if (!horizontalOverlap) return true;
  const standingTop = player.bottom - standingHeightPx;
  return standingTop >= platform.bottom || player.bottom <= platform.top + 4;
}
