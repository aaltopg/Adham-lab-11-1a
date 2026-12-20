import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import MarioBoardGame, { MARIO_BOARD_ARTWORK, MARIO_BOARD_TILES } from "./MarioBoardGame";
import PortalScreen from "./PortalScreen";

describe("Mario THE BOARD GAME challenge", () => {
  it("maps all special tiles from START to FINISH including gears/coins, stars, shells, ? cube, and trophy", () => {
    expect(MARIO_BOARD_ARTWORK).toBe("/assets/aistudio/1797770860418_367ab05b.jpg");
    expect(MARIO_BOARD_TILES[0].type).toBe("start");
    expect(MARIO_BOARD_TILES[MARIO_BOARD_TILES.length - 1].type).toBe("finish");
    expect(MARIO_BOARD_TILES.filter((t) => t.type === "coin").length).toBeGreaterThanOrEqual(7);
    expect(MARIO_BOARD_TILES.filter((t) => t.type === "star")).toHaveLength(2);
    expect(MARIO_BOARD_TILES.filter((t) => t.type === "shell")).toHaveLength(5);
    expect(MARIO_BOARD_TILES.some((t) => t.type === "vine")).toBe(true);
    expect(MARIO_BOARD_TILES.some((t) => t.type === "cloud")).toBe(true);
  });

  it("renders the custom ADHAM'S INVENTION GALLERY board artwork, theme switch, score key, DUEL rule, and dice controls", () => {
    const markup = renderToStaticMarkup(<MarioBoardGame previewOnly onBack={vi.fn()} />);
    expect(markup).toContain(MARIO_BOARD_ARTWORK);
    expect(markup).toContain('data-board-theme="gallery"');
    expect(markup).toContain("معرض أدهم");
    expect(markup).toContain("كلاسيك");
    expect(markup).toContain("THE BOARD GAME");
    expect(markup).toContain("الترس الذهبي +1");
    expect(markup).toContain("النجمة والكأس +5");
    expect(markup).toContain("الصدفة الحمراء -3");
    expect(markup).toContain("DUEL");
    expect(markup).toContain("ارمِ النرد");
    expect(markup).toContain("ضد ماريو");
    expect(markup).toContain("لاعبان");
  });

  it("exposes the board game button inside the Mario story screen", () => {
    const markup = renderToStaticMarkup(
      <PortalScreen
        initial={0}
        onBack={vi.fn()}
        onEnter={vi.fn()}
        onMissionChange={vi.fn()}
        musicEnabled
        onMusicToggle={vi.fn()}
        musicVolume={0.5}
        onMusicVolumeChange={vi.fn()}
      />,
    );
    expect(markup).toContain("اللعبة اللوحية");
  });
});
