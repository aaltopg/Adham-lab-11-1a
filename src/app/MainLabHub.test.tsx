import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import MainLabHub, { getChapterAction, getHubDestinationAction, getPrimaryHubAction } from "./MainLabHub";
import type { HomeScreenProps } from "./HomeScreen";

function makeProps(overrides: Partial<HomeScreenProps> = {}): HomeScreenProps {
  return {
    hasCheckpoint: false,
    soundEnabled: true,
    fullscreen: false,
    onSound: vi.fn(),
    onFullscreen: vi.fn(),
    onStart: vi.fn(),
    onResume: vi.fn(),
    onPortals: vi.fn(),
    onGarage: vi.fn(),
    onStudio: vi.fn(),
    onBirthday: vi.fn(),
    onChapter: vi.fn(),
    ...overrides,
  };
}

describe("MainLabHub destination routing", () => {
  it("routes Secret Missions to portals", () => {
    const props = makeProps();
    getHubDestinationAction("secret-missions", props)?.();
    expect(props.onPortals).toHaveBeenCalledOnce();
  });

  it("routes Garage to the garage callback", () => {
    const props = makeProps();
    getHubDestinationAction("garage", props)?.();
    expect(props.onGarage).toHaveBeenCalledOnce();
  });

  it("routes Color Forge to the studio callback", () => {
    const props = makeProps();
    getHubDestinationAction("color-forge", props)?.();
    expect(props.onStudio).toHaveBeenCalledOnce();
  });

  it("routes valid chapter choices to the existing chapter callback", () => {
    const props = makeProps();
    expect(getChapterAction(3, props)).toBeNull();
    const completed = makeProps({ canOpenEnding: true });
    getChapterAction(3, completed)?.();
    expect(completed.onChapter).toHaveBeenCalledWith(3);
    getChapterAction(2, props)?.();
    expect(props.onChapter).toHaveBeenCalledWith(2);
    expect(getChapterAction(-1, props)).toBeNull();
    expect(getChapterAction(4, props)).toBeNull();
  });

  it("chooses start or resume based on the checkpoint", () => {
    const fresh = makeProps();
    getPrimaryHubAction(fresh)();
    expect(fresh.onStart).toHaveBeenCalledOnce();
    expect(fresh.onResume).not.toHaveBeenCalled();

    const saved = makeProps({ hasCheckpoint: true });
    getPrimaryHubAction(saved)();
    expect(saved.onResume).toHaveBeenCalledOnce();
    expect(saved.onStart).not.toHaveBeenCalled();
  });

  it("routes Birthday 11 to the birthday stage", () => {
    const props = makeProps();
    getHubDestinationAction("birthday-11", props)?.();
    expect(props.onBirthday).toHaveBeenCalledOnce();
  });

  it("routes Visual Vault and Logic Core when callbacks are provided", () => {
    const onVisualVault = vi.fn();
    const onLogicCore = vi.fn();
    const props = makeProps({ onVisualVault, onLogicCore });
    getHubDestinationAction("visual-vault", props)?.();
    getHubDestinationAction("logic-core", props)?.();
    expect(onVisualVault).toHaveBeenCalledOnce();
    expect(onLogicCore).toHaveBeenCalledOnce();
  });

  it("returns null for optional destinations when callbacks are omitted", () => {
    const props = makeProps();
    expect(getHubDestinationAction("visual-vault", props)).toBeNull();
    expect(getHubDestinationAction("logic-core", props)).toBeNull();
  });
});

describe("MainLabHub presentation", () => {
  it("shows resume when a checkpoint exists and preserves sound/fullscreen state", () => {
    const markup = renderToStaticMarkup(<MainLabHub {...makeProps({ hasCheckpoint: true, soundEnabled: false, fullscreen: true })} />);
    expect(markup).toContain("كمّل المغامرة");
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).toContain('aria-label="الخروج من ملء الشاشة"');
    expect(markup).toContain("ENGINEERED WITH LOVE BY DAD");
  });

  it("enables Visual Vault and Logic Core portals in the 9:16 animated SVG menu when wired", () => {
    const markup = renderToStaticMarkup(
      <MainLabHub {...makeProps({ onVisualVault: vi.fn(), onLogicCore: vi.fn(), onGallery: vi.fn() })} />,
    );
    expect(markup).not.toContain("<main");
    expect(markup).toContain('data-view="animated-9x16"');
    expect(markup).toContain("/assets/aistudio/1797706104070_e682744d.jpg");
    expect(markup).toContain('id="layer-bg"');
    expect(markup).toContain('id="layer-portal"');
    expect(markup).toContain('id="layer-drone"');
    expect(markup).toContain('id="layer-character"');
    expect(markup).toContain('id="layer-title"');
    expect(markup).toContain('id="layer-buttons"');
    expect(markup).toContain('id="layer-top-bar"');
    expect(markup).toContain('id="layer-bottom-nav"');
    expect(markup).toContain('aria-label="الخزنة البصرية — VISUAL VAULT"');
    expect(markup).toContain('aria-label="نواة المنطق — LOGIC CORE"');
    expect(markup).toContain('aria-label="ابدأ المغامرة"');
    expect(markup).toContain("الفصول");
    expect(markup).not.toContain("الواجهة الكلاسيكية");
    expect(markup).toContain("/assets/aistudio/lab_menu_bg_clean.jpg");
    expect(markup).toContain("/assets/aistudio/turntable/adham_000.png");
    expect(markup).toContain("/assets/aistudio/turntable/adham_180.png");
    expect(markup).toContain('role="slider"');
    expect(markup).toContain('aria-valuemax="360"');
    expect(markup).toContain('data-jumping="false"');
    expect(markup).toContain("انقر للشقلبة");
    expect(markup).toContain("انقر على أدهم للشقلبة 360°");
  });
});
