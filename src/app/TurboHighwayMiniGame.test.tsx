import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PortalArtwork from "./PortalArtwork";
import PortalScreen from "./PortalScreen";
import ComicScene from "./ComicScene";
import TurboHighwayMiniGame from "./TurboHighwayMiniGame";

describe("Turbo Highway new portal, story, and mini-game", () => {
  const posterPath = "/assets/aistudio/Gallery_1797769373185_05f69d7c.jpg";

  it("renders the 4th portal card and comic scene using the highway artwork", () => {
    const portalMarkup = renderToStaticMarkup(<PortalArtwork scene={3} />);
    expect(portalMarkup).toContain(posterPath);

    for (let frame = 0; frame <= 4; frame += 1) {
      const comicMarkup = renderToStaticMarkup(<ComicScene mission={3} frame={frame} choice={0} />);
      expect(comicMarkup).toContain(posterPath);
    }
  });

  it("lists the new Turbo Highway portal in PortalScreen and opens its story", () => {
    const hallMarkup = renderToStaticMarkup(
      <PortalScreen
        initial={null}
        onBack={vi.fn()}
        onEnter={vi.fn()}
        onMissionChange={vi.fn()}
        musicEnabled
        onMusicToggle={vi.fn()}
        musicVolume={0.5}
        onMusicVolumeChange={vi.fn()}
      />,
    );
    expect(hallMarkup).toContain("سباق التيربو");
    expect(hallMarkup).toContain("TURBO HIGHWAY");
    expect(hallMarkup).toContain("portal-3");

    const storyMarkup = renderToStaticMarkup(
      <PortalScreen
        initial={3}
        onBack={vi.fn()}
        onEnter={vi.fn()}
        onMissionChange={vi.fn()}
        musicEnabled
        onMusicToggle={vi.fn()}
        musicVolume={0.5}
        onMusicVolumeChange={vi.fn()}
      />,
    );
    expect(storyMarkup).toContain("الطريق السريع");
    expect(storyMarkup).toContain(posterPath);
  });

  it("renders the TurboHighwayMiniGame with all 3 backgrounds and controls", () => {
    const markup = renderToStaticMarkup(<TurboHighwayMiniGame previewOnly onBack={vi.fn()} />);
    expect(markup).toContain('data-stage="turbo-highway-game"');
    expect(markup).toContain("الطريق السريع");
    expect(markup).toContain("الوادي الصخري");
    expect(markup).toContain("المدينة");
    expect(markup).toContain("ابدأ السباق");
    expect(markup).toContain("<canvas");
  });
});
