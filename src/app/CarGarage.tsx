import { useEffect, useMemo, useRef, useState } from "react";
import { useNarrator } from "./useNarrator";
import CarMemoryGame from "./CarMemoryGame";
import TurboHighwayMiniGame from "./TurboHighwayMiniGame";
import {
  CAR_BRANDS,
  findBrand,
  GARAGE_LOGO_POSTER,
  GARAGE_POSTER_HEIGHT,
  GARAGE_POSTER_WIDTH,
  type CarBrand,
} from "./carBrandCatalog";
import "./car-garage.css";

type Dream = "lanos" | "lancer";
type BrandFilter = "all" | "found" | "new" | "german" | "japanese" | "european" | "amer-kor";
type QuizLength = 5 | 10 | "symbols" | "all";

const carColors = [
  { name: "فضي", tintClass: "", hex: "#cbd5e1" },
  { name: "أزرق", tintClass: "garage-car-tint--c1", hex: "#3b82f6" },
  { name: "أحمر", tintClass: "garage-car-tint--c2", hex: "#ef4444" },
  { name: "أخضر", tintClass: "garage-car-tint--c3", hex: "#22c55e" },
  { name: "ذهبي", tintClass: "garage-car-tint--c4", hex: "#eab308" },
  { name: "أسود لؤلؤي", tintClass: "garage-car-tint--c5", hex: "#334155" },
] as const;

const CAR_IMAGES: Record<Dream, string> = {
  lanos: "/src/assets/images/car_chevrolet_lanos_realistic_1797703489699.jpg",
  lancer: "/src/assets/images/car_mitsubishi_lancer_boma_realistic_1797703489926.jpg",
};

const VALID_IDS = new Set(CAR_BRANDS.map((b) => b.id));

function shuffleList<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function readCarColor() {
  try {
    const n = Number(localStorage.getItem("adham-garage-color") ?? 0);
    return Number.isInteger(n) && n >= 0 && n < carColors.length ? n : 0;
  } catch {
    return 0;
  }
}

function readBestScore() {
  try {
    const score = Number(localStorage.getItem("adham-garage-best-score") ?? 0);
    return Number.isInteger(score) && score >= 0 && score <= 5 ? score : 0;
  } catch {
    return 0;
  }
}

function readBestStreak() {
  try {
    const n = Number(localStorage.getItem("adham-garage-best-streak") ?? 0);
    return Number.isInteger(n) && n >= 0 && n <= CAR_BRANDS.length ? n : 0;
  } catch {
    return 0;
  }
}

function readKnownBrands(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem("adham-garage-known-brands") ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((id): id is string => typeof id === "string" && VALID_IDS.has(id));
  } catch {
    return [];
  }
}

function readDream(): Dream | null {
  try {
    const value = localStorage.getItem("adham-dream-car");
    return value === "lanos" || value === "lancer" ? value : null;
  } catch {
    return null;
  }
}

