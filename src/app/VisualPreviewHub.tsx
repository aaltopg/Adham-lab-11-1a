import { lazy, useEffect, useRef, useState } from "react";
import type { AdhamScene } from "../game/scenes/AdhamScene";
import MainLabHub from "./MainLabHub";
import TouchControls from "./TouchControls";
import type { PortalIndex } from "./PortalScreen";

const PortalScreen = lazy(() => import("./PortalScreen"));
const PatternMiniGame = lazy(() => import("./PatternMiniGame"));
const WindGliderMiniGame = lazy(() => import("./WindGliderMiniGame"));
const BridgeBuilderMiniGame = lazy(() => import("./BridgeBuilderMiniGame"));
const SequenceMiniGame = lazy(() => import("./SequenceMiniGame"));
const CarGarage = lazy(() => import("./CarGarage"));
const CreatorStudio = lazy(() => import("./CreatorStudio"));
const VisualVaultStage = lazy(() => import("./VisualVaultStage"));
const LogicCoreStage = lazy(() => import("./LogicCoreStage"));
const InventionGalleryStage = lazy(() => import("./InventionGalleryStage"));
const TurboHighwayMiniGame = lazy(() => import("./TurboHighwayMiniGame"));

const scenes = [
  { title: "المعمل الرئيسي", summary: "شاشة البداية وفصول المغامرة والأنشطة." },
  { title: "البوابات", summary: "اختيار إحدى الحكايات التفاعلية." },
  { title: "سوبر ماريو", summary: "حكاية الاستكشاف والفضول." },
  { title: "النمر الناري", summary: "حكاية ممر الرياح وتهدئة الغضب." },
  { title: "مكارم الأخلاق", summary: "حكاية التعاون ومساعدة الروبوت." },
  { title: "بوابة الوادي", summary: "مشهد Phaser الفعلي لجمع البلورات." },
  { title: "نمط البلورات", summary: "لغز النمط من تدفق اللعبة الحالي." },
  { title: "ممر الرياح", summary: "التمهيد ولعبة توجيه الطائرة." },
  { title: "ورشة الضوء", summary: "التمهيد ولعبة تركيب الجسر." },
  { title: "الختام والأنشطة", summary: "تحدي الذاكرة ورسالة الأسرة والجراج والاستوديو." },
  { title: "نواة المنطق", summary: "توصيل مسارات الطاقة في لغز تفاعلي متعدد الغرف." },
  { title: "الخزنة البصرية", summary: "تحدي استدعاء الأنماط والمطابقة (المستوى 04)." },
  { title: "معرض الاختراعات", summary: "قاعة الإنجازات ولوحات التصميم المعتمدة." },
  { title: "سباق التيربو", summary: "الطريق السريع والوادي والمدينة مع صناديق التطوير." },
] as const;

type WindView = "intro" | "game";
type BridgeView = "intro" | "game";
type FinaleView = "memory" | "ending" | "garage" | "studio";

function WadiGatePreview() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AdhamScene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shards, setShards] = useState(0);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;
    let game: import("phaser").Game | undefined;
    void Promise.all([import("phaser"), import("../game/config")]).then(([{ default: Phaser }, { createGameConfig }]) => {
      if (!active || !hostRef.current) return;
      game = new Phaser.Game(createGameConfig(hostRef.current));
      game.events.once("adham-scene-ready", (scene: AdhamScene) => {
        if (!active) { game?.destroy(true); return; }
        sceneRef.current = scene;
        setReady(true);
        scene.events.on("score", (score: number) => setShards(score));
        scene.events.on("complete", () => setCompleted(true));
      });
      game.events.on("adham-load-error", () => { if (active) setFailed(true); });
    }).catch(() => { if (active) setFailed(true); });

    return () => {
      active = false;
      sceneRef.current = null;
      game?.destroy(true);
    };
  }, []);

  const hold = (direction: "left" | "right" | "down" | "jump", pressed: boolean) => {
    sceneRef.current?.setTouchInput(direction, pressed);
  };

  return <div className="preview-wadi">
    <div className="game-frame active preview-wadi-frame" aria-label="معاينة لعب بوابة الوادي">
      <div className="game-host" ref={hostRef} />
      {!ready && !failed && <div className="loading">INITIALIZING THE LAB…</div>}
      {failed && <div className="loading game-error" role="alert" dir="rtl"><p>تعذر تحميل مشهد الوادي في المعاينة.</p></div>}
    </div>
    <section className="hud preview-wadi-hud" aria-label="معلومات معاينة اللعب">
      <div><span>بلورات هذه المعاينة</span><strong>{shards} / 10</strong></div>
      <div><span>البوابة</span><strong>{completed ? "مفتوحة" : "مغلقة حتى جمع البلورات"}</strong></div>
      <div><span>الحفظ</span><strong>متوقف في المعاينة</strong></div>
    </section>
    <TouchControls onHold={hold} />
  </div>;
}

