import { describe, expect, it } from "vitest";
import { COYOTE_WINDOW_MS, JUMP_BUFFER_WINDOW_MS, updateJumpAssist } from "./jumpAssist";

describe("jump assistance", () => {
  it("allows a jump while grounded", () => {
    const result = updateJumpAssist({ coyoteMs: 0, bufferMs: 0 }, true, true, 16);
    expect(result.shouldJump).toBe(true);
    expect(result.state).toEqual({ coyoteMs: 0, bufferMs: 0 });
  });

  it("preserves a short coyote window after leaving a platform", () => {
    const primed = updateJumpAssist({ coyoteMs: 0, bufferMs: 0 }, true, false, 16);
    expect(primed.state.coyoteMs).toBe(COYOTE_WINDOW_MS);
    const result = updateJumpAssist(primed.state, false, true, 16);
    expect(result.shouldJump).toBe(true);
  });

  it("buffers a jump pressed shortly before landing", () => {
    const buffered = updateJumpAssist({ coyoteMs: 0, bufferMs: 0 }, false, true, 16);
    expect(buffered.state.bufferMs).toBe(JUMP_BUFFER_WINDOW_MS);
    const result = updateJumpAssist(buffered.state, true, false, 16);
    expect(result.shouldJump).toBe(true);
  });

  it("expires both windows after their time limits", () => {
    const expired = updateJumpAssist({ coyoteMs: 120, bufferMs: 140 }, false, false, 141);
    expect(expired.shouldJump).toBe(false);
    expect(expired.state).toEqual({ coyoteMs: 0, bufferMs: 0 });
  });

  it("ignores negative or non-finite frame deltas safely", () => {
    const result = updateJumpAssist({ coyoteMs: 40, bufferMs: 0 }, false, false, Number.NaN);
    expect(result.state).toEqual({ coyoteMs: 40, bufferMs: 0 });
  });
});
