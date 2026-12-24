import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { updateBestShards } from "../game/rules";
import type { AdhamScene, AdhamSceneSnapshot } from "../game/scenes/AdhamScene";
import { loadProgress, saveProgress, loadCheckpoint, saveCheckpoint, clearCheckpoint, subscribeCheckpoint, type GameProgress, type AdventureCheckpoint, type AdventureScreen } from "../storage/progress";
import { ADHAM_MVP_STORY, StoryEngine } from "../content/story";
import LazyFeature from "./LazyFeature";
const BridgeBuilderMiniGame = lazy(() => import("./BridgeBuilderMiniGame"));
const PatternMiniGame = lazy(() => import("./PatternMiniGame"));
const SequenceMiniGame = lazy(() => import("./SequenceMiniGame"));
const WindGliderMiniGame = lazy(() => import("./WindGliderMiniGame"));
import SceneBackdrop from "./SceneBackdrop";
import ChapterProgress from "./ChapterProgress";
import TouchControls from "./TouchControls";
import { useGameSound } from "./useGameSound";
import MainLabHub, { type WelcomeStage } from "./MainLabHub";
import AnimatedMainMenuStage from "./AnimatedMainMenuStage";
import type { PortalIndex } from "./PortalScreen";
import { canOpenFamilyMessage, shouldClearAdventureCheckpointForPortal } from "./adventureRules";
const PortalScreen = lazy(() => import("./PortalScreen"));
import { useAdventureMusic } from "./useAdventureMusic";
import MusicVolume from "./MusicVolume";
import GameLoadingMessage from "./GameLoadingMessage";
import FirstTimeGameTutorial from "./FirstTimeGameTutorial";
import { AppBackStack } from "./AppBackStack";
const CarGarage = lazy(() => import("./CarGarage"));
const CreatorStudio = lazy(() => import("./CreatorStudio"));
const CircuitPuzzleMiniGame = lazy(() => import("./CircuitPuzzleMiniGame"));
const VisualPreviewHub = lazy(() => import("./VisualPreviewHub"));
const BirthdayStage = lazy(() => import("./BirthdayStage"));
const VisualVaultStage = lazy(() => import("./VisualVaultStage"));
const LogicCoreStage = lazy(() => import("./LogicCoreStage"));
const InventionGalleryStage = lazy(() => import("./InventionGalleryStage"));
const TurboHighwayMiniGame = lazy(() => import("./TurboHighwayMiniGame"));
const RobotiBoardGame = lazy(() => import("./RobotiBoardGame"));
const EnchantedForestBoardGame = lazy(() => import("./EnchantedForestBoardGame"));
const SpaceShooterMiniGame = lazy(() => import("./SpaceShooterMiniGame"));
const MoonlitBurrowMiniGame = lazy(() => import("./MoonlitBurrowMiniGame"));
const MoonlitHedgeMazeMiniGame = lazy(() => import("./MoonlitHedgeMazeMiniGame"));
const IcyTowerMiniGame = lazy(() => import("./IcyTowerMiniGame"));

const EMPTY_PROGRESS: GameProgress = { bestShards: 0, completed: false };
const ignoreStartNavigation = () => {};
type PlaygroundIconName = "bros" | "space" | "here-there" | "asphalt" | "lines" | "icy-tower";
const playgroundChallenges: { name: string; icon: PlaygroundIconName }[] = [
  { name: "سُوبَر دُودُو بْروز", icon: "bros" },
  { name: "أَعْضَاءُ الفَضَاءِ", icon: "space" },
  { name: "هُنَا وَلَا هُنَاكَ", icon: "here-there" },
  { name: "عِفْرِيتُ الأَسْفَلْتِ", icon: "asphalt" },
  { name: "بِسْكُوتُ الخُطُوطِ", icon: "lines" },
];

