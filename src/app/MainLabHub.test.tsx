import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import MainLabHub, { type WelcomeStage } from "./MainLabHub";

function renderStage(stage: WelcomeStage) {
  return renderToStaticMarkup(
    <MainLabHub
      stage={stage}
      onStart={vi.fn()}
      onLibrary={vi.fn()}
      onPlayground={vi.fn()}
      onStudio={vi.fn()}
      onGarage={vi.fn()}
    />,
  );
}

describe("MainLabHub welcome flow", () => {
  it("shows only Adham's portrait and START on first launch", () => {
    const markup = renderStage("start");
    expect(markup).toContain('src="/assets/adham-home-portrait.png"');
    expect(markup).toContain(">START</button>");
    expect((markup.match(/<button/g) ?? [])).toHaveLength(1);
    expect(markup).not.toContain("المكتبة");
    expect(markup).not.toContain("الإنجازات");
  });

  it("shows the unconditional birthday message in two exact lines", () => {
    const markup = renderStage("birthday");
    const visibleText = markup.replace(/&#x27;/g, "'");
    expect(markup).toContain("welcome-birthday__card");
    expect(markup).toContain("حبيناك من غير أسباب و بنحبك بدون شروط ، و هنحبك في كل الظروف");
    expect(visibleText).toContain("كل ١١ سنة و إنتا طيب و من ربك قريب يا ' دو دو '");
    expect((markup.match(/<p(?:\s|>)/g) ?? [])).toHaveLength(2);
  });

  it("shows the four destinations in the approved vertical-menu order", () => {
    const markup = renderStage("menu");
    const labels = ["المكتبة", "الملعب", "الاستوديو", "الجراج"];
    const positions = labels.map((label) => markup.indexOf(label));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
    expect((markup.match(/class="welcome-menu__item /g) ?? [])).toHaveLength(4);
    expect(markup).not.toContain("الإنجازات");
  });
});