export function ChromeBrandBadge({
  brand,
  variant = "card",
}: {
  brand: CarBrand;
  variant?: "mini" | "card" | "detail" | "quiz";
}) {
  const { x, y, w, h } = brand.crop;
  return (
    <svg
      className={`chrome-badge-svg${variant !== "card" ? ` chrome-badge-svg--${variant}` : ""}`}
      viewBox={`${x} ${y} ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <image
        href={GARAGE_LOGO_POSTER}
        x="0"
        y="0"
        width={GARAGE_POSTER_WIDTH}
        height={GARAGE_POSTER_HEIGHT}
      />
    </svg>
  );
}

function CarIllustration({ model, colorIndex = 0 }: { model: Dream; colorIndex?: number }) {
  const [failed, setFailed] = useState(false);
  const lancer = model === "lancer";
  const color = carColors[colorIndex] ?? carColors[0];
  const label = `صورة واقعية لـ${lancer ? "ميتسوبيشي لانسر بومة" : "شيفروليه لانوس"} · ${color.name}`;

  if (failed) {
    return (
      <div className="garage-car-frame garage-car-fallback" role="img" aria-label={label}>
        <strong>{lancer ? "MITSUBISHI LANCER" : "CHEVROLET LANOS"}</strong>
        <span>{lancer ? "ميتسوبيشي لانسر بومة" : "شيفروليه لانوس"}</span>
      </div>
    );
  }

  return (
    <div className={`garage-car-frame garage-car-frame--c${colorIndex}`}>
      <img
        className="garage-car-photo"
        src={CAR_IMAGES[model]}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
      {color.tintClass && <span className={`garage-car-tint ${color.tintClass}`} aria-hidden="true" />}
      <span className="garage-car-scrim" aria-hidden="true" />
      <span className="garage-car-color-note" aria-hidden="true">
        {color.name}
      </span>
    </div>
  );
}

function makeChoices(targetId: string): CarBrand[] {
  const target = findBrand(targetId) ?? CAR_BRANDS[0];
  const distractors = shuffleList(CAR_BRANDS.filter((b) => b.id !== target.id)).slice(0, 3);
  return shuffleList([target, ...distractors]);
}

export default function CarGarage({ onBack, previewOnly = false }: { onBack: () => void; previewOnly?: boolean }) {
  const narrator = useNarrator(undefined, previewOnly);
  const [dream, setDream] = useState<Dream | null>(readDream);
  const [mode, setMode] = useState<"garage" | "quiz" | "result" | "memory" | "race">("garage");
  const [albumView, setAlbumView] = useState<"grid" | "poster">("grid");
  const [brandFilter, setBrandFilter] = useState<BrandFilter>("all");
  const [search, setSearch] = useState("");
  const [albumBrandId, setAlbumBrandId] = useState<string | null>(null);
  const [colorIndex, setColorIndex] = useState(readCarColor);
  const [knownBrands, setKnownBrands] = useState<string[]>(readKnownBrands);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [bestStreak, setBestStreak] = useState(readBestStreak);

  // Quiz state
  const [quizLength, setQuizLength] = useState<QuizLength>(5);
  const [order, setOrder] = useState<string[]>(() => ["mitsubishi", "chevrolet", "mercedes", "toyota", "audi"]);
  const [options, setOptions] = useState<CarBrand[]>(() => makeChoices("mitsubishi"));
  const [round, setRound] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrongPicked, setWrongPicked] = useState<string[]>([]);
  const [answered, setAnswered] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState("");

  const quizTitleRef = useRef<HTMLHeadingElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const chevyBrand = findBrand("chevrolet")!;
  const mitsuBrand = findBrand("mitsubishi")!;
  const targetBrand = findBrand(order[round]) ?? CAR_BRANDS[0];
  const albumBrand = findBrand(albumBrandId);

  useEffect(() => {
    if (mode === "quiz") quizTitleRef.current?.focus();
  }, [mode, round]);

  useEffect(() => {
    const refresh = () => {
      setKnownBrands(readKnownBrands());
      setDream(readDream());
      setColorIndex(readCarColor());
      setBestScore(readBestScore());
      setBestStreak(readBestStreak());
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const visibleBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CAR_BRANDS.filter((brand) => {
      if (brandFilter === "found" && !knownBrands.includes(brand.id)) return false;
      if (brandFilter === "new" && knownBrands.includes(brand.id)) return false;
      if (brandFilter === "german" && brand.origin !== "german") return false;
      if (brandFilter === "japanese" && brand.origin !== "japanese") return false;
      if (brandFilter === "european" && brand.origin !== "european") return false;
      if (brandFilter === "amer-kor" && brand.origin !== "american" && brand.origin !== "korean") return false;
      if (!q) return true;
      return (
        brand.name.includes(q) ||
        brand.en.toLowerCase().includes(q) ||
        brand.country.includes(q)
      );
    });
  }, [brandFilter, knownBrands, search]);

  const markBrandKnown = (id: string) => {
    setKnownBrands((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      if (!previewOnly) {
        try {
          localStorage.setItem("adham-garage-known-brands", JSON.stringify(next));
        } catch {
          // Optional local save.
        }
      }
      return next;
    });
  };

  const selectAlbumBrand = (id: string) => {
    setAlbumBrandId(id);
    detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const chooseDream = (car: Dream) => {
    setDream(car);
    if (!previewOnly) {
      try {
        localStorage.setItem("adham-dream-car", car);
      } catch {
        // Optional local save.
      }
    }
    narrator.speak(
      car === "lanos"
        ? "اخترت شيفروليه لانوس، العربية اللي بتفكرك بجدو محمد."
        : "اخترت ميتسوبيشي لانسر بومة، العربية اللي بتفكرك بجدو سيد.",
      true,
    );
  };

  const startQuiz = (lengthChoice: QuizLength = quizLength) => {
    narrator.stop();
    setAlbumBrandId(null);
    const symbolPool = CAR_BRANDS.filter((b) => b.quizSafe).map((b) => b.id);
    const allPool = CAR_BRANDS.map((b) => b.id);

    const nextOrder =
      lengthChoice === "all"
        ? shuffleList(allPool)
        : lengthChoice === "symbols"
          ? shuffleList(symbolPool)
          : shuffleList(symbolPool).slice(0, lengthChoice);

    setOrder(nextOrder);
    setOptions(makeChoices(nextOrder[0]));
    setRound(0);
    setCorrectCount(0);
    setMistakes(0);
    setStreak(0);
    setWrongPicked([]);
    setAnswered(false);
    setShowHint(false);
    setFeedback("");
    setMode("quiz");
  };

  const answer = (brandId: string) => {
    if (answered || wrongPicked.includes(brandId)) return;
    if (brandId === targetBrand.id) {
      setAnswered(true);
      setCorrectCount((c) => c + 1);
      setStreak((s) => {
        const nextStreak = s + 1;
        setBestStreak((prev) => {
          const updated = Math.max(prev, nextStreak);
          if (!previewOnly) {
            try {
              localStorage.setItem("adham-garage-best-streak", String(updated));
            } catch {
              // Optional local save.
            }
          }
          return updated;
        });
        return nextStreak;
      });
      markBrandKnown(targetBrand.id);
      setFeedback(`صح يا بطل! دي علامة ${targetBrand.name} (${targetBrand.en}). ${targetBrand.fact}`);
    } else {
      setStreak(0);
      setMistakes((m) => m + 1);
      setWrongPicked((prev) => [...prev, brandId]);
      setFeedback("مش هي دي — بص على تفاصيل الكروم وجرّب تاني!");
    }
  };

  const nextQuestion = () => {
    if (round >= order.length - 1) {
      // Save normalized 0..5 score to stay 100% compatible with MainLabHub & HomeScreen
      const ratioScore = Math.min(5, Math.round((Math.max(0, order.length - mistakes) / order.length) * 5));
      setBestScore((prev) => {
        const updated = Math.max(prev, ratioScore);
        if (!previewOnly) {
          try {
            localStorage.setItem("adham-garage-best-score", String(updated));
          } catch {
            // Optional local save.
          }
        }
        return updated;
      });
      setMode("result");
      return;
    }

    const nextIdx = round + 1;
    setRound(nextIdx);
    setOptions(makeChoices(order[nextIdx]));
    setWrongPicked([]);
    setShowHint(false);
    setAnswered(false);
    setFeedback("");
  };

  const discoveredPct = Math.round((knownBrands.length / CAR_BRANDS.length) * 100);
  const accuracyPct = order.length > 0 ? Math.max(0, Math.round(((order.length - mistakes) / order.length) * 100)) : 100;

  if (mode === "race") {
    return (
      <TurboHighwayMiniGame
        playerColor={(carColors[colorIndex] ?? carColors[3]).hex}
        carLabel={dream === "lancer" ? "ميتسوبيشي لانسر" : dream === "lanos" ? "شيفروليه لانوس" : undefined}
        previewOnly={previewOnly}
        onBack={() => setMode("garage")}
      />
    );
  }

  return (
    <section className="car-garage" dir="rtl" aria-label="جراج أدهم">
      <header className="garage-header">
        <div>
          <span className="eyebrow" dir="ltr">
            ADHAM LAB 11 · CHROME GARAGE
          </span>
          <h1>جراج أدهم</h1>
        </div>
        <button className="home-tool" onClick={mode === "garage" ? onBack : () => setMode("garage")}>
          ← {mode === "garage" ? "القائمة" : "الجراج"}
        </button>
      </header>

      {previewOnly && (
        <p className="preview-only-note" role="status">
          وضع معاينة: اختياراتك هنا مؤقتة ومش هتغيّر الحفظ الحقيقي.
        </p>
      )}

      {mode === "garage" && (
        <>
          <p className="garage-subtitle">
            معرض الكروم الحقيقي — اكتشف <strong>{CAR_BRANDS.length}</strong> علامة سيارة عالمية، لوّن عربيات جدو محمد وجدو سيد، وتحدّى نفسك في معرفة الشعارات!
          </p>

          <div className="garage-stats-bar" role="status" aria-label="إحصائيات الجراج">
            <div className="garage-stat-box">
              <strong>
                {knownBrands.length} / {CAR_BRANDS.length}
              </strong>
              <span>علامة مكتشفة ({discoveredPct}٪)</span>
            </div>
            <div className="garage-stat-box">
              <strong>🔥 {bestStreak}</strong>
              <span>أطول سلسلة</span>
            </div>
            <div className="garage-stat-box">
              <strong>🏅 {bestScore} / 5</strong>
              <span>أفضل تقييم</span>
            </div>
          </div>

          <div className="dream-cars">
            {(["lanos", "lancer"] as const).map((car) => {
              const badge = car === "lanos" ? chevyBrand : mitsuBrand;
              return (
                <button
                  key={car}
                  type="button"
                  className={`dream-car ${dream === car ? "chosen" : ""}`}
                  aria-pressed={dream === car}
                  onClick={() => chooseDream(car)}
                >
                  <CarIllustration model={car} colorIndex={colorIndex} />
                  <div className="dream-car__meta">
                    <ChromeBrandBadge brand={badge} variant="mini" />
                    <strong>{car === "lanos" ? "شيفروليه لانوس" : "ميتسوبيشي لانسر بومة"}</strong>
                  </div>
                  <span>{car === "lanos" ? "عربية جدو محمد ❤️" : "عربية جدو سيد ❤️"}</span>
                  <small>{dream === car ? "✓ اختيارك المحفوظ" : "اختار العربية"}</small>
                </button>
              );
            })}
          </div>

          <fieldset className="garage-colors">
            <legend>لون عربيات أحلامك</legend>
            {carColors.map((color, i) => (
              <button
                key={color.name}
                type="button"
                aria-pressed={colorIndex === i}
                onClick={() => {
                  setColorIndex(i);
                  if (!previewOnly) {
                    try {
                      localStorage.setItem("adham-garage-color", String(i));
                    } catch {
                      // Optional local preference.
                    }
                  }
                }}
              >
                <span className={`garage-swatch garage-swatch--${i}`} aria-hidden="true" />
                {color.name}
              </button>
            ))}
          </fieldset>

          <details className="garage-comparison">
            <summary>قارن عربية جدو محمد وعربية جدو سيد</summary>
            <p>
              <strong>شيفروليه لانوس</strong> · البابيون الذهبي · عربية جدو محمد ❤️
            </p>
            <p>
              <strong>ميتسوبيشي لانسر بومة</strong> · الثلاث ماسات · عربية جدو سيد ❤️
            </p>
          </details>

          <div className="garage-mode-pills" role="group" aria-label="اختر طول التحدي">
            {(
              [
                { id: 5, label: "تحدي سريع (5)" },
                { id: 10, label: "تحدي الأبطال (10)" },
                { id: "symbols", label: "كل الرموز الصافية" },
                { id: "all", label: "الـ 35 علامة كاملة" },
              ] as const
            ).map((opt) => (
              <button
                key={String(opt.id)}
                type="button"
                className="garage-pill"
                aria-pressed={quizLength === opt.id}
                onClick={() => setQuizLength(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="garage-quick-launch">
            <button type="button" className="story-action" onClick={() => startQuiz(quizLength)}>
              ابدأ تحدي علامات الكروم ▶
            </button>
            <button
              type="button"
              className="story-action garage-race-btn"
              onClick={() => {
                narrator.stop();
                setMode("race");
              }}
            >
              🏎️ تحدي سباق السيارات
            </button>
            <button
              type="button"
              className="secondary-action"
              onClick={() => {
                narrator.stop();
                setMode("memory");
              }}
            >
              🃏 ذاكرة عربيات جدو
            </button>
          </div>

          <div className="garage-collection" id="garage-emblem-wall">
            <div className="garage-collection__head">
              <h2>
                جدار الكروم · {knownBrands.length} / {CAR_BRANDS.length}
              </h2>
              <div className="garage-view-switch" role="group" aria-label="طريقة عرض الشعارات">
                <button
                  type="button"
                  aria-pressed={albumView === "grid"}
                  onClick={() => setAlbumView("grid")}
                >
                  شبكة الكروم
                </button>
                <button
                  type="button"
                  aria-pressed={albumView === "poster"}
                  onClick={() => setAlbumView("poster")}
                >
                  اللوحة الكاملة
                </button>
              </div>
            </div>

            {albumView === "grid" ? (
              <>
                <input
                  type="search"
                  className="garage-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث عن علامة أو بلد (مثل: تويوتا، BMW، ألمانيا)..."
                  aria-label="ابحث في علامات السيارات"
                />

                <div className="garage-brand-filters" role="group" aria-label="فلترة ألبوم الماركات">
                  {(
                    [
                      { id: "all", label: `الكل (${CAR_BRANDS.length})` },
                      { id: "found", label: `اكتشفناها (${knownBrands.length})` },
                      { id: "new", label: `لسه (${CAR_BRANDS.length - knownBrands.length})` },
                      { id: "german", label: "ألمانيا 🇩🇪" },
                      { id: "japanese", label: "اليابان 🇯🇵" },
                      { id: "european", label: "أوروبا 🇪🇺" },
                      { id: "amer-kor", label: "أمريكا وكوريا" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={brandFilter === f.id}
                      onClick={() => setBrandFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="brand-list">
                  {visibleBrands.map((brand) => {
                    const found = knownBrands.includes(brand.id);
                    return (
                      <button
                        key={brand.id}
                        type="button"
                        className={`brand-card${found ? " brand-card--found" : ""}`}
                        aria-pressed={albumBrandId === brand.id}
                        aria-label={`${brand.name}${found ? "، بطاقة مكتشفة" : "، اضغط للتعرف عليها"}`}
                        onClick={() => selectAlbumBrand(brand.id)}
                      >
                        <ChromeBrandBadge brand={brand} variant="card" />
                        <span>{brand.name}</span>
                        <small>{found ? "✓ اكتشفناها" : brand.country}</small>
                      </button>
                    );
                  })}
                </div>
                {visibleBrands.length === 0 && (
                  <p role="status">مفيش علامة بالاسم ده — جرّب كلمة تانية!</p>
                )}
              </>
            ) : (
              <div className="garage-poster-wall" role="region" aria-label="لوحة شعارات السيارات الكاملة">
                <svg
                  className="garage-poster-svg"
                  viewBox={`0 0 ${GARAGE_POSTER_WIDTH} ${GARAGE_POSTER_HEIGHT}`}
                  role="group"
                  aria-label="اضغط على أي شعار في اللوحة لعرض معلوماته"
                >
                  <image
                    href={GARAGE_LOGO_POSTER}
                    x="0"
                    y="0"
                    width={GARAGE_POSTER_WIDTH}
                    height={GARAGE_POSTER_HEIGHT}
                  />
                  {CAR_BRANDS.map((brand) => {
                    const found = knownBrands.includes(brand.id);
                    const selected = albumBrandId === brand.id;
                    return (
                      <g
                        key={brand.id}
                        className={`poster-hotspot${found ? " poster-hotspot--found" : ""}${selected ? " poster-hotspot--selected" : ""}`}
                        role="button"
                        tabIndex={0}
                        aria-label={`${brand.name} (${brand.en})`}
                        onClick={() => selectAlbumBrand(brand.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectAlbumBrand(brand.id);
                          }
                        }}
                      >
                        <rect
                          x={brand.crop.x}
                          y={brand.crop.y}
                          width={brand.crop.w}
                          height={brand.crop.h + 30}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}

            {albumBrand && (
              <div ref={detailRef} className="garage-brand-detail" aria-live="polite">
                <ChromeBrandBadge brand={albumBrand} variant="detail" />
                <div className="garage-brand-detail__body">
                  <div className="garage-brand-detail__head">
                    <strong>{albumBrand.name}</strong>
                    <span className="garage-brand-detail__en" dir="ltr">
                      {albumBrand.en}
                    </span>
                    <span className="garage-brand-detail__country">{albumBrand.country}</span>
                  </div>
                  <p className="garage-brand-detail__fact">{albumBrand.fact}</p>
                  <p className="garage-brand-detail__hint">التلميح: {albumBrand.hint}</p>
                  <div className="garage-brand-detail__actions">
                    {narrator.available && (
                      <button
                        type="button"
                        className="secondary-action"
                        onClick={() =>
                          narrator.speak(`${albumBrand.name}. ${albumBrand.fact}`, true)
                        }
                      >
                        ♪ اسمع المعلومة بالمصري
                      </button>
                    )}
                    {!knownBrands.includes(albumBrand.id) && (
                      <button
                        type="button"
                        className="secondary-action"
                        onClick={() => markBrandKnown(albumBrand.id)}
                      >
                        ✓ علّمها مكتشفة
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {mode === "memory" && <CarMemoryGame renderCar={(model) => <CarIllustration model={model} />} />}

      {mode === "quiz" && (
        <div className="garage-quiz">
          <div className="garage-quiz__top">
            <span className="eyebrow">
              السؤال {round + 1} / {order.length}
            </span>
            {streak > 0 && <span className="garage-streak">🔥 سلسلة {streak}</span>}
          </div>
          <progress
            className="garage-quiz-progress"
            max={order.length}
            value={round + (answered ? 1 : 0)}
            aria-label="تقدم تحدي علامات العربيات"
          />
          <h2 ref={quizTitleRef} tabIndex={-1}>
            دي علامة عربية إيه؟
          </h2>
          <div className="quiz-badge">
            <ChromeBrandBadge brand={targetBrand} variant="quiz" />
          </div>
          <button
            type="button"
            className="secondary-action"
            aria-expanded={showHint}
            onClick={() => setShowHint((value) => !value)}
          >
            {showHint ? "إخفاء التلميح" : "💡 تلميح"}
          </button>
          {showHint && (
            <p className="garage-hint" role="note">
              {targetBrand.hint} · ({targetBrand.country})
            </p>
          )}
          <div className="garage-options">
            {options.map((brand) => {
              const isCorrect = answered && brand.id === targetBrand.id;
              const isWrong = wrongPicked.includes(brand.id);
              return (
                <button
                  key={brand.id}
                  type="button"
                  className={`garage-option-btn${isCorrect ? " garage-option-btn--correct" : isWrong ? " garage-option-btn--wrong" : ""}`}
                  disabled={answered || isWrong}
                  onClick={() => answer(brand.id)}
                >
                  <span>{brand.name}</span>
                  <small dir="ltr">{brand.en}</small>
                </button>
              );
            })}
          </div>
          <p role="status" aria-live="polite" aria-atomic="true">
            {feedback}
          </p>
          {answered && (
            <button type="button" className="story-action" onClick={nextQuestion}>
              {round === order.length - 1 ? "شوف النتيجة 🏅" : "السؤال التالي ▶"}
            </button>
          )}
        </div>
      )}

      {mode === "result" && (
        <div className="garage-quiz">
          <div className="garage-result-medal" aria-hidden="true">
            {accuracyPct >= 90 ? "🥇" : accuracyPct >= 70 ? "🥈" : "🥉"}
          </div>
          <h2>
            {accuracyPct >= 90
              ? "بطل الكروم يا أدهم!"
              : accuracyPct >= 70
                ? "خبير العربيات!"
                : "مستكشف شاطر!"}
          </h2>
          <p>
            جاوبت <strong>{correctCount}</strong> من <strong>{order.length}</strong> علامات بنجاح (دقة{" "}
            {accuracyPct}٪).
          </p>
          <p>
            اكتشفت دلوقتي <strong>{knownBrands.length}</strong> من {CAR_BRANDS.length} علامة في جدار الكروم!
          </p>
          <p>أطول سلسلة: 🔥 {bestStreak} · محاولات إضافية: {mistakes}</p>
          <div className="garage-quick-launch">
            <button type="button" className="story-action" onClick={() => startQuiz(quizLength)}>
              ↻ العب تاني
            </button>
            <button type="button" className="secondary-action" onClick={() => setMode("garage")}>
              ارجع للجراج
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
