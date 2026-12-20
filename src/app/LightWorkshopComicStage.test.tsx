import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import LightWorkshopComicStage, {
  LIGHT_WORKSHOP_CRYSTAL_ART,
  LIGHT_WORKSHOP_STEEL_ART,
} from "./LightWorkshopComicStage";
import BridgeBuilderMiniGame from "./BridgeBuilderMiniGame";
import SequenceMiniGame from "./SequenceMiniGame";
import PortalScreen from "./PortalScreen";

describe("Light Workshop dual-page comic & upgraded mini-games", () => {
  it("renders LightWorkshopComicStage with both edition toggles and the attached comic artwork", () => {
    const html = renderToStaticMarkup(
      <LightWorkshopComicStage
        title="مكارم الأخلاق"
        step={0}
        choice={null}
        currentText="في ورشة النور، شاف أدهم روبوت صغير واقف قدام كوبري ناقص."
        choices={[
          { label: "أبني قاعدة عريضة معاه", reply: "اختار أدهم والروبوت قاعدة واسعة." },
          { label: "أساعده يثبت الدعامة", reply: "سمع أدهم فكرة الروبوت." },
        ]}
        tipText="الخير بيكبر لما نشارك ونراعي غيرنا."
        narratorAvailable={true}
        narratorEnabled={true}
        narratorStatus="idle"
        narratorVoice="Kore"
        voiceOptions={[{ id: "Kore", label: "صوت هادي" }]}
        musicEnabled={true}
        previewOnly
        onBackToPortals={vi.fn()}
        onSwitchToComic={vi.fn()}
        onToggleMusic={vi.fn()}
        onToggleNarrator={vi.fn()}
        onPauseOrResume={vi.fn()}
        onReplay={vi.fn()}
        onStop={vi.fn()}
        onSelectVoice={vi.fn()}
        onSpeakTip={vi.fn()}
        onJumpToStep={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onChoose={vi.fn()}
        onRestart={vi.fn()}
        onPlayGame={vi.fn()}
      />,
    );

    expect(html).toContain("light-workshop-comic");
    expect(html).toContain(LIGHT_WORKSHOP_STEEL_ART);
    expect(html).toContain("نسخة ورشة النور والمرصد");
    expect(html).toContain("نسخة الجسر البلوري المضيء");
    expect(LIGHT_WORKSHOP_CRYSTAL_ART).toContain("/assets/aistudio/");
  });

  it("renders upgraded BridgeBuilderMiniGame and SequenceMiniGame with workshop/observatory styles", () => {
    const bridgeHtml = renderToStaticMarkup(
      <BridgeBuilderMiniGame approach="wide-base" onComplete={vi.fn()} />,
    );
    expect(bridgeHtml).toContain("lw-workshop-game");
    expect(bridgeHtml).toContain("lw-robot-banner");
    expect(bridgeHtml).toContain("ورشة النور");

    const seqHtml = renderToStaticMarkup(<SequenceMiniGame onComplete={vi.fn()} />);
    expect(seqHtml).toContain("lw-observatory-game");
    expect(seqHtml).toContain("المرصد البلوري");
  });

  it("opens Portal 2 (مكارم الأخلاق) directly in the interactive LightWorkshopComicStage", () => {
    const html = renderToStaticMarkup(
      <PortalScreen
        initial={2}
        previewOnly
        onBack={vi.fn()}
        onEnter={vi.fn()}
        onMissionChange={vi.fn()}
        musicEnabled={false}
        onMusicToggle={vi.fn()}
        musicVolume={0.5}
        onMusicVolumeChange={vi.fn()}
      />,
    );
    expect(html).toContain("light-workshop-comic");
    expect(html).toContain(LIGHT_WORKSHOP_STEEL_ART);
  });
});
