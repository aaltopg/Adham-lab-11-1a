import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
const hubStyles = readFileSync(new URL("./main-lab-hub.css", import.meta.url), "utf8");

describe("Main Lab Hub route integration", () => {
  it("uses the animated lab only for first launch and keeps MainLabHub for later welcome stages", () => {
    expect(appSource).toContain('import MainLabHub, { type WelcomeStage } from "./MainLabHub";');
    expect(appSource).toContain('import AnimatedMainMenuStage from "./AnimatedMainMenuStage";');
    expect(appSource).toContain('screen === "intro" || screen === "playground" ? "hub-shell" : "shell"');
    expect(appSource).toContain('{screen === "intro" && welcomeStage === "start" && <AnimatedMainMenuStage');
    expect(appSource).toContain('{screen === "intro" && welcomeStage !== "start" && <MainLabHub');
    expect(appSource).not.toContain('import HomeScreen from "./HomeScreen";');
  });

  it("keeps the greeting independent and transitions to the menu after eight seconds", () => {
    expect(appSource).toContain('useState<WelcomeStage>("start")');
    expect(appSource).toContain('if (welcomeStage !== "birthday") return;');
    expect(appSource).toContain('setTimeout(() => setWelcomeStage("menu"), 8000)');
    expect(appSource).toContain('stage={welcomeStage}');
    expect(appSource).toContain('onPlay={() => setWelcomeStage("birthday")}');
  });

  it("connects Super Dodo Bros to its playable screen through a keyboard-accessible button", () => {
    expect(appSource).toContain('challenge.icon === "bros" ? <button type="button"');
    expect(appSource).toContain('onClick={() => setScreen("playing")}');
  });

  it("renders compact Playground rows in portrait and short landscape layouts", () => {
    expect(appSource.match(/className="playground-challenge__arrow"/g)?.length).toBeGreaterThanOrEqual(5);
    expect(hubStyles).toContain("gap: 7px;");
    expect(hubStyles).toContain("min-height: 55px;");
    expect(hubStyles).toContain("@media (orientation: landscape) and (max-height: 500px)");
    expect(hubStyles).toContain("min-height: 31px;");
  });

  it("connects the space challenge to its playable screen and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "space" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("space-game")}');
    expect(appSource).toContain('screen === "space-game" && <LazyFeature><SpaceShooterMiniGame onBack={() => setScreen("playground")} /></LazyFeature>');
    expect(appSource).toContain('screen === "space-game" ||');
  });

  it("connects «here or there» to the playable moonlit burrow game and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "here-there" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("burrow-game")}');
    expect(appSource).toContain('screen === "burrow-game" && <LazyFeature><MoonlitBurrowMiniGame onBack={() => setScreen("playground")} /></LazyFeature>');
    expect(appSource).toContain('screen === "burrow-game" ||');
  });

  it("connects «asphalt» to the existing highway game and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "asphalt" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("asphalt-game")}');
    expect(appSource).toContain('screen === "asphalt-game" && <LazyFeature><TurboHighwayMiniGame initialTheme="highway" onBack={() => setScreen("playground")} /></LazyFeature>');
    expect(appSource).toContain('screen === "highway-game" && <LazyFeature><TurboHighwayMiniGame initialTheme={highwayTheme} onBack={() => setScreen("portals")} /></LazyFeature>');
  });

  it("connects «biscuit lines» to the playable moonlit garden maze and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "lines" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("maze-game")}');
    expect(appSource).toContain('screen === "maze-game" && <LazyFeature><MoonlitHedgeMazeMiniGame onBack={() => setScreen("playground")} /></LazyFeature>');
    expect(appSource).toContain('screen === "maze-game" ||');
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
