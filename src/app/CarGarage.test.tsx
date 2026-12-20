import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CarGarage from "./CarGarage";
import { CAR_BRANDS, GARAGE_LOGO_POSTER, GARAGE_POSTER_HEIGHT, GARAGE_POSTER_WIDTH } from "./carBrandCatalog";

describe("CarGarage 35-brand Chrome Showroom upgrade", () => {
  it("maps all 35 real car brands cleanly within the poster bounds", () => {
    expect(CAR_BRANDS).toHaveLength(35);
    const ids = new Set(CAR_BRANDS.map((b) => b.id));
    expect(ids.size).toBe(35);

    for (const brand of CAR_BRANDS) {
      expect(brand.crop.x).toBeGreaterThanOrEqual(0);
      expect(brand.crop.y).toBeGreaterThanOrEqual(0);
      expect(brand.crop.x + brand.crop.w).toBeLessThanOrEqual(GARAGE_POSTER_WIDTH);
      expect(brand.crop.y + brand.crop.h).toBeLessThanOrEqual(GARAGE_POSTER_HEIGHT);
      expect(brand.fact.length).toBeGreaterThan(8);
    }
  });

  it("renders the upgraded Chrome Garage with the poster artwork, filters, dream cars, and quiz launch", () => {
    const markup = renderToStaticMarkup(<CarGarage previewOnly onBack={vi.fn()} />);
    expect(markup).toContain(GARAGE_LOGO_POSTER);
    expect(markup).toContain("جدار الكروم");
    expect(markup).toContain("اللوحة الكاملة");
    expect(markup).toContain("شيفروليه لانوس");
    expect(markup).toContain("ميتسوبيشي لانسر بومة");
    expect(markup).toContain("تحدي سريع (5)");
    expect(markup).toContain("الـ 35 علامة كاملة");
    expect(markup).toContain("تحدي سباق السيارات");
    expect(markup).toContain("مرسيدس-بنز");
    expect(markup).toContain("فيراري");
    expect(markup).toContain("تويوتا");
    expect(markup).toContain("بي إم دبليو");
  });
});
