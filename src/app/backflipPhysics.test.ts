import { describe, expect, it } from "vitest";
import { getBackflipSpinProgress, solveBackflipPose } from "./backflipPhysics";

describe("backflipPhysics", () => {
  it("rotates a full 360° backward (+360° facing left, -360° facing right)", () => {
    const startLeft = solveBackflipPose(0, false);
    const endLeft = solveBackflipPose(1, false);
    expect(startLeft.bodyAngleDeg).toBe(0);
    expect(endLeft.bodyAngleDeg).toBeCloseTo(360, 4);

    const startRight = solveBackflipPose(0, true);
    const endRight = solveBackflipPose(1, true);
    expect(startRight.bodyAngleDeg).toBe(0);
    expect(endRight.bodyAngleDeg).toBeCloseTo(-360, 4);
  });

  it("stays strictly in side profile throughout the entire airborne backflip", () => {
    for (const p of [0.21, 0.35, 0.5, 0.65, 0.8]) {
      const pose = solveBackflipPose(p, false);
      expect(pose.airborne).toBe(true);
      expect(pose.profileBlend).toBe(1);
    }
  });

  it("accelerates rotation at the tight apex tuck via conservation of angular momentum", () => {
    const takeoff = getBackflipSpinProgress(0.0);
    const apex = getBackflipSpinProgress(0.52);
    const landing = getBackflipSpinProgress(1.0);

    expect(takeoff.spinFraction).toBe(0);
    expect(landing.spinFraction).toBeCloseTo(1, 5);
    expect(apex.angularSpeedRatio).toBeGreaterThan(takeoff.angularSpeedRatio * 1.8);
    expect(apex.angularSpeedRatio).toBeGreaterThan(landing.angularSpeedRatio * 1.8);
  });

  it("follows a parabolic gravity arc and hits peak height at mid-flight", () => {
    const takeoff = solveBackflipPose(0.21, false);
    const apex = solveBackflipPose(0.505, false);
    const touchdown = solveBackflipPose(0.80, false);

    expect(takeoff.heightRatio).toBeCloseTo(0, 2);
    expect(apex.heightRatio).toBeCloseTo(1, 2);
    expect(touchdown.heightRatio).toBeCloseTo(0, 2);
    expect(apex.hipY).toBeLessThan(-240);
  });

  it("crouches deeply with arms back in anticipation and returns cleanly to upright standing", () => {
    const crouch = solveBackflipPose(0.10, false);
    expect(crouch.torsoOffsetDeg).toBeLessThan(-35);
    expect(crouch.armDeg).toBeLessThan(-90);
    expect(crouch.thighDeg).toBeGreaterThan(45);
    expect(crouch.kneeDeg).toBeLessThan(-85);
    expect(crouch.hipY).toBeGreaterThan(100);

    const end = solveBackflipPose(1, false);
    expect(end.hipX).toBeCloseTo(0, 4);
    expect(end.hipY).toBeCloseTo(0, 4);
    expect(end.torsoOffsetDeg).toBeCloseTo(0, 4);
    expect(end.armDeg).toBeCloseTo(0, 4);
    expect(end.thighDeg).toBeCloseTo(0, 4);
    expect(end.kneeDeg).toBeCloseTo(0, 4);
  });
});
