import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
const hubStyles = readFileSync(new URL("./main-lab-hub.css", import.meta.url), "utf8");
const androidActivitySource = readFileSync(new URL("../../android/app/src/main/java/com/topg/adhamlab11/MainActivity.java", import.meta.url), "utf8");

describe("Main Lab Hub route integration", () => {
  it("uses the animated lab only for first launch and keeps MainLabHub for later welcome stages", () => {
    expect(appSource).toContain('import MainLabHub, { type WelcomeStage } from "./MainLabHub";');
    expect(appSource).toContain('import AnimatedMainMenuStage from "./AnimatedMainMenuStage";');
    expect(appSource).toContain('screen === "intro" || screen === "playground" ? "hub-shell" : "shell"');
    expect(appSource).toContain('{screen === "intro" && welcomeStage === "start" && <AnimatedMainMenuStage');
    expect(appSource).toContain('{screen === "intro" && welcomeStage !== "start" && <MainLabHub');
    expect(appSource).not.toContain('import HomeScreen from "./HomeScreen";');
  });

  it("keeps the greeting independent, plays local audio on START, and transitions after eight seconds", () => {
    expect(appSource).toContain('useState<WelcomeStage>("start")');
    expect(appSource).toContain('if (welcomeStage !== "birthday") return;');
    expect(appSource).toContain('setTimeout(() => setWelcomeStage("menu"), 8000)');
    expect(appSource).toContain("stage={welcomeStage}");
    expect(appSource).toContain('onPlay={() => { music.start(); sound.playFireworks(); setWelcomeStage("birthday"); }}');
    const openChapter = appSource.slice(appSource.indexOf("const openChapter ="), appSource.indexOf("const openPortals ="));
    expect(openChapter).toContain("music.start();");
    expect(openChapter).not.toContain("music.stop()");
  });

  it("connects Super Dodo Bros to the developed Icy Tower game", () => {
    expect(appSource).toContain('challenge.icon === "bros" ? <button type="button"');
    expect(appSource).toContain('onClick={() => setScreen("icy-tower-game")}');
    expect(appSource).not.toContain('screen === "jumper-prototype"');
    expect(appSource).toContain('screen === "playing" && ready && <TouchControls');
    expect(appSource).toContain('FirstTimeGameTutorial gameId="super-dodo-bros"');
  });

  it("returns Super Dodo gameplay to Playground while preserving other menu routes", () => {
    expect(appSource).toContain('const returnsToPlayground = screen === "playing" || screen === "mini-game" || screen === "icy-tower-game";');
    expect(appSource).toContain('onClick={handleAppBack} aria-label={returnsToPlayground ? "العودة للملعب" : "العودة للقائمة الرئيسية"}');
    expect(appSource).toContain('aria-label={returnsToPlayground ? "العودة للملعب" : "العودة للقائمة الرئيسية"}');
  });

  it("routes Android system Back through app navigation and prevents exiting at the start screen", () => {
    expect(androidActivitySource).toContain("new OnBackPressedCallback(true)");
    expect(androidActivitySource).toContain('triggerDocumentJSEvent("adhamlabbackbutton")');
    expect(appSource).toContain('document.addEventListener("adhamlabbackbutton", handleAppBack)');
    expect(appSource).toContain('back({ screen: "intro", welcomeStage: "start" })');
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
    expect(appSource).toContain('screen === "space-game" && <LazyFeature><SpaceShooterMiniGame onBack={handleAppBack} /></LazyFeature>');
    expect(appSource).toContain('screen === "space-game" ||');
  });

  it("connects Icy Tower to the playable scene, original APK art, and Playground back route", () => {
    expect(appSource).toContain('challenge.icon === "bros" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("icy-tower-game")}');
    expect(appSource).toContain('screen === "icy-tower-game" && <LazyFeature><IcyTowerMiniGame onBack={handleAppBack} /></LazyFeature>');
    const icyScene = readFileSync(new URL("../game/scenes/IcyTowerScene.ts", import.meta.url), "utf8");
    const icyMiniGame = readFileSync(new URL("./IcyTowerMiniGame.tsx", import.meta.url), "utf8");
    expect(icyScene).toContain('"/assets/adham-run.png"');
    expect(icyScene).toContain('"/assets/adham-jump.png"');
    expect(icyScene).toContain("this.jumpQueued = false");
    expect(icyScene).toContain("private onPointerMove(pointer: Phaser.Input.Pointer)");
    expect(icyMiniGame).toContain('src="/assets/icy-tower/jump-button.png"');
    expect(icyMiniGame).toContain("onPointerDown={pressJump}");
    expect(icyMiniGame).toContain("sceneRef.current?.pressJump()");
    expect(icyMiniGame).toContain("اسحب داخل مساحة اللعب للتحرك، واضغط زر JUMP للقفز");
    expect(icyScene).toContain("this.worldWidth = size.width");
    expect(existsSync(new URL("../../public/assets/adham-run.png", import.meta.url))).toBe(true);
    expect(existsSync(new URL("../../public/assets/adham-jump.png", import.meta.url))).toBe(true);
    expect(existsSync(new URL("../../public/assets/icy-tower/jump-button.png", import.meta.url))).toBe(true);
  });

  it("connects «here or there» to the playable moonlit burrow game and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "here-there" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("burrow-game")}');
    expect(appSource).toContain('screen === "burrow-game" && <LazyFeature><MoonlitBurrowMiniGame onBack={handleAppBack} /></LazyFeature>');
    expect(appSource).toContain('screen === "burrow-game" ||');
  });

  it("connects «asphalt» to the existing highway game and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "asphalt" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("asphalt-game")}');
    expect(appSource).toContain('screen === "asphalt-game" && <LazyFeature><TurboHighwayMiniGame initialTheme="highway" onBack={handleAppBack} /></LazyFeature>');
    expect(appSource).toContain('screen === "highway-game" && <LazyFeature><TurboHighwayMiniGame initialTheme={highwayTheme} onBack={handleAppBack} /></LazyFeature>');
  });

  it("connects «biscuit lines» to the playable moonlit garden maze and returns to the playground", () => {
    expect(appSource).toContain('challenge.icon === "lines" ? <button');
    expect(appSource).toContain('onClick={() => setScreen("maze-game")}');
    expect(appSource).toContain('screen === "maze-game" && <LazyFeature><MoonlitHedgeMazeMiniGame onBack={handleAppBack} /></LazyFeature>');
    expect(appSource).toContain('screen === "maze-game" ||');
  });

  it("routes to the playground and renders the approved challenges in order", () => {
    expect(appSource).toContain('onPlayground={() => { music.start(); setScreen("playground"); }}');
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

  it("uses the local soundtrack and fireworks audio with animated birthday text and no audio explanation", () => {
    const hub = readFileSync(new URL("./MainLabHub.tsx", import.meta.url), "utf8");
    const music = readFileSync(new URL("./useAdventureMusic.ts", import.meta.url), "utf8");
    const sound = readFileSync(new URL("./useGameSound.ts", import.meta.url), "utf8");
    const start = readFileSync(new URL("./AnimatedMainMenuStage.tsx", import.meta.url), "utf8");
    expect(hub).toContain("BirthdayFireworks");
    expect(hubStyles).toContain("birthday-line-arrive");
    expect(music).toContain("/assets/audio/super-dodo-inspired-calm-theme.mp3");
    expect(sound).toContain("/assets/audio/celebration-firework-sfx.mp3");
    expect(sound).toContain('localStorage.getItem(SOUND_KEY) !== "off"');
    expect(existsSync(new URL("../../public/assets/audio/super-dodo-inspired-calm-theme.mp3", import.meta.url))).toBe(true);
    expect(existsSync(new URL("../../public/assets/audio/celebration-firework-sfx.mp3", import.meta.url))).toBe(true);
    expect(hub).not.toMatch(/audio.{0,30}(label|indicator|شرح)|(?:label|indicator|شرح).{0,30}audio/i);
    expect(start).not.toContain("amm-rotate-badge");
    expect(start).not.toContain("amm-status-line");
    expect(start).not.toContain("انقر على أدهم للشقلبة");
    expect(start).not.toContain("شقلبة خلفية 360°!");
  });

  it("unifies Phaser mini-game loading copy and gates controls until each scene is ready", () => {
    const space = readFileSync(new URL("./SpaceShooterMiniGame.tsx", import.meta.url), "utf8");
    const spaceScene = readFileSync(new URL("../game/scenes/GalaxyShooterScene.ts", import.meta.url), "utf8");
    const burrow = readFileSync(new URL("./MoonlitBurrowMiniGame.tsx", import.meta.url), "utf8");
    const maze = readFileSync(new URL("./MoonlitHedgeMazeMiniGame.tsx", import.meta.url), "utf8");
    for (const source of [space, burrow, maze]) {
      expect(source).toContain("<GameLoadingMessage />");
      expect(source).toContain("FirstTimeGameTutorial");
    }
    expect(space).not.toContain("space-shooter__controls");
    expect(space).toContain("المس الشاشة ليبدأ إطلاق النار، واسحب السفينة");
    expect(spaceScene).toContain('this.input.on("pointerdown", this.onPointerDown)');
    expect(spaceScene).toContain('this.input.on("pointermove", this.onPointerMove)');
    expect(spaceScene).toContain('this.input.on("pointerup", this.onPointerUp)');
    expect(maze).toContain('{ready && <nav className="moonlit-hedge-maze__controls"');
    expect(burrow).toContain('gameId="moonlit-burrow"');
    expect(appSource).toContain('<div className="loading" hidden={ready || gameLoadError}><GameLoadingMessage /></div>');
  });

  it("uses the dedicated Galaxy Shooter port with supplied visuals and pointer-only firing", () => {
    const wrapper = readFileSync(new URL("./SpaceShooterMiniGame.tsx", import.meta.url), "utf8");
    const galaxy = readFileSync(new URL("../game/scenes/GalaxyShooterScene.ts", import.meta.url), "utf8");
    const galaxyRules = readFileSync(new URL("../game/galaxyShooterRules.ts", import.meta.url), "utf8");
    expect(wrapper).toContain('import { GalaxyShooterScene } from "../game/scenes/GalaxyShooterScene";');
    expect(galaxy).toContain('const ASSET_ROOT = "/assets/galaxy-shooter"');
    expect(galaxy).toContain('`${ASSET_ROOT}/stage1.jpg`');
    expect(galaxy).toContain('`${ASSET_ROOT}/player_ship.png`');
    expect(galaxy).toContain('`${ASSET_ROOT}/aerolite1-clean.png`');
    expect(galaxy).toContain('`${ASSET_ROOT}/aerolite2-clean.png`');
    expect(galaxy).toContain('this.load.image("galaxy-smoke", `${ASSET_ROOT}/yunshi.png`)');
    expect(galaxy).not.toContain("ft_plane.png");
    expect(galaxyRules).toContain("GALAXY_SHIELD_DURATION_MS = 10_000");
    expect(galaxy).toContain('this.load.image("galaxy-shield-ring", `${ASSET_ROOT}/shield-ring.png`)');
    expect(galaxy).toContain("const ratio = getShieldRatio(shieldRemaining)");
    expect(galaxy).toContain("this.shieldBubble.fillStyle(0x2caed9, 0.14 * ratio).fillCircle(x, y, 45)");
    expect(galaxy).toContain("this.shieldRing.setPosition(x, y).setAlpha(0.9 * ratio)");
    expect(galaxy).toContain('this.load.image("galaxy-stage1-boss", `${ASSET_ROOT}/boss-stage1.png`)');
    expect(galaxy).toContain('this.load.image("galaxy-stage1-boss-glow", `${ASSET_ROOT}/boss-stage1-glow.png`)');
    expect(galaxy).toContain("this.boss.glow.setPosition(bossX, bossY)");
    expect(galaxy).toContain("const maxHits = 2 ** tier");
    expect(galaxy).toContain("this.spawnRock(rock.tier - 1, false, { x: rock.x - childOffset, y: rock.y })");
    expect(galaxy).toContain("this.spawnRock(rock.tier - 1, false, { x: rock.x + childOffset, y: rock.y })");
    expect(galaxy).toContain("this.activePointerId !== null && this.elapsedMs >= this.nextShotAt");
    expect(galaxy).toContain("this.activePointerId = null");
  });
});
