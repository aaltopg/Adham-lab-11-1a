export type JumpAssistState = {
  coyoteMs: number;
  bufferMs: number;
};

export const COYOTE_WINDOW_MS = 120;
export const JUMP_BUFFER_WINDOW_MS = 140;

export function updateJumpAssist(
  state: JumpAssistState,
  onGround: boolean,
  jumpPressed: boolean,
  deltaMs: number,
): { state: JumpAssistState; shouldJump: boolean } {
  const safeDelta = Number.isFinite(deltaMs) ? Math.max(0, deltaMs) : 0;
  const coyoteMs = onGround
    ? COYOTE_WINDOW_MS
    : Math.max(0, state.coyoteMs - safeDelta);
  const bufferMs = jumpPressed
    ? JUMP_BUFFER_WINDOW_MS
    : Math.max(0, state.bufferMs - safeDelta);

  if (coyoteMs > 0 && bufferMs > 0) {
    return { state: { coyoteMs: 0, bufferMs: 0 }, shouldJump: true };
  }
  return { state: { coyoteMs, bufferMs }, shouldJump: false };
}
