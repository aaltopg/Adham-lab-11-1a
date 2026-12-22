import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import AnimatedMainMenuStage from "./AnimatedMainMenuStage";

const noop = vi.fn();

function renderStartStage() {
  return renderToStaticMarkup(
    <AnimatedMainMenuStage
      language="ar"
      hasCheckpoint={false}
      soundEnabled={false}
      fullscreen={false}
      vaultEnabled={false}
      logicEnabled={false}
      galleryEnabled={false}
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
      onPlay={noop}
      onColorForge={noop}
      onGallery={noop}
      onLab={noop}
      onInventory={noop}
      onStore={noop}
      onOpenChapters={noop}
      onToggleLanguage={noop}
      onToggleFullscreen={noop}
      onToggleSound={noop}
    />,
  );
}

describe("Animated start stage", () => {
  it("keeps the clean lab background, animated character, robot, and central PLAY control", () => {
    const markup = renderStartStage();
    expect(markup).toContain('href="/assets/aistudio/lab_menu_bg_start_plate.jpg"');
    expect(markup).toContain('id="layer-character"');
    expect(markup).toContain('id="layer-drone"');
    expect(markup).toContain('data-action="PLAY"');
    expect(markup).toContain('role="slider"');
  });

  it("does not render side options, redundant chapters navigation, or the bottom bar", () => {
    const markup = renderStartStage();
    for (const oldAction of [
      "VISUAL VAULT",
      "COLOR FORGE",
      "LOGIC CORE",
      "GALLERY",
      "CHAPTERS",
      "HOME",
      "LAB",
      "INVENTORY",
      "STORE",
      "ACHIEVEMENTS",
    ]) {
      expect(markup).not.toContain(`data-action="${oldAction}"`);
    }
    expect(markup).not.toContain('id="layer-bottom-nav"');
  });
});
