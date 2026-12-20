import { describe, expect, it } from "vitest";
import {
  getEnergizedTiles,
  getHintTileIndex,
  getSolutionPath,
  isChamberSolved,
  LOGIC_CHAMBERS,
  rotateLogicTile,
} from "./logicCoreRules";

describe("logicCoreRules", () => {
  it("verifies every chamber starts unsolved and solves cleanly at solutionRotation", () => {
    for (const chamber of LOGIC_CHAMBERS) {
      expect(isChamberSolved(chamber, chamber.tiles)).toBe(false);
      const solvedTiles = chamber.tiles.map((tile) => ({
        ...tile,
        rotation: tile.solutionRotation,
      }));
      expect(isChamberSolved(chamber, solvedTiles)).toBe(true);
      expect(getEnergizedTiles(chamber, solvedTiles).has(chamber.exitIndex)).toBe(true);
      expect(getHintTileIndex(solvedTiles)).toBeNull();
      expect(getHintTileIndex(solvedTiles, chamber)).toBeNull();
    }
  });

  it("rotates tiles 90 degrees clockwise and returns hints when unsolved", () => {
    const first = LOGIC_CHAMBERS[0].tiles[0];
    expect(rotateLogicTile(first).rotation).toBe((first.rotation + 90) % 360);
    expect(getHintTileIndex(LOGIC_CHAMBERS[0].tiles)).not.toBeNull();
  });

  it("hints only tiles along the true solution path and solves every chamber step-by-step", () => {
    for (const chamber of LOGIC_CHAMBERS) {
      const path = getSolutionPath(chamber);
      expect(path[0]).toBe(chamber.entryIndex);
      expect(path[path.length - 1]).toBe(chamber.exitIndex);

      let working = chamber.tiles.map((t) => ({ ...t }));
      let safety = 0;
      while (!isChamberSolved(chamber, working) && safety < 64) {
        const hint = getHintTileIndex(working, chamber);
        expect(hint).not.toBeNull();
        expect(path).toContain(hint!);
        working = working.map((tile, i) => (i === hint ? rotateLogicTile(tile) : tile));
        safety += 1;
      }
      expect(isChamberSolved(chamber, working)).toBe(true);
    }
  });

  it("never hints decoy tiles in Chamber 2 screenshot state (points directly to node 5)", () => {
    const chamber2 = LOGIC_CHAMBERS[1];
    const screenshotRotations = [270, 180, 180, 0, 270, 90, 90, 90, 180] as const;
    const screenshotTiles = chamber2.tiles.map((tile, i) => ({
      ...tile,
      rotation: screenshotRotations[i],
    }));

    expect(isChamberSolved(chamber2, screenshotTiles)).toBe(false);
    // Index 4 (Node 5) is the next unsolved tile on [0, 1, 4, 5, 8], not decoy index 2 (Node 3).
    expect(getHintTileIndex(screenshotTiles, chamber2)).toBe(4);
  });
});
