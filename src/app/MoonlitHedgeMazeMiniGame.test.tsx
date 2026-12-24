import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({ default: {} }));
vi.mock("../game/scenes/MoonlitHedgeMazeScene", () => ({
  MoonlitHedgeMazeScene: class {},
}));

import MoonlitHedgeMazeMiniGame from "./MoonlitHedgeMazeMiniGame";

describe("MoonlitHedgeMazeMiniGame", () => {
  it("shows the loading message and keeps gameplay controls unavailable before Phaser is ready", () => {
    const markup = renderToStaticMarkup(<MoonlitHedgeMazeMiniGame onBack={vi.fn()} />);

    expect(markup).toContain('data-stage="moonlit-hedge-maze-game"');
    expect(markup).toContain("بِسْكُوتُ الخُطُوطِ");
    expect(markup).toContain("جاري التحميــــــــــل ••••••");
    expect(markup).toContain("الصبر مفتاح ١٣");
    expect(markup).not.toContain('aria-label="أزرار الحركة"');
    expect(markup).not.toContain('aria-label="خطوة لأعلى"');
    expect(markup).not.toContain("WASD");
    expect(markup).not.toMatch(/game over|health|lives|credits/i);
  });
});
