import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import TouchControls from "./TouchControls";

describe("TouchControls", () => {
  it("renders left, down, right, and jump controls with accessible labels", () => {
    const markup = renderToStaticMarkup(<TouchControls onHold={vi.fn()} />);

    expect(markup).toContain('data-direction="left"');
    expect(markup).toContain('data-direction="down"');
    expect(markup).toContain('data-direction="right"');
    expect(markup).toContain('data-direction="jump"');
    expect(markup).toContain('aria-label="انزل للأسفل"');
    expect(markup).toContain("▼");
    expect(markup.indexOf('data-direction="left"')).toBeLessThan(markup.indexOf('data-direction="down"'));
    expect(markup.indexOf('data-direction="down"')).toBeLessThan(markup.indexOf('data-direction="right"'));
  });
});
