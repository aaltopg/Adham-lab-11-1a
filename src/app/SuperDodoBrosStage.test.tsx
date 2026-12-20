import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PortalArtwork from "./PortalArtwork";
import PortalScreen from "./PortalScreen";
import ComicScene from "./ComicScene";

describe("Super Dodo Bros Mario story upgrade", () => {
  const artworkPath = "/assets/aistudio/1797744144772_44573e26.jpg";

  it("uses the Super Dodo Bros artwork inside the Mario portal card and comic scene", () => {
    const portalMarkup = renderToStaticMarkup(<PortalArtwork scene={0} />);
    const comicMarkup = renderToStaticMarkup(<ComicScene mission={0} frame={0} choice={null} />);
    expect(portalMarkup).toContain(artworkPath);
    expect(comicMarkup).toContain(artworkPath);
  });

  it("renders the animated 9:16 Super Dodo Bros stage by default for the Mario story", () => {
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
    expect(markup).toContain('data-stage="super-dodo-bros"');
    expect(markup).toContain(artworkPath);
    expect(markup).toContain('id="dodo-layer-title"');
    expect(markup).toContain('id="dodo-layer-character"');
    expect(markup).toContain('id="dodo-layer-mushroom"');
    expect(markup).toContain('id="dodo-layer-shells"');
    expect(markup).toContain('id="dodo-layer-pad"');
    expect(markup).toContain("القصص المصورة");
    expect(markup).toContain("سوبر دودو");
  });
});