function PlaygroundChallengeIcon({ icon }: { icon: PlaygroundIconName }) {
  return <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
    {icon === "bros" && <>
      <g className="playground-icon__cyan"><path d="M58 15v66M68 15v66M58 26h10M58 38h10M58 50h10M58 62h10M58 74h10"/><path d="m15 36 22-13 20 12-22 13zM15 53l22-13 20 12-22 13zM15 70l22-13 20 12-22 13z"/><path d="m26 36 11-7 10 6-11 7zM26 53l11-7 10 6-11 7zM26 70l11-7 10 6-11 7z"/></g>
      <path className="playground-icon__gold" d="M77 14v8m-4-4h8"/>
    </>}
    {icon === "space" && <>
      <g className="playground-icon__cyan"><path d="M48 13c11 10 17 24 17 39L48 69 31 52c0-15 6-29 17-39z"/><path d="m31 39-12 10 4 15 14-10M65 39l12 10-4 15-14-10M40 68l8 13 8-13"/><circle cx="48" cy="39" r="6"/></g>
      <path className="playground-icon__gold" d="M76 13v10m-5-5h10"/><circle className="playground-icon__gold-fill" cx="25" cy="75" r="2.5"/><circle className="playground-icon__gold-fill" cx="69" cy="77" r="2.5"/>
    </>}
    {icon === "here-there" && <>
      <g className="playground-icon__cyan"><path d="M19 63c0-7 13-10 29-10s29 3 29 10v8H19z"/><path d="M34 58V40c0-10 6-17 14-17s14 7 14 17v18M26 50h-8m60 0h-8M14 73h68"/><circle cx="42" cy="41" r="2.5"/><circle cx="54" cy="41" r="2.5"/><path d="M45 49h6"/></g>
      <path className="playground-icon__gold" d="M67 18l4 5 6 1-5 4 1 6-6-3-5 3 1-6-5-4 6-1z"/>
    </>}
    {icon === "asphalt" && <>
      <g className="playground-icon__cyan"><path d="M18 80V18m60 62V18M18 29h60M18 68h60"/><path d="M48 24c-10 0-15 7-15 17v20c0 12 5 18 15 18s15-6 15-18V41c0-10-5-17-15-17zM38 43h20M39 62h18"/></g>
      <path className="playground-icon__gold" d="M26 20h8m28 0h8M25 76h9m28 0h9"/><circle className="playground-icon__gold-fill" cx="48" cy="52" r="3"/>
    </>}
    {icon === "lines" && <>
      <g className="playground-icon__cyan"><path d="M17 20h62v56H17zM17 35h17v12h15V35h14v26h14M34 20v15m15-15v12m15-12v15M34 47v14h15v15m29-26H64m-15 0H34"/></g>
      <path className="playground-icon__gold" d="m48 12 5 5-5 5-5-5z"/><circle className="playground-icon__gold-fill" cx="70" cy="59" r="3.5"/>
    </>}
    {icon === "icy-tower" && <>
      <g className="playground-icon__cyan"><path d="M27 80V17h42v63M20 80h56M36 30h8m10 0h8M36 46h8m10 0h8M36 62h8m10 0h8M46 80V68h5v12"/></g>
      <path className="playground-icon__gold" d="M76 15v10m-5-5h10m-8-3 6 6m0-6-6 6"/>
    </>}
  </svg>;
}

type Screen = "intro" | "portals" | "playground" | "garage" | "studio" | "birthday" | "visual-vault" | "logic-core" | "gallery" | "highway-game" | "asphalt-game" | "roboti-game" | "forest-game" | "space-game" | "burrow-game" | "maze-game" | "icy-tower-game" | AdventureScreen;
type LockableScreenOrientation = ScreenOrientation & { lock?: (orientation: "portrait") => Promise<void> };

