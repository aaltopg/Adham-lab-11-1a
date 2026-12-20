import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PortalArtwork from "./PortalArtwork";
import PortalScreen from "./PortalScreen";
import ComicScene from "./ComicScene";

describe("Fire Tiger comic story upgrade", () => {
  const comicArtworkPath = "/assets/aistudio/1797745498782_795c326d.jpg";

  it("uses the 4-panel comic artwork inside the Fire Tiger portal card and all comic frames", () => {
    const portalMarkup = renderToStaticMarkup(<PortalArtwork scene={1} />);
    expect(portalMarkup).toContain(comicArtworkPath);

    for (let frame = 0; frame <= 4; frame += 1) {
      const comicMarkup = renderToStaticMarkup(<ComicScene mission={1} frame={frame} choice={0} />);
      expect(comicMarkup).toContain(comicArtworkPath);
      expect(comicMarkup).not.toContain("/assets/adham-home-portrait.png");
    }
  });

  it("renders the interactive Fire Tiger comic stage by default with panel hotspots", () => {
    const markup = renderToStaticMarkup(
      <PortalScreen
        initial={1}
        onBack={vi.fn()}
        onEnter={vi.fn()}
        onMissionChange={vi.fn()}
        musicEnabled
        onMusicToggle={vi.fn()}
        musicVolume={0.5}
        onMusicVolumeChange={vi.fn()}
      />,
    );

    expect(markup).toContain('data-stage="fire-tiger-comic"');
    expect(markup).toContain(comicArtworkPath);
    expect(markup).toContain('id="ft-panel-1"');
    expect(markup).toContain('id="ft-panel-2"');
    expect(markup).toContain('id="ft-panel-3"');
    expect(markup).toContain('id="ft-panel-4"');
    expect(markup).toContain("القصص المصورة");
    expect(markup).toContain("عرض مكبّر");
  });
});
