import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("phaser", () => ({ default: {} }));
vi.mock("../game/scenes/MoonlitHedgeMazeScene", () => ({
  MoonlitHedgeMazeScene: class {},
}));

import MoonlitHedgeMazeMiniGame from "./MoonlitHedgeMazeMiniGame";

describe("MoonlitHedgeMazeMiniGame", () => {
  it("renders the approved game title, touch controls, keyboard guidance and simple exit objective", () => {
    const markup = renderToStaticMarkup(<MoonlitHedgeMazeMiniGame onBack={vi.fn()} />);

    expect(markup).toContain('data-stage="moonlit-hedge-maze-game"');
    expect(markup).toContain("بِسْكُوتُ الخُطُوطِ");
    expect(markup).toContain("البوابة الذهبية");
    expect(markup).toContain('aria-label="أزرار الحركة"');
    expect(markup).toContain('aria-label="خطوة لأعلى"');
    expect(markup).toContain("WASD");
    expect(markup).not.toMatch(/game over|health|lives|credits/i);
  });
});
