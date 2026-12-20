import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CAR_BRANDS } from "./carBrandCatalog";
import { CORKBOARD_ARTWORK, readExtendedGalleryStats } from "./labGalleryData";
import InventorPassportView from "./InventorPassportView";
import CorkboardGalleryView from "./CorkboardGalleryView";
import FindRobotsMiniGame from "./FindRobotsMiniGame";
import WorldInventionTourView from "./WorldInventionTourView";
import RobotBuilderWorkshop from "./RobotBuilderWorkshop";
import RoboticsChampionship from "./RoboticsChampionship";
import InventionGalleryStage from "./InventionGalleryStage";
import TurboHighwayMiniGame from "./TurboHighwayMiniGame";

describe("Invention Gallery extensions & Turbo Highway fixes", () => {
  it("counts all 35 car brands and 10 live stamps in extended gallery stats", () => {
    const stats = readExtendedGalleryStats();
    expect(stats.totalBrands).toBe(CAR_BRANDS.length);
    expect(stats.totalBrands).toBe(35);
    expect(stats.stamps).toHaveLength(10);
    expect(stats.unlockedStamps).toBeGreaterThanOrEqual(0);
    expect(stats.creatorRankAr.length).toBeGreaterThan(0);
    expect(stats.creatorRankEn.length).toBeGreaterThan(0);
  });

  it("renders InventorPassportView with passport card, portrait, and 10 stamps", () => {
    const stats = readExtendedGalleryStats();
    const html = renderToStaticMarkup(
      <InventorPassportView stats={stats} isAr={true} onJump={vi.fn()} />,
    );
    expect(html).toContain("inventor-passport");
    expect(html).toContain("/assets/adham-home-portrait.png");
    expect(html).toContain("جواز سفر المخترع");
    expect(html).toContain("35");
  });

  it("renders CorkboardGalleryView using the local corkboard artwork", () => {
    const stats = readExtendedGalleryStats();
    const html = renderToStaticMarkup(
      <CorkboardGalleryView stats={stats} isAr={true} onZoomImage={vi.fn()} onJump={vi.fn()} />,
    );
    expect(html).toContain("corkboard-gallery");
    expect(html).toContain(CORKBOARD_ARTWORK);
    expect(html).toContain("لوحة الفلّين التفاعلية");
  });

  it("renders FindRobotsMiniGame with 8 hidden targets on the corkboard", () => {
    const html = renderToStaticMarkup(<FindRobotsMiniGame isAr={true} previewOnly />);
    expect(html).toContain("find-robots-game");
    expect(html).toContain(CORKBOARD_ARTWORK);
    expect(html).toContain("0/8");
  });

  it("renders WorldInventionTourView with 6 red-string-connected stations", () => {
    const stats = readExtendedGalleryStats();
    const html = renderToStaticMarkup(
      <WorldInventionTourView stats={stats} isAr={true} onSelectStop={vi.fn()} />,
    );
    expect(html).toContain("world-invention-tour");
    expect(html).toContain("معمل الروبوتات");
    expect(html).toContain("بطولة الروبوتات");
    expect(html).toContain("جواز المعرض");
  });

  it("renders RobotBuilderWorkshop with SVG preview and controls", () => {
    const html = renderToStaticMarkup(<RobotBuilderWorkshop isAr={true} previewOnly />);
    expect(html).toContain("robot-builder-workshop");
    expect(html).toContain("بوت-11");
    expect(html).toContain("أجنحة التنين");
  });

  it("renders RoboticsChampionship intro and TurboHighwayMiniGame championship sprint mode", () => {
    const champHtml = renderToStaticMarkup(
      <RoboticsChampionship isAr={true} previewOnly onExit={vi.fn()} />,
    );
    expect(champHtml).toContain("robotics-championship");
    expect(champHtml).toContain("1. لغز المنطق");
    expect(champHtml).toContain("2. سباق التيربو");
    expect(champHtml).toContain("3. مبارزة النرد");

    const raceHtml = renderToStaticMarkup(
      <TurboHighwayMiniGame
        roundSeconds={20}
        carLabel="جولة بطولة الروبوتات"
        previewOnly
        onBack={vi.fn()}
        onComplete={vi.fn()}
      />,
    );
    expect(raceHtml).toContain("جولة بطولة الروبوتات");
    expect(raceHtml).toContain("00:20");
  });

  it("renders InventionGalleryStage with navigation tabs for all 6 new modules", () => {
    const html = renderToStaticMarkup(
      <InventionGalleryStage
        onBack={vi.fn()}
        onVisualVault={vi.fn()}
        onLogicCore={vi.fn()}
        onGarage={vi.fn()}
        onStudio={vi.fn()}
        onBirthday={vi.fn()}
        onPortals={vi.fn()}
      />,
    );
    expect(html).toContain("جواز السفر");
    expect(html).toContain("لوحة الفلّين");
    expect(html).toContain("اعثر على الروبوتات");
    expect(html).toContain("خريطة الجولة");
    expect(html).toContain("ورشة الروبوت");
    expect(html).toContain("بطولة الروبوتات");
  });
});
