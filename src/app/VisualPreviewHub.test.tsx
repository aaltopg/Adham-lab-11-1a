import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import VisualPreviewHub from "./VisualPreviewHub";

describe("VisualPreviewHub", () => {
  it("starts on the current Main Lab Hub and exposes compact scene controls", () => {
    vi.stubGlobal("window", { location: { href: "http://localhost/?preview=1" } });
    try {
      const markup = renderToStaticMarkup(<VisualPreviewHub />);
      expect(markup).toContain('data-view="animated-9x16"');
      expect(markup).toContain("ENGINEERED WITH LOVE BY DAD");
      expect(markup).toContain('id="preview-scene-select"');
      expect(markup).toContain('aria-label="اختيار شاشة المعاينة"');
      expect(markup).toContain('aria-label="المشهد السابق"');
      expect(markup).toContain('aria-label="المشهد التالي"');
      expect(markup).toContain("المعمل الرئيسي");
      expect(markup).not.toContain('class="home-screen"');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
