import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");

describe("Main Lab Hub route integration", () => {
  it("uses MainLabHub for the intro route instead of the legacy HomeScreen", () => {
    expect(appSource).toContain('import MainLabHub from "./MainLabHub";');
    expect(appSource).toContain('screen === "intro" ? "hub-shell" : "shell"');
    expect(appSource).toContain('{screen === "intro" && <MainLabHub');
    expect(appSource).not.toContain('import HomeScreen from "./HomeScreen";');
  });
});
