import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import VisualVaultStage from "./VisualVaultStage";
import LogicCoreStage from "./LogicCoreStage";
import InventionGalleryStage from "./InventionGalleryStage";
import ColorForgeHudStage from "./ColorForgeHudStage";

describe("New ADHAM LAB 11 stages SSR rendering", () => {
  it("renders Visual Vault Level 04 9:16 layered SVG stage with Reveal, Scan, and Submit controls", () => {
    const html = renderToStaticMarkup(<VisualVaultStage previewOnly onBack={vi.fn()} />);
    expect(html).toContain("الخزنة البصرية");
    expect(html).toContain("اكشف");
    expect(html).toContain("مسح");
    expect(html).toContain("تأكيد");
    expect(html).toContain("/assets/aistudio/1797705483332_98bb24d4.jpg");
    expect(html).toContain('id="layer-ring"');
    expect(html).toContain('id="layer-grid"');
    expect(html).toContain('id="layer-combo"');
    expect(html).toContain('id="layer-bot-left"');
    expect(html).toContain('id="layer-bot-right"');
    expect(html).toContain('id="layer-bottom-btns"');
    expect(html).toContain('id="vault-grid-5x5"');
  });

  it("renders Logic Core 9:16 layered SVG stage with Hint and Reset controls", () => {
    const html = renderToStaticMarkup(<LogicCoreStage previewOnly onBack={vi.fn()} />);
    expect(html).toContain("نواة المنطق");
    expect(html).toContain("تلميح");
    expect(html).toContain("إعادة الغرفة");
    expect(html).toContain("/assets/aistudio/1797706967941_de417844.jpg");
    expect(html).toContain('id="layer-orbit"');
    expect(html).toContain('id="layer-core"');
    expect(html).toContain('id="layer-gear-left"');
    expect(html).toContain('id="layer-gear-right"');
    expect(html).toContain('id="layer-bot"');
    expect(html).toContain('id="layer-hud"');
  });

  it("renders Invention Gallery 9:16 layered SVG stage with summary bar and quick links", () => {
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
    expect(html).toContain("معرض اختراعات أدهم");
    expect(html).toContain("لوحات التصميم المعتمدة");
    expect(html).toContain("المراحل النشطة");
    expect(html).toContain("/assets/aistudio/1797722027843_c7a1d9b8.jpg");
    expect(html).toContain('id="layer-drawings"');
    expect(html).toContain('id="layer-badges"');
    expect(html).toContain('id="layer-puzzles"');
    expect(html).toContain('id="layer-robotics"');
    expect(html).toContain('id="layer-bot"');
    expect(html).toContain('id="layer-character"');
    expect(html).toContain('id="layer-side-btns"');
    expect(html).toContain('id="layer-bottom"');
  });

  it("renders Color Forge 9:16 SVG HUD stage with palette and TAP TO PAINT button", () => {
    const html = renderToStaticMarkup(
      <ColorForgeHudStage
        color="#38BDF8"
        brushWidth={6}
        canUndo={false}
        onSelectColor={vi.fn()}
        onCycleBrush={vi.fn()}
        onUndo={vi.fn()}
        onOpenPainter={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    expect(html).toContain("COLOR FORGE");
    expect(html).toContain("TAP TO PAINT");
    expect(html).toContain("Brush Size");
  });
});
