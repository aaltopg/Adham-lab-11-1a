import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const cases = [
  {
    label: "space shooter",
    component: "./SpaceShooterMiniGame.tsx",
    scene: "../game/scenes/AsteroidGardenScene.ts",
  },
  {
    label: "moonlit burrows",
    component: "./MoonlitBurrowMiniGame.tsx",
    scene: "../game/scenes/MoonlitBurrowScene.ts",
  },
  {
    label: "moonlit maze",
    component: "./MoonlitHedgeMazeMiniGame.tsx",
    scene: "../game/scenes/MoonlitHedgeMazeScene.ts",
  },
] as const;

describe("Phaser scene lifecycle integration", () => {
  it.each(cases)("only exposes the $label scene to controls after it is ready", ({ component, scene }) => {
    const componentSource = readFileSync(new URL(component, import.meta.url), "utf8");
    const sceneSource = readFileSync(new URL(scene, import.meta.url), "utf8");

    expect(componentSource).not.toMatch(/scene\.events\.(?:once|on)\(/);
    expect(componentSource).toMatch(/const onReady = \(\) => \{[\s\S]*?sceneRef\.current = scene;[\s\S]*?setReady\(true\)/);
    expect(sceneSource).toMatch(/this\.events\.emit\("ready"\);\s*this\.callbacks\?\.onReady\?\.\(\);/);
  });
});
