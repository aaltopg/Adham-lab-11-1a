import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import WindGliderMiniGame from "./WindGliderMiniGame";

describe("WindGliderMiniGame upgraded arcade stage", () => {
  it("renders the upgraded flight canvas, gate pips, stars, and controls for the watch route", () => {
    const markup = renderToStaticMarkup(<WindGliderMiniGame route="watch" onComplete={vi.fn()} />);
    expect(markup).toContain('data-stage="wind-glider-game"');
    expect(markup).toContain("طيران أدهم الشراعي");
    expect(markup).toContain("<canvas");
    expect(markup).toContain("مراقبة الريح");
    expect(markup).toContain("اعبر الحلقة");
    expect(markup).toContain('role="slider"');
    expect(markup).toContain('aria-label="ارفع الطائرة"');
    expect(markup).toContain('aria-label="اخفض الطائرة"');
  });

  it("renders gust route styling and badge cleanly", () => {
    const markup = renderToStaticMarkup(<WindGliderMiniGame route="gust" onComplete={vi.fn()} />);
    expect(markup).toContain("wg-shell--gust");
    expect(markup).toContain("دفعة هواء");
  });
});