function PreviewPortal({
  initial,
  onBack,
  onEnter,
}: {
  initial: PortalIndex | null;
  onBack: () => void;
  onEnter: (index: PortalIndex, choice: number) => void;
}) {
  return <PortalScreen
    initial={initial}
    previewOnly
    onBack={onBack}
    onEnter={onEnter}
    onMissionChange={() => undefined}
    musicEnabled={false}
    onMusicToggle={() => undefined}
    musicVolume={0.5}
    onMusicVolumeChange={() => undefined}
  />;
}

export default function VisualPreviewHub() {
  const [active, setActive] = useState(0);
  const [windView, setWindView] = useState<WindView>("intro");
  const [windRoute, setWindRoute] = useState<"watch" | "gust">("watch");
  const [bridgeView, setBridgeView] = useState<BridgeView>("intro");
  const [bridgeApproach, setBridgeApproach] = useState<"wide-base" | "side-brace">("wide-base");
  const [finaleView, setFinaleView] = useState<FinaleView>("memory");
  const regularUrl = new URL(window.location.href);
  regularUrl.searchParams.delete("preview");

  const openPortalChallenge = (index: PortalIndex) => {
    if (index === 0) setActive(5);
    else if (index === 1) { setWindView("intro"); setActive(7); }
    else if (index === 2) { setBridgeView("intro"); setActive(8); }
    else setActive(13);
  };

  const startFromHomeChapter = (chapter: number) => {
    if (chapter === 0) setActive(5);
    else if (chapter === 1) { setWindView("intro"); setActive(7); }
    else if (chapter === 2) { setBridgeView("intro"); setActive(8); }
    else { setFinaleView("ending"); setActive(9); }
  };

  const renderScene = () => {
    if (active === 0) return <MainLabHub
      hasCheckpoint={false}
      soundEnabled={false}
      fullscreen={false}
      onSound={() => undefined}
      onFullscreen={() => undefined}
      onStart={() => setActive(1)}
      onResume={() => setActive(1)}
      onPortals={() => setActive(1)}
      onGarage={() => { setFinaleView("garage"); setActive(9); }}
      onStudio={() => { setFinaleView("studio"); setActive(9); }}
      onBirthday={() => setActive(0)}
      onVisualVault={() => setActive(11)}
      onLogicCore={() => setActive(10)}
      onGallery={() => setActive(12)}
      onChapter={startFromHomeChapter}
    />;

    if (active === 1) return <PreviewPortal initial={null} onBack={() => setActive(0)} onEnter={openPortalChallenge} />;
    if (active >= 2 && active <= 4) return <PreviewPortal
      key={`portal-story-${active}`}
      initial={(active - 2) as PortalIndex}
      onBack={() => setActive(1)}
      onEnter={openPortalChallenge}
    />;
    if (active === 5) return <>
      <section className="preview-scene-head" dir="rtl">
        <span className="eyebrow">المرحلة الأولى · بوابة الوادي</span>
        <h2>اجمع البلورات وافتح البوابة</h2>
        <p>المشهد التفاعلي الحقيقي يعمل هنا، لكن نتيجته مؤقتة ولا تدخل في أفضل نتيجة أو الحفظ المحلي.</p>
      </section>
      <WadiGatePreview />
      <button className="story-action preview-next" onClick={() => setActive(6)}>معاينة لغز البلورات التالي ←</button>
    </>;
    if (active === 6) return <PatternMiniGame onComplete={() => { setWindView("intro"); setActive(7); }} />;
    if (active === 10) return <LogicCoreStage previewOnly onBack={() => setActive(0)} />;
    if (active === 11) return <VisualVaultStage previewOnly onBack={() => setActive(0)} />;
    if (active === 12) return <InventionGalleryStage
      onBack={() => setActive(0)}
      onVisualVault={() => setActive(11)}
      onLogicCore={() => setActive(10)}
      onGarage={() => { setFinaleView("garage"); setActive(9); }}
      onStudio={() => { setFinaleView("studio"); setActive(9); }}
      onBirthday={() => setActive(0)}
      onPortals={() => setActive(1)}
    />;
    if (active === 13) return <TurboHighwayMiniGame previewOnly onBack={() => setActive(1)} />;
    if (active === 7) return <section className="preview-group" dir="rtl">
      <div className="preview-subnav" role="group" aria-label="مشاهد ممر الرياح">
        <button className="home-tool" aria-pressed={windView === "intro"} onClick={() => setWindView("intro")}>التمهيد</button>
        <button className="home-tool" aria-pressed={windView === "game"} onClick={() => setWindView("game")}>تحدي الطائرة</button>
        <button className="home-tool" aria-pressed={windRoute === "watch"} onClick={() => setWindRoute("watch")}>مراقبة الريح</button>
        <button className="home-tool" aria-pressed={windRoute === "gust"} onClick={() => setWindRoute("gust")}>دفعة هواء</button>
      </div>
      {windView === "intro" ? <section className="story-card wind-game" aria-labelledby="preview-wind-title">
        <span className="eyebrow">المرحلة الثانية · ممر الرياح</span><h2 id="preview-wind-title">طريقان بين صخور الوادي</h2>
        <p>خلف البوابة لقى أدهم ممر الرياح. راقب اتجاه شرائط الضوء، أو جرّب دفعة هواء صغيرة. في الطريقين هتوجّه الطائرة عبر أربع حلقات.</p>
        <div className="story-choices"><button className="story-action" onClick={() => { setWindRoute("watch"); setWindView("game"); }}>أراقب اتجاه الريح</button><button className="story-action" onClick={() => { setWindRoute("gust"); setWindView("game"); }}>أجرّب دفعة هواء صغيرة</button></div>
      </section> : <WindGliderMiniGame key={windRoute} route={windRoute} onComplete={() => { setBridgeView("intro"); setActive(8); }} />}
    </section>;
    if (active === 8) return <section className="preview-group" dir="rtl">
      <div className="preview-subnav" role="group" aria-label="مشاهد ورشة الضوء">
        <button className="home-tool" aria-pressed={bridgeView === "intro"} onClick={() => setBridgeView("intro")}>التمهيد</button>
        <button className="home-tool" aria-pressed={bridgeView === "game"} onClick={() => setBridgeView("game")}>تركيب الجسر</button>
        <button className="home-tool" aria-pressed={bridgeApproach === "wide-base"} onClick={() => setBridgeApproach("wide-base")}>قاعدة عريضة</button>
        <button className="home-tool" aria-pressed={bridgeApproach === "side-brace"} onClick={() => setBridgeApproach("side-brace")}>دعامة جانبية</button>
      </div>
      {bridgeView === "intro" ? <section className="story-card bridge-game" aria-labelledby="preview-bridge-title">
        <span className="eyebrow">المرحلة الثالثة · ورشة الضوء</span><h2 id="preview-bridge-title">قطع البناء وصلت للمرصد</h2>
        <p>وصل أدهم لورشة الضوء. قدامك خمس قطع وجسر ناقص. اختار شكل البداية وثبّت القطع عشان تعبر للمرصد.</p>
        <div className="story-choices"><button className="story-action" onClick={() => { setBridgeApproach("wide-base"); setBridgeView("game"); }}>أبدأ بقاعدة عريضة</button><button className="story-action" onClick={() => { setBridgeApproach("side-brace"); setBridgeView("game"); }}>أبدأ بدعامة جانبية</button></div>
      </section> : <BridgeBuilderMiniGame key={bridgeApproach} approach={bridgeApproach} onComplete={() => { setFinaleView("memory"); setActive(9); }} />}
    </section>;
    return <section className="preview-group" dir="rtl">
      <div className="preview-subnav" role="group" aria-label="مشاهد الختام والأنشطة">
        <button className="home-tool" aria-pressed={finaleView === "memory"} onClick={() => setFinaleView("memory")}>الذاكرة</button>
        <button className="home-tool" aria-pressed={finaleView === "ending"} onClick={() => setFinaleView("ending")}>رسالة الأسرة</button>
        <button className="home-tool" aria-pressed={finaleView === "garage"} onClick={() => setFinaleView("garage")}>الجراج</button>
        <button className="home-tool" aria-pressed={finaleView === "studio"} onClick={() => setFinaleView("studio")}>الاستوديو</button>
      </div>
      {finaleView === "memory" && <SequenceMiniGame onComplete={() => setFinaleView("ending")} />}
      {finaleView === "ending" && <section className="story-card ending-card" dir="rtl">
        <img className="hero-portrait ending-portrait" src="/assets/adham-home-portrait.png" alt="أدهم بعد انتهاء المغامرة" />
        <span className="eyebrow">مهمتك خلصت… وحكايتك مستمرة</span>
        <h2>إحنا فخورين بيك يا أدهم</h2>
        <p>بنحبك في كل وقت، سواء كسبت أو خسرت، نجحت أو أخفقت. حبنا ليك دايمًا ومن غير أي شروط.</p>
        <span>بابا وماما ❤️</span>
      </section>}
      {finaleView === "garage" && <CarGarage previewOnly onBack={() => setFinaleView("memory")} />}
      {finaleView === "studio" && <CreatorStudio previewOnly onBack={() => setFinaleView("memory")} />}
    </section>;
  };

  return <main className="shell visual-preview-shell" dir="rtl">
    <header className="visual-preview-bar">
      <h1 className="preview-visually-hidden">شريط المراجعة البصرية</h1>
      <div className="preview-compact-controls">
        <button type="button" className="preview-arrow" onClick={() => setActive(index => Math.max(0, index - 1))} disabled={active === 0} aria-label="المشهد السابق">السابق</button>
        <label className="preview-visually-hidden" htmlFor="preview-scene-select">اختيار شاشة المعاينة</label>
        <select id="preview-scene-select" className="preview-scene-select" value={active} onChange={event => setActive(Number(event.target.value))} aria-label="اختيار شاشة المعاينة">
          {scenes.map((scene, index) => <option key={scene.title} value={index}>{String(index + 1).padStart(2, "0")} · {scene.title}</option>)}
        </select>
        <span className="preview-count" aria-live="polite">{active + 1}/{scenes.length}</span>
        <button type="button" className="preview-arrow" onClick={() => setActive(index => Math.min(scenes.length - 1, index + 1))} disabled={active === scenes.length - 1} aria-label="المشهد التالي">التالي</button>
        <a className="preview-exit" href={`${regularUrl.pathname}${regularUrl.search}${regularUrl.hash}`} aria-label="فتح اللعبة العادية">اللعبة</a>
      </div>
    </header>
    <div className="preview-scene" key={active}>
      <div className="preview-scene-content"><div className="preview-scene-loading" role="status">جاري تحميل المشهد…</div>{renderScene()}</div>
    </div>
  </main>;
}
