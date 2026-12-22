import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PortalScreen from "./PortalScreen";

function renderLibrary(hasAdventureProgress = false) {
  return renderToStaticMarkup(
    <PortalScreen
      initial={null}
      previewOnly
      libraryOnly
      hasAdventureProgress={hasAdventureProgress}
      onBack={vi.fn()}
      onEnter={vi.fn()}
      onMissionChange={vi.fn()}
      onResumeAdventure={vi.fn()}
      musicEnabled={false}
      onMusicToggle={vi.fn()}
      musicVolume={0.5}
      onMusicVolumeChange={vi.fn()}
    />,
  );
}

describe("story library", () => {
  it("shows six illustrated stories without challenge controls", () => {
    const markup = renderLibrary();
    expect(markup).toContain('aria-label="مكتبة الحكايات"');
    expect(markup).toContain('aria-label="قصص المغامرة"');
    expect((markup.match(/class="portal-card portal-/g) ?? [])).toHaveLength(6);
    expect(markup).toContain("اقرأ الحكاية");
    expect(markup).not.toContain("ابدأ التحدّي");
    expect(markup).not.toContain("تحدي الجواهر");
  });

  it("offers continue and new-adventure actions when a saved adventure exists", () => {
    const markup = renderLibrary(true);
    expect(markup).toContain("كمّل المغامرة");
    expect(markup).toContain("مغامرة جديدة");
  });
});
