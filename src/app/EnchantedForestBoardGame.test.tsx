import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import EnchantedForestComicStage, {
  FOREST_COVER_ART,
  FOREST_COMIC_PAGE_1,
  FOREST_COMIC_PAGE_2,
} from "./EnchantedForestComicStage";
import EnchantedForestBoardGame, {
  FOREST_BOARD_ARTWORK,
  FOREST_BOARD_TILES,
  FOREST_RIDDLES,
  FOREST_TOTAL_JEWELS,
} from "./EnchantedForestBoardGame";
import PortalScreen from "./PortalScreen";

describe("Gate 5: Enchanted Forest story and challenge", () => {
  it("defines a valid smooth path with exactly 5 collectible magic jewels inside the board bounds", () => {
    const jewelTiles = FOREST_BOARD_TILES.filter((t) => t.type === "jewel");
    expect(jewelTiles).toHaveLength(FOREST_TOTAL_JEWELS);
    expect(FOREST_BOARD_TILES[0].type).toBe("start");
    expect(FOREST_BOARD_TILES[FOREST_BOARD_TILES.length - 1].type).toBe("finish");
    for (const tile of FOREST_BOARD_TILES) {
      expect(tile.x).toBeGreaterThanOrEqual(0);
      expect(tile.x).toBeLessThanOrEqual(1376);
      expect(tile.y).toBeGreaterThanOrEqual(0);
      expect(tile.y).toBeLessThanOrEqual(1824);
    }
    expect(FOREST_RIDDLES.length).toBeGreaterThanOrEqual(4);
    expect(FOREST_BOARD_TILES.some((t) => t.type === "riddle")).toBe(true);
    expect(FOREST_BOARD_TILES.some((t) => t.type === "bridge")).toBe(true);
    expect(FOREST_BOARD_TILES.some((t) => t.type === "bird")).toBe(true);
  });

  it("renders the Enchanted Forest comic stage with uploaded artwork and story controls", () => {
    const markup = renderToStaticMarkup(
      <EnchantedForestComicStage
        title="مغامرة في الغابة السحرية"
        step={0}
        choice={null}
        currentText="في يوم مشمس، قرر أدهم وأصدقاؤه الذهاب لاستكشاف الغابة السحرية التي طالما سمعوا عنها."
        choices={[
          { label: "عبور النهر المتدفق", reply: "عبروا النهر." },
          { label: "حل ألغاز المخلوقات السحرية", reply: "حلّوا الألغاز." },
        ]}
        tipText="سرّ حارس الغابة"
        narratorAvailable={false}
        narratorEnabled={false}
        narratorStatus="idle"
        narratorVoice="Puck"
        voiceOptions={[]}
        musicEnabled={false}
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

    expect(markup).toContain(FOREST_COVER_ART);
    expect(markup).toContain("قراءة القصة كاملة");
    expect(markup).toContain("تحدي الجواهر");
    expect(markup).toContain("سرّ حارس الغابة");
    expect(FOREST_COMIC_PAGE_1).toContain("Meta_AI_932420027");
    expect(FOREST_COMIC_PAGE_2).toContain("Meta_AI_933671277");
  });

  it("renders the Enchanted Forest board game with dice, modes, Guardian Wings, and live jewel counter", () => {
    const markup = renderToStaticMarkup(<EnchantedForestBoardGame previewOnly onBack={vi.fn()} />);
    expect(markup).toContain(FOREST_BOARD_ARTWORK);
    expect(markup).toContain("مغامرة فردية");
    expect(markup).toContain("سباق مع الساحر");
    expect(markup).toContain("ارمِ النرد");
    expect(markup).toContain("أجنحة الحارس");
    expect(markup).toContain("0/5");
  });

  it("opens Gate 5 inside PortalScreen with the exact story opening", () => {
    const markup = renderToStaticMarkup(
      <PortalScreen
        initial={5}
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
    expect(markup).toContain("مغامرة في الغابة السحرية");
    expect(markup).toContain("في يوم مشمس، قرر أدهم وأصدقاؤه الذهاب لاستكشاف الغابة السحرية");
    expect(markup).toContain("تحدي الجواهر");
  });
});
