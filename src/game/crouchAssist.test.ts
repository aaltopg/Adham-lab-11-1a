import { describe, expect, it } from "vitest";
import { getSceneLayout } from "./layout";
import {
  getCrouchedHeightPx,
  hasHeadroomToStand,
  isStandingOnPlatform,
  STANDING_BODY_HEIGHT,
} from "./crouchAssist";

describe("crouch and drop-through rules", () => {
  it("lets Adham fit cleanly under the platform in both landscape and portrait", () => {
    const landscape = getSceneLayout(960, 540);
    const landscapeGap = landscape.groundTopY - (landscape.platform.y + 9);
    const landscapeStanding = STANDING_BODY_HEIGHT * (100 / 320);
    const landscapeCrouched = getCrouchedHeightPx(100);
    expect(landscapeStanding).toBeGreaterThan(landscapeGap);
    expect(landscapeCrouched).toBeLessThan(landscapeGap);

    const portrait = getSceneLayout(540, 960);
    const portraitGap = portrait.groundTopY - (portrait.platform.y + 9);
    const portraitStanding = STANDING_BODY_HEIGHT * (150 / 320);
    const portraitCrouched = getCrouchedHeightPx(150);
    expect(portraitStanding).toBeGreaterThan(portraitGap);
    expect(portraitCrouched).toBeLessThan(portraitGap);
  });

  it("detects when the player is standing on top of the platform to drop through", () => {
    const platform = { left: 385, right: 565, top: 351, bottom: 369 };
    const onPlatform = { left: 450, right: 482, top: 257, bottom: 351 };
    const onGround = { left: 450, right: 482, top: 382, bottom: 440 };

    expect(isStandingOnPlatform(onPlatform, platform, true, 0)).toBe(true);
    expect(isStandingOnPlatform(onPlatform, platform, false, 0)).toBe(false);
    expect(isStandingOnPlatform(onPlatform, platform, true, 120)).toBe(false);
    expect(isStandingOnPlatform(onGround, platform, true, 0)).toBe(false);
  });

  it("keeps the player crouched until clear of the platform ceiling", () => {
    const platform = { left: 385, right: 565, top: 351, bottom: 369 };
    const underPlatform = { left: 440, right: 472, top: 382, bottom: 440 };
    const clearOfPlatform = { left: 570, right: 602, top: 382, bottom: 440 };
    const standingHeight = STANDING_BODY_HEIGHT * (100 / 320);

    expect(hasHeadroomToStand(underPlatform, platform, standingHeight, true)).toBe(false);
    expect(hasHeadroomToStand(clearOfPlatform, platform, standingHeight, true)).toBe(true);
    expect(hasHeadroomToStand(underPlatform, platform, standingHeight, false)).toBe(true);
  });
});
