import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AdhamHeroCanvas, { ADHAM_HERO_ASSETS } from "./AdhamHeroCanvas";
import CompanionRobot from "./CompanionRobot";

describe("AdhamHeroCanvas", () => {
  it.each(["explorer", "inventor", "champion"] as const)("renders an accessible pending-art state for %s", (mode) => {
    const markup = renderToStaticMarkup(<AdhamHeroCanvas mode={mode} expression="happy" />);
    expect(markup).toContain(`data-mode="${mode}"`);
    expect(markup).toContain('role="img"');
    expect(markup).toContain("العمل الفني للشخصية قيد التجهيز");
  });

  it("uses stable, mode-specific asset URLs when artwork exists", () => {
    expect(ADHAM_HERO_ASSETS).toEqual({
      explorer: "/assets/adham-explorer.png",
      inventor: "/assets/adham-inventor.png",
      champion: "/assets/adham-champion.png",
    });
    const markup = renderToStaticMarkup(<AdhamHeroCanvas mode="explorer" expression="excited" assetAvailable />);
    expect(markup).toContain('src="/assets/adham-explorer.png"');
    expect(markup).toContain('alt="أدهم — المستكشف — متحمس"');
  });

  it.each(Object.entries(ADHAM_HERO_ASSETS))("ships the %s character asset", (_mode, url) => {
    const assetPath = fileURLToPath(new URL(`../../public${url}`, import.meta.url));
    expect(existsSync(assetPath)).toBe(true);
  });
});

describe("CompanionRobot", () => {
  it("renders an accessible companion and optional speech bubble", () => {
    const markup = renderToStaticMarkup(<CompanionRobot message="جاهز يا أدهم؟" />);
    expect(markup).toContain('role="img"');
    expect(markup).toContain("روبوت أدهم المساعد");
    expect(markup).toContain("جاهز يا أدهم؟");
  });

  it("keeps the robot available without a speech bubble", () => {
    const markup = renderToStaticMarkup(<CompanionRobot />);
    expect(markup).toContain('aria-label="روبوت أدهم المساعد"');
    expect(markup).not.toContain("speech-bubble");
  });
});
