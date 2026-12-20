import { describe, expect, it } from "vitest";
import { getGameViewport, getSceneLayout } from "./layout";

describe("responsive game layout", () => {
  it("selects a portrait canvas for a portrait mobile viewport", () => {
    expect(getGameViewport(390, 844)).toEqual({ width: 540, height: 960 });
  });

  it("keeps the established landscape canvas on desktop and landscape phones", () => {
    expect(getGameViewport(1440, 900)).toEqual({ width: 960, height: 540 });
    expect(getGameViewport(844, 390)).toEqual({ width: 960, height: 540 });
  });

  it("places all portrait collectibles, player, platform, and gate inside the playfield", () => {
    const layout = getSceneLayout(540, 960);
    const points = [layout.playerStart, layout.platform, layout.gate, ...layout.shards];

    expect(layout.portrait).toBe(true);
    expect(layout.shards).toHaveLength(10);
    for (const point of points) {
      expect(point.x).toBeGreaterThan(0);
      expect(point.x).toBeLessThan(540);
      expect(point.y).toBeGreaterThan(0);
      expect(point.y).toBeLessThan(960);
    }
  });

  it("preserves the known desktop level coordinates", () => {
    const layout = getSceneLayout(960, 540);
    expect(layout.playerStart).toEqual({ x: 90, y: 390 });
    expect(layout.platform).toEqual({ x: 475, y: 360, width: 180 });
    expect(layout.shards[0]).toEqual({ x: 180, y: 410 });
    expect(layout.shards[9]).toEqual({ x: 774, y: 310 });
    expect(layout.gate).toEqual({ x: 900, y: 420 });
  });
});