function GameApp() {
  const sound = useGameSound();
  const music = useAdventureMusic();
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AdhamScene | null>(null);
  const pendingSceneSnapshotRef = useRef<AdhamSceneSnapshot | undefined>(undefined);
  const pendingSaveRef = useRef<GameProgress | null>(null);
  const savedSinceMountRef = useRef(false);
  const [shards, setShards] = useState(0);
  const [sceneSnapshot, setSceneSnapshot] = useState<AdhamSceneSnapshot | undefined>(undefined);
  const [progress, setProgress] = useState<GameProgress>(EMPTY_PROGRESS);
  const [ready, setReady] = useState(false);
  const [saveAvailable, setSaveAvailable] = useState(true);
  const [retryAvailable, setRetryAvailable] = useState(false);
  const [gameLoadError, setGameLoadError] = useState(false);
  const [gameAttempt, setGameAttempt] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const storyRef = useRef(new StoryEngine(ADHAM_MVP_STORY));
  const [screen, setScreen] = useState<Screen>("intro");
  const [welcomeStage, setWelcomeStage] = useState<WelcomeStage>("start");
  const [startLanguage, setStartLanguage] = useState<"ar" | "en">("ar");
  const [portalInitial, setPortalInitial] = useState<PortalIndex | null>(null);
  const [storyNode, setStoryNode] = useState(storyRef.current.getCurrentNode());
  const [strengthBadge, setStrengthBadge] = useState<string | null>(null);
  const [windRoute, setWindRoute] = useState<"watch" | "gust">("watch");
  const [bridgeApproach, setBridgeApproach] = useState<"wide-base" | "side-brace">("wide-base");
  const [highwayTheme, setHighwayTheme] = useState<"highway" | "canyon" | "city">("highway");
  const [checkpoint, setCheckpoint] = useState<AdventureCheckpoint | null>(null);
  const [checkpointError, setCheckpointError] = useState(false);
  const backStackRef = useRef(new AppBackStack<Screen, WelcomeStage>({ screen: "intro", welcomeStage: "start" }));

  const handleAppBack = useCallback(() => {
    const destination = backStackRef.current.back({ screen: "intro", welcomeStage: "start" });
    if (!destination) return;
    setScreen(destination.screen);
    setWelcomeStage(destination.welcomeStage);
  }, []);

  useEffect(() => {
    backStackRef.current.transition({ screen, welcomeStage });
  }, [screen, welcomeStage]);

  useEffect(() => {
    document.addEventListener("adhamlabbackbutton", handleAppBack);
    return () => document.removeEventListener("adhamlabbackbutton", handleAppBack);
  }, [handleAppBack]);

  useEffect(() => {
    const syncFullscreen = () => {
      const fullscreen = Boolean(document.fullscreenElement);
      setIsFullscreen(fullscreen);
      if (!fullscreen) window.screen.orientation?.unlock();
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  useEffect(() => {
    music.start();
    return () => music.stop();
  }, [music.start, music.stop]);

  useEffect(() => {
    if (welcomeStage !== "birthday") return;
    const timer = window.setTimeout(() => setWelcomeStage("menu"), 8000);
    return () => window.clearTimeout(timer);
  }, [welcomeStage]);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        window.screen.orientation?.unlock();
        setFullscreenMessage("");
        return;
      }

      await document.documentElement.requestFullscreen();
      const orientation = window.screen.orientation as LockableScreenOrientation | undefined;
      if (orientation && typeof orientation.lock === "function") {
        try {
          await orientation.lock("portrait");
          setFullscreenMessage("تم ملء الشاشة وتثبيت الوضع الطولي.");
        } catch {
          setFullscreenMessage("تم ملء الشاشة. جرّب تدوير الهاتف للوضع الطولي لأفضل تجربة.");
        }
      } else {
        setFullscreenMessage("تم ملء الشاشة. الوضع الأفقي متاح إذا احتجت مساحة أكبر.");
      }
    } catch {
      setFullscreenMessage("المتصفح لم يسمح بملء الشاشة؛ تقدر تكمل اللعب بالوضعين.");
    }
  };

  const persistProgress = (next: GameProgress) => {
    savedSinceMountRef.current = true;
    pendingSaveRef.current = next;
    void saveProgress(next).then(() => {
      if (pendingSaveRef.current === next) pendingSaveRef.current = null;
      const hasPendingSave = pendingSaveRef.current !== null;
      setSaveAvailable(!hasPendingSave);
      setRetryAvailable(hasPendingSave);
    }).catch(() => {
      setSaveAvailable(false);
      setRetryAvailable(true);
    });
  };

  const retrySave = () => {
    const pending = pendingSaveRef.current;
    if (!pending) return;
    void saveProgress(pending).then(() => {
      if (pendingSaveRef.current === pending) pendingSaveRef.current = null;
      const hasPendingSave = pendingSaveRef.current !== null;
      setSaveAvailable(!hasPendingSave);
      setRetryAvailable(hasPendingSave);
    }).catch(() => {
      setSaveAvailable(false);
      setRetryAvailable(true);
    });
  };

  useEffect(() => {
    let active = true;
    let checkpointRead = 0;
    const syncCheckpoint = () => {
      const request = ++checkpointRead;
      void loadCheckpoint().then((saved) => {
        if (!active || request !== checkpointRead) return;
        const valid = saved && Object.hasOwn(ADHAM_MVP_STORY.nodes, saved.nodeId) ? saved : null;
        setCheckpoint(valid?.screen === "ending" && valid.completed !== true ? { ...valid, screen: "memory-game" } : valid);
      });
    };
    syncCheckpoint();
    const unsubscribeCheckpoint = subscribeCheckpoint(() => syncCheckpoint());
    void loadProgress().then((loaded) => {
      if (!active || savedSinceMountRef.current) return;
      if (loaded.status === "ok") {
        setProgress(loaded.progress);
        setSaveAvailable(true);
      } else {
        setSaveAvailable(false);
      }
    });
    return () => { active = false; unsubscribeCheckpoint(); };
  }, []);

  useEffect(() => {
    if (
      screen === "intro" ||
      screen === "portals" ||
      screen === "playground" ||
      screen === "space-game" ||
      screen === "burrow-game" ||
      screen === "maze-game" ||
      screen === "icy-tower-game" ||
      screen === "garage" ||
      screen === "studio" ||
      screen === "birthday" ||
      screen === "visual-vault" ||
      screen === "logic-core" ||
      screen === "gallery" ||
      screen === "highway-game" ||
      screen === "asphalt-game" ||
      screen === "roboti-game" ||
      screen === "forest-game"
    ) return;
    let active = true;
    const next: AdventureCheckpoint = {
      screen, nodeId: storyNode.id, strengthBadge, windRoute, bridgeApproach,
      ...(sceneSnapshot ? { sceneSnapshot } : {}),
      ...(screen === "ending" ? { completed: true } : {}),
    };
    void saveCheckpoint(next).then(() => {
      if (active) { setCheckpoint(next); setCheckpointError(false); }
    }).catch(() => { if (active) setCheckpointError(true); });
    return () => { active = false; };
  }, [screen, storyNode.id, strengthBadge, windRoute, bridgeApproach, sceneSnapshot]);

  const resumeAdventure = () => {
    if (!checkpoint) return;
    if (!Object.hasOwn(ADHAM_MVP_STORY.nodes, checkpoint.nodeId)) {
      setCheckpoint(null);
      setCheckpointError(true);
      return;
    }
    if (checkpoint.screen === "playing" || checkpoint.screen === "mini-game") music.start();
    storyRef.current = new StoryEngine(ADHAM_MVP_STORY, checkpoint.nodeId);
    setStoryNode(storyRef.current.getCurrentNode());
    setStrengthBadge(checkpoint.strengthBadge);
    setWindRoute(checkpoint.windRoute);
    setBridgeApproach(checkpoint.bridgeApproach);
    pendingSceneSnapshotRef.current = checkpoint.sceneSnapshot;
    setSceneSnapshot(checkpoint.sceneSnapshot);
    setShards(checkpoint.sceneSnapshot?.shards ?? 0);
    setScreen(checkpoint.screen);
  };

  useEffect(() => {
    if (screen !== "playing") return;

    let active = true;
    let game: import("phaser").Game | undefined;
    const orientation = window.matchMedia("(orientation: portrait)");
    const handleOrientationChange = () => {
      const snapshot = sceneRef.current?.getSnapshot() ?? pendingSceneSnapshotRef.current;
      pendingSceneSnapshotRef.current = snapshot;
      if (snapshot) { setSceneSnapshot(snapshot); setShards(snapshot.shards); }
      setGameAttempt((attempt) => attempt + 1);
    };
    orientation.addEventListener("change", handleOrientationChange);
    setReady(false);
    setGameLoadError(false);

    const initialize = async () => {
      const [{ default: Phaser }, { createGameConfig }] = await Promise.all([
        import("phaser"),
        import("../game/config"),
      ]);

      // Read the existing save before gameplay can emit any save events.
      // If the read fails, gameplay remains available but writes stay disabled.
      const loaded = await loadProgress();
      if (!active) return;

      const canSave = loaded.status === "ok";
      const initialProgress = canSave ? loaded.progress : EMPTY_PROGRESS;
      setProgress(initialProgress);
      setSaveAvailable(canSave);

      if (!hostRef.current) return;
      const snapshot = pendingSceneSnapshotRef.current;
      game = new Phaser.Game(createGameConfig(hostRef.current, snapshot));
      game.events.once("ready", () => {
        if (!active) game?.destroy(true);
      });
      game.events.on("adham-load-error", () => {
        if (active) setGameLoadError(true);
      });

      game.events.once("adham-scene-ready", (scene: AdhamScene) => {
        if (!active) return;
        pendingSceneSnapshotRef.current = undefined;
        sceneRef.current = scene;
        setReady(true);

        scene.events.on("score", (score: number) => {
          if (!active) return;
          sound.play("collect");
          setShards(score);
          setSceneSnapshot(scene.getSnapshot());
          setProgress((previous) => {
            const next = {
              ...previous,
              bestShards: updateBestShards(previous.bestShards, score),
            };
            if (canSave) persistProgress(next);
            return next;
          });
        });

        scene.events.on("complete", () => {
          if (!active) return;
          sound.play("complete");
          setScreen("mini-game");
          setProgress((previous) => {
            const next = { ...previous, completed: true };
            if (canSave) persistProgress(next);
            return next;
          });
        });
      });
    };

    void initialize().catch(() => {
      if (active) setGameLoadError(true);
    });

    return () => {
      active = false;
      orientation.removeEventListener("change", handleOrientationChange);
      sceneRef.current = null;
      game?.destroy(true);
      game = undefined;
    };
  }, [screen, gameAttempt]);

  useEffect(() => {
    const release = () => sceneRef.current?.clearTouchInput();
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, []);

  const hold = (direction: "left" | "right" | "down" | "jump", pressed: boolean) => {
    sceneRef.current?.setTouchInput(direction, pressed);
  };

  const continueStory = (choiceId?: string) => {
    const engine = storyRef.current;
    if (choiceId) {
      if (!engine.choose(choiceId)) return;
      setStrengthBadge(choiceId === "curious" ? "فضول الباحث" : "إصرار المجرّب");
    }
    else if (!engine.advance()) return;
    const next = engine.getCurrentNode();
    if (next.sceneId === "game") {
      setScreen("playing");
    }
    else {
      setStoryNode(next);
      setScreen("story");
    }
  };

  const clearAdventureProgress = () => {
    setCheckpoint(null);
    setCheckpointError(false);
    void clearCheckpoint().catch(() => setCheckpointError(true));
    pendingSceneSnapshotRef.current = undefined;
    setSceneSnapshot(undefined);
    sceneRef.current = null;
    storyRef.current = new StoryEngine(ADHAM_MVP_STORY);
    setStoryNode(storyRef.current.getCurrentNode());
    setStrengthBadge(null);
    setWindRoute("watch");
    setBridgeApproach("wide-base");
    setShards(0);
    setReady(false);
    setGameLoadError(false);
  };

  const returnToMainMenu = () => {
    backStackRef.current.reset({ screen: "intro", welcomeStage: "menu" });
    setWelcomeStage("menu");
    setScreen("intro");
  };

  const openChapter = (chapter: number) => {
    if (!Number.isInteger(chapter) || chapter < 0 || chapter > 3) return;
    if (chapter === 3) {
      if (!canOpenFamilyMessage(checkpoint)) return;
      setScreen("ending");
      return;
    }
    music.start();
    setPortalInitial(chapter as PortalIndex);
    setScreen("portals");
  };

  const openPortals = () => {
    setPortalInitial(null);
    setScreen("portals");
  };

  const enterPortal = (index: PortalIndex, choice: number) => {
    if (![0, 1, 2, 3, 4, 5].includes(index) || ![0, 1].includes(choice)) return;
    if (!shouldClearAdventureCheckpointForPortal(index)) {
      setHighwayTheme(index === 3 && choice === 1 ? "city" : "highway");
      setScreen(index === 3 ? "highway-game" : index === 4 ? "roboti-game" : "forest-game");
      return;
    }
    setCheckpoint(null);
    setCheckpointError(false);
    void clearCheckpoint().catch(() => setCheckpointError(true));
    pendingSceneSnapshotRef.current = undefined;
    setSceneSnapshot(undefined);
    setShards(0);
    setReady(false);
    setGameLoadError(false);
    const engine = new StoryEngine(ADHAM_MVP_STORY);
    if (index === 0) {
      engine.choose(choice === 0 ? "curious" : "brave");
      engine.advance();
      setStrengthBadge(choice === 0 ? "فضول الباحث" : "إصرار المجرّب");
    } else {
      setStrengthBadge(null);
    }
    storyRef.current = engine;
    setStoryNode(engine.getCurrentNode());
    setWindRoute(index === 1 && choice === 1 ? "gust" : "watch");
    setBridgeApproach(index === 2 && choice === 1 ? "side-brace" : "wide-base");
    setHighwayTheme(index === 3 && choice === 1 ? "city" : "highway");
    setScreen(
      index === 0
        ? "playing"
        : index === 1
          ? "wind-game"
          : index === 2
            ? "bridge-game"
            : index === 3
              ? "highway-game"
              : index === 4
                ? "roboti-game"
                : "forest-game",
    );
  };

  const returnsToPlayground = screen === "playing" || screen === "mini-game" || screen === "icy-tower-game";

  return <main className={(screen === "intro" || screen === "playground" ? "hub-shell" : "shell") + (screen === "playing" ? " shell--gameplay" : "")} onClickCapture={(event) => {
    const target = event.target as Element;
    const button = target.closest("button");
    if (button && !button.disabled && !button.hasAttribute("data-sound-toggle")) sound.play("tap");
  }}>
    {! ["intro", "portals", "playground", "space-game", "burrow-game", "maze-game", "icy-tower-game", "garage", "studio", "birthday", "visual-vault", "logic-core", "gallery", "highway-game", "asphalt-game", "roboti-game", "forest-game"].includes(screen) && <header className="topbar">
      <div><span className="eyebrow">A BIRTHDAY QUEST</span><h1>ADHAM <b>LAB 11</b></h1></div>
      <div className="header-actions">
        <button className="fullscreen-toggle" onClick={handleAppBack} aria-label={returnsToPlayground ? "العودة للملعب" : "العودة للقائمة الرئيسية"}>{returnsToPlayground ? "↩ الملعب" : "⌂ القائمة"}</button>
        <button className="fullscreen-toggle" data-sound-toggle onClick={sound.toggle} aria-pressed={sound.enabled} aria-label={sound.enabled ? "إيقاف الصوت" : "تشغيل الصوت"}>{sound.enabled ? "♪ الصوت" : "♪ صامت"}</button>
        {(screen === "playing" || screen === "mini-game") && <button className="fullscreen-toggle" onClick={music.toggle} aria-pressed={music.enabled}>{music.enabled ? "♫ الموسيقى" : "♫ مكتومة"}</button>}
        {(screen === "playing" || screen === "mini-game") && <MusicVolume value={music.volume} onChange={music.changeVolume} />}
        <button className="fullscreen-toggle" onClick={() => void toggleFullscreen()} aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "تشغيل ملء الشاشة"} aria-pressed={isFullscreen}>{isFullscreen ? "↙ خروج" : "⛶ ملء الشاشة"}</button>
      </div>
      {screen === "playing" && <div className="score"><span>MUSHROOMS</span><strong>{shards.toString().padStart(2, "0")} <img src="/assets/super-dodo-mushroom.svg" alt="" aria-hidden="true" style={{ width: 26, height: 26, objectFit: "contain", verticalAlign: "middle" }} /></strong></div>}
    </header>}
    {screen !== "intro" && screen !== "portals" && screen !== "playground" && screen !== "playing" && screen !== "space-game" && screen !== "burrow-game" && screen !== "maze-game" && screen !== "icy-tower-game" && screen !== "garage" && screen !== "studio" && screen !== "birthday" && screen !== "visual-vault" && screen !== "logic-core" && screen !== "gallery" && screen !== "highway-game" && screen !== "asphalt-game" && screen !== "roboti-game" && screen !== "forest-game" && <ChapterProgress screen={screen} />}
    {fullscreenMessage && <p className="fullscreen-message" role="status" dir="rtl">{fullscreenMessage}</p>}
    {screen === "intro" && welcomeStage === "start" && <AnimatedMainMenuStage
      language={startLanguage}
      hasCheckpoint={Boolean(checkpoint)}
      soundEnabled={sound.enabled}
      fullscreen={isFullscreen}
      vaultEnabled={false}
      logicEnabled={false}
      galleryEnabled={false}
      showConsolidatedNavigation={false}
      playLabel="PLAY"
      visualVaultLabel="VISUAL VAULT"
      logicCoreLabel="LOGIC CORE"
      colorForgeLabel="COLOR FORGE"
      galleryLabel="GALLERY"
      homeLabel="HOME"
      labLabel="LAB"
      inventoryLabel="INVENTORY"
      storeLabel="STORE"
      achievementsLabel="ACHIEVEMENTS"
      comingSoonLabel="COMING SOON"
      onPlay={() => { music.start(); sound.playFireworks(); setWelcomeStage("birthday"); }}
      onColorForge={ignoreStartNavigation}
      onGallery={ignoreStartNavigation}
      onLab={ignoreStartNavigation}
      onInventory={ignoreStartNavigation}
      onStore={ignoreStartNavigation}
      onOpenChapters={ignoreStartNavigation}
      onToggleLanguage={() => setStartLanguage((current) => current === "ar" ? "en" : "ar")}
      onToggleFullscreen={() => void toggleFullscreen()}
      onToggleSound={sound.toggle}
    />}
    {screen === "intro" && welcomeStage !== "start" && <MainLabHub
      stage={welcomeStage}
      onStart={() => setWelcomeStage("birthday")}
      onLibrary={openPortals}
      onPlayground={() => { music.start(); setScreen("playground"); }}
      onGarage={() => setScreen("garage")}
      onStudio={() => setScreen("studio")}
    />}
    {screen === "playground" && <section className="playground-screen" dir="rtl" aria-label="الملعب">
      <div className="playground-screen__content">
        <header className="playground-screen__header"><h1>الملعب</h1></header>
        <ol className="playground-challenge-list" aria-label="التحديات">
          {playgroundChallenges.map((challenge) => <li className="playground-challenge-item" key={challenge.name}>
          {challenge.icon === "bros" ? <button type="button" className="playground-challenge playground-challenge--launchable" onClick={() => setScreen("icy-tower-game")} aria-label={`ابدأ ${challenge.name}`}>
              <span className="playground-challenge__icon" aria-hidden="true"><PlaygroundChallengeIcon icon={challenge.icon} /></span>
              <span className="playground-challenge__label">{challenge.name}</span>
              <span className="playground-challenge__arrow" aria-hidden="true">←</span>
            </button> : challenge.icon === "space" ? <button type="button" className="playground-challenge playground-challenge--launchable" onClick={() => setScreen("space-game")} aria-label={`ابدأ ${challenge.name}`}>
              <span className="playground-challenge__icon" aria-hidden="true"><PlaygroundChallengeIcon icon={challenge.icon} /></span>
              <span className="playground-challenge__label">{challenge.name}</span>
              <span className="playground-challenge__arrow" aria-hidden="true">←</span>
            </button> : challenge.icon === "here-there" ? <button type="button" className="playground-challenge playground-challenge--launchable" onClick={() => setScreen("burrow-game")} aria-label={`ابدأ ${challenge.name}`}>
              <span className="playground-challenge__icon" aria-hidden="true"><PlaygroundChallengeIcon icon={challenge.icon} /></span>
              <span className="playground-challenge__label">{challenge.name}</span>
              <span className="playground-challenge__arrow" aria-hidden="true">←</span>
            </button> : challenge.icon === "asphalt" ? <button type="button" className="playground-challenge playground-challenge--launchable" onClick={() => setScreen("asphalt-game")} aria-label={`ابدأ ${challenge.name}`}>
              <span className="playground-challenge__icon" aria-hidden="true"><PlaygroundChallengeIcon icon={challenge.icon} /></span>
              <span className="playground-challenge__label">{challenge.name}</span>
              <span className="playground-challenge__arrow" aria-hidden="true">←</span>
            </button> : challenge.icon === "lines" ? <button type="button" className="playground-challenge playground-challenge--launchable" onClick={() => setScreen("maze-game")} aria-label={`ابدأ ${challenge.name}`}>
              <span className="playground-challenge__icon" aria-hidden="true"><PlaygroundChallengeIcon icon={challenge.icon} /></span>
              <span className="playground-challenge__label">{challenge.name}</span>
              <span className="playground-challenge__arrow" aria-hidden="true">←</span>
            </button> : <div className="playground-challenge">
              <span className="playground-challenge__icon" aria-hidden="true"><PlaygroundChallengeIcon icon={challenge.icon} /></span>
              <span className="playground-challenge__label">{challenge.name}</span>
              <span className="playground-challenge__arrow" aria-hidden="true">←</span>
            </div>}
          </li>)}
        </ol>
        <button type="button" className="playground-back" onClick={handleAppBack}>← القائمة الرئيسية</button>
      </div>
    </section>}
    {screen === "portals" && <LazyFeature><PortalScreen initial={portalInitial} onBack={() => { music.start(); handleAppBack(); }} onEnter={enterPortal} onMissionChange={() => music.start()}
      musicEnabled={music.enabled} onMusicToggle={music.toggle} musicVolume={music.volume} onMusicVolumeChange={music.changeVolume}
      libraryOnly hasAdventureProgress={Boolean(checkpoint)} onResumeAdventure={resumeAdventure} onClearAdventureProgress={clearAdventureProgress} /></LazyFeature>}
    {screen === "garage" && <LazyFeature><CarGarage onBack={handleAppBack} /></LazyFeature>}
    {screen === "studio" && <LazyFeature><CreatorStudio onBack={handleAppBack} /></LazyFeature>}
    {screen === "birthday" && <LazyFeature><BirthdayStage onBack={handleAppBack} /></LazyFeature>}
    {screen === "visual-vault" && <LazyFeature><VisualVaultStage onBack={handleAppBack} onSoundEvent={sound.play} /></LazyFeature>}
    {screen === "logic-core" && <LazyFeature><LogicCoreStage onBack={handleAppBack} onSoundEvent={sound.play} /></LazyFeature>}
    {screen === "gallery" && <LazyFeature><InventionGalleryStage
      onBack={handleAppBack}
      onVisualVault={() => setScreen("visual-vault")}
      onLogicCore={() => setScreen("logic-core")}
      onGarage={() => setScreen("garage")}
      onStudio={() => setScreen("studio")}
      onBirthday={() => setScreen("birthday")}
      onPortals={openPortals}
    /></LazyFeature>}
    {screen === "space-game" && <LazyFeature><SpaceShooterMiniGame onBack={handleAppBack} /></LazyFeature>}
    {screen === "burrow-game" && <LazyFeature><MoonlitBurrowMiniGame onBack={handleAppBack} /></LazyFeature>}
    {screen === "maze-game" && <LazyFeature><MoonlitHedgeMazeMiniGame onBack={handleAppBack} /></LazyFeature>}
    {screen === "icy-tower-game" && <LazyFeature><IcyTowerMiniGame onBack={handleAppBack} /></LazyFeature>}
    {checkpointError && <p className="fullscreen-message" role="status" dir="rtl">تعذر حفظ المرحلة على هذا الجهاز. تقدر تكمّل اللعب الآن.</p>}
    {screen === "story" && <section className="story-card" dir="rtl"><span className="eyebrow">ADHAM LAB 11 · حكايتك</span><SceneBackdrop scene={storyNode.id === "shared" ? "wadi" : "lab"} /><h2>{storyNode.title}</h2><p>{storyNode.dialogue}</p>{storyNode.id === "shared" && strengthBadge && <div className="strength-badge" role="status">✦ شارة قوتك: {strengthBadge}</div>}{storyNode.choices?.length ? <div className="story-choices">{storyNode.choices.map((choice) => <button className="story-action" key={choice.id} onClick={() => continueStory(choice.id)}>{choice.label}</button>)}</div> : <button className="story-action" onClick={() => continueStory()}>كمّل المغامرة</button>}</section>}
    <section className={`game-frame ${screen === "playing" ? "active" : "inactive"}`} aria-label="Playable game area" aria-hidden={screen !== "playing"}><div className="game-host" ref={hostRef} /><div className="loading" hidden={ready || gameLoadError}><GameLoadingMessage /></div>{gameLoadError && screen === "playing" && <div className="loading game-error" role="alert" dir="rtl"><p>تعذر تحميل اللعبة. جرّب مرة أخرى.</p><button className="story-action" onClick={() => setGameAttempt((attempt) => attempt + 1)}>حاول مجددًا</button></div>}</section>
    {screen === "mini-game" && <LazyFeature><PatternMiniGame onComplete={() => setScreen("circuit-game")} /></LazyFeature>}
    {screen === "circuit-game" && <LazyFeature><CircuitPuzzleMiniGame onComplete={() => openChapter(1)} /></LazyFeature>}
    {screen === "wind-intro" && <section className="story-card" dir="rtl"><span className="eyebrow">المرحلة الثانية · ممر الرياح</span><SceneBackdrop scene="wind" /><h2>طريقان بين صخور الوادي</h2><p>خلف البوابة لقى أدهم ممر الرياح. راقب اتجاه شرائط الضوء، أو جرّب دفعة هواء صغيرة. في الطريقين هتوجّه الطائرة عبر أربع حلقات.</p><div className="story-choices"><button className="story-action" onClick={() => { setWindRoute("watch"); setScreen("wind-game"); }}>أراقب اتجاه الريح</button><button className="story-action" onClick={() => { setWindRoute("gust"); setScreen("wind-game"); }}>أجرّب دفعة هواء صغيرة</button></div></section>}
    {screen === "wind-game" && <LazyFeature><WindGliderMiniGame route={windRoute} onComplete={() => openChapter(2)} /></LazyFeature>}
    {screen === "bridge-intro" && <section className="story-card" dir="rtl"><span className="eyebrow">المرحلة الثالثة · ورشة الضوء</span><SceneBackdrop scene="workshop" /><h2>قطع البناء وصلت للمرصد</h2><p>وصل أدهم لورشة الضوء. قدامك خمس قطع وجسر ناقص. اختار شكل البداية وثبّت القطع عشان تعبر للمرصد.</p><div className="story-choices"><button className="story-action" onClick={() => { setBridgeApproach("wide-base"); setScreen("bridge-game"); }}>أبدأ بقاعدة عريضة</button><button className="story-action" onClick={() => { setBridgeApproach("side-brace"); setScreen("bridge-game"); }}>أبدأ بدعامة جانبية</button></div></section>}
    {screen === "bridge-game" && <LazyFeature><BridgeBuilderMiniGame approach={bridgeApproach} onComplete={() => setScreen("memory-game")} /></LazyFeature>}
    {screen === "memory-game" && <LazyFeature><SequenceMiniGame onComplete={() => setScreen("ending")} /></LazyFeature>}
    {screen === "ending" && <section className="story-card ending-card" dir="rtl"><img className="hero-portrait ending-portrait" src="/assets/adham-home-portrait.png" alt="أدهم بعد انتهاء المغامرة" /><span className="eyebrow">مهمتك خلصت… وحكايتك مستمرة</span><h2>إحنا فخورين بيك يا أدهم</h2>{strengthBadge && <div className="strength-badge ending-badge">رحلتك أظهرت {strengthBadge}</div>}<p>بنحبك في كل وقت، سواء كسبت أو خسرت، نجحت أو أخفقت. حبنا ليك دايمًا ومن غير أي شروط.</p><span>بابا وماما ❤️</span><button className="story-action restart-action" onClick={returnToMainMenu}>العودة للقائمة</button></section>}
    {screen === "playing" && <section className="hud"><div><span>PERSONAL BEST</span><strong>{progress.bestShards} / 10</strong></div><div><span>LEVEL STATUS</span><strong>{progress.completed ? "GATE OPENED" : "COLLECT 10 MUSHROOMS"}</strong></div><div><span>SAVE STATUS</span><strong>{saveAvailable ? "LOCAL SAVE READY" : "SAVE PENDING"}</strong>{retryAvailable && <button className="retry-save" onClick={retrySave}>RETRY SAVE</button>}</div></section>}
    {screen === "playing" && ready && <TouchControls onHold={hold} />}
    {screen === "playing" && <FirstTimeGameTutorial gameId="super-dodo-bros" title="سُوبَر دُودُو بْروز" instructions="اسحب أدهم يمينًا أو يسارًا للدوران، واضغط عليه لتنفيذ الشقلبة الخلفية والعودة لوضع الثبات." ready={ready} />}
    {screen === "highway-game" && <LazyFeature><TurboHighwayMiniGame initialTheme={highwayTheme} onBack={handleAppBack} /></LazyFeature>}
    {screen === "asphalt-game" && <LazyFeature><TurboHighwayMiniGame initialTheme="highway" onBack={handleAppBack} /></LazyFeature>}
    {screen === "roboti-game" && <LazyFeature><RobotiBoardGame onBack={handleAppBack} /></LazyFeature>}
    {screen === "forest-game" && <LazyFeature><EnchantedForestBoardGame onBack={handleAppBack} /></LazyFeature>}
    {! ["intro", "portals", "playground", "space-game", "burrow-game", "maze-game", "icy-tower-game", "garage", "studio", "birthday", "visual-vault", "logic-core", "gallery", "highway-game", "asphalt-game", "roboti-game", "forest-game"].includes(screen) && <footer><span>ENGINEERED WITH LOVE BY DAD. ❤️</span><small>BEST RUN: {progress.bestShards}/10</small></footer>}
  </main>;
}

export default function App() {
  if (new URLSearchParams(window.location.search).get("preview") === "1") {
    return <Suspense fallback={<main className="shell"><p role="status" dir="rtl">جاري تجهيز شريط المعاينة…</p></main>}><VisualPreviewHub /></Suspense>;
  }
  return <GameApp />;
}
