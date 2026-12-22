import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");

describe("Main Lab Hub route integration", () => {
  it("uses MainLabHub for the intro route instead of the legacy HomeScreen", () => {
    expect(appSource).toContain('import MainLabHub, { type WelcomeStage } from "./MainLabHub";');
    expect(appSource).toContain('screen === "intro" || screen === "playground" ? "hub-shell" : "shell"');
    expect(appSource).toContain('{screen === "intro" && <MainLabHub');
    expect(appSource).not.toContain('import HomeScreen from "./HomeScreen";');
  });

  it("keeps the greeting independent and transitions to the menu after eight seconds", () => {
    expect(appSource).toContain('useState<WelcomeStage>("start")');
    expect(appSource).toContain('if (welcomeStage !== "birthday") return;');
    expect(appSource).toContain('setTimeout(() => setWelcomeStage("menu"), 8000)');
    expect(appSource).toContain('stage={welcomeStage}');
  });

  it("routes to the playground and renders the approved challenges in order", () => {
    expect(appSource).toContain('onPlayground={() => { music.stop(); setScreen("playground"); }}');
    expect(appSource).toContain('screen === "playground" && <section className="playground-screen"');
    const labels = ["سُوبَر دُودُو بْروز", "أَعْضَاءُ الفَضَاءِ", "هُنَا وَلَا هُنَاكَ", "عِفْرِيتُ الأَسْفَلْتِ", "بِسْكُوتُ الخُطُوطِ"];
    const listStart = appSource.indexOf("const playgroundChallenges = [");
    const positions = labels.map((label) => appSource.indexOf(label, listStart));
    expect(positions.every((position) => position >= listStart)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
    expect(appSource).toContain('className="playground-back"');
    expect(appSource).not.toContain("playground-placeholder");
    expect(appSource).toContain('libraryOnly hasAdventureProgress={Boolean(checkpoint)}');
  });
});
