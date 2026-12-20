import { CORKBOARD_ARTWORK, loadCustomRobot, type ExtendedGalleryStats } from "./labGalleryData";
import "./gallery-extras.css";

type Props = {
  stats: ExtendedGalleryStats;
  isAr: boolean;
  onZoomImage: (src: string, title: string, alt: string) => void;
  onJump: (target: "garage" | "studio" | "passport" | "robot-builder" | "find-robots" | "championship") => void;
};

export default function CorkboardGalleryView({ stats, isAr, onZoomImage, onJump }: Props) {
  const robot = loadCustomRobot();
  const dreamCarImg =
    stats.dreamCarId === "lanos"
      ? "/src/assets/images/car_chevrolet_lanos_realistic_1797703489699.jpg"
      : "/src/assets/images/car_mitsubishi_lancer_boma_realistic_1797703489926.jpg";

  return (
    <div className="gx-wrap" data-stage="corkboard-gallery">
      <div className="gx-head">
        <div>
          <h2>{isAr ? "لوحة الفلّين التفاعلية للذكريات" : "INTERACTIVE CORKBOARD GALLERY"}</h2>
          <p>
            {isAr
              ? "ذكرياتك وإنجازاتك وسيارتك وروبوتك المخصص مثبتة بدبابيس داخل لوحة المعمل."
              : "Your achievements, dream car, custom robot, and certificates pinned on the lab board."}
          </p>
        </div>
        <button
          type="button"
          className="gallery-btn"
          onClick={() =>
            onZoomImage(
              CORKBOARD_ARTWORK,
              isAr ? "لوحة الإلهام الأصلية لمعمل أدهم 11" : "Adham Lab 11 Inspiration Corkboard",
              isAr ? "لوحة الفلّين الملهمة لمعمل أدهم 11" : "Adham Lab 11 corkboard inspiration",
            )
          }
        >
          {isAr ? "عرض لوحة الإلهام كاملة" : "View Full Inspiration"}
        </button>
      </div>

      <div className="gx-corkboard" aria-label={isAr ? "لوحة الفلّين" : "Corkboard"}>
        <div className="gx-cork-grid">
          <article className="gx-pin-card" style={{ ["--pin-tilt" as string]: "-1.5deg", ["--pin-color" as string]: "#dc2626" }}>
            <img
              src="/assets/adham-home-portrait.png"
              alt={isAr ? "صورة أدهم" : "Adham portrait"}
              referrerPolicy="no-referrer"
            />
            <h3>{isAr ? "أدهم · قائد معمل 11" : "ADHAM · LAB 11"}</h3>
            <p>{isAr ? stats.creatorRankAr : stats.creatorRankEn}</p>
            <button type="button" className="gx-pin-btn" onClick={() => onJump("passport")}>
              {isAr ? "افتح جواز السفر" : "Open Passport"}
            </button>
          </article>

          <article className="gx-pin-card" style={{ ["--pin-tilt" as string]: "1.4deg", ["--pin-color" as string]: "#2563eb" }}>
            <img
              src={CORKBOARD_ARTWORK}
              alt={isAr ? "لوحة الإلهام والروبوتات" : "Inspiration corkboard"}
              referrerPolicy="no-referrer"
            />
            <h3>{isAr ? "خريطة الإلهام والذكريات" : "Inspiration & Memories"}</h3>
            <p>{isAr ? "اضغط لتكبير اللوحة والبحث عن التفاصيل المخفية." : "Tap to zoom and explore hidden lab details."}</p>
            <button type="button" className="gx-pin-btn" onClick={() => onJump("find-robots")}>
              {isAr ? "اعثر على الروبوتات" : "Find the Robots"}
            </button>
          </article>

          <article className="gx-pin-card" style={{ ["--pin-tilt" as string]: "-1deg", ["--pin-color" as string]: "#f59e0b" }}>
            <img
              src={dreamCarImg}
              alt={isAr ? "سيارة أحلام أدهم" : "Adham's dream car"}
              referrerPolicy="no-referrer"
            />
            <h3>{stats.dreamCar ?? (isAr ? "جراج الكروم (35 ماركة)" : "Chrome Garage (35 Brands)")}</h3>
            <p>
              {isAr
                ? `اكتشفت ${stats.knownBrands} من ${stats.totalBrands} ماركة · أفضل سباق ${stats.highwayBest}`
                : `${stats.knownBrands}/${stats.totalBrands} brands discovered · Best race ${stats.highwayBest}`}
            </p>
            <button type="button" className="gx-pin-btn" onClick={() => onJump("garage")}>
              {isAr ? "افتح الجراج" : "Open Garage"}
            </button>
          </article>

          <article
            className="gx-pin-card gx-pin-card--blueprint"
            style={{ ["--pin-tilt" as string]: "1.2deg", ["--pin-color" as string]: "#22c55e" }}
          >
            <h3>{isAr ? `مخطط روبوتك: ${robot.name}` : `Blueprint: ${robot.name}`}</h3>
            <p>
              {isAr
                ? `تصميم محفوظ (${robot.wings ? "بأجنحة تنين" : "تصميم قياسي"}) · جاهز للعرض في المعرض.`
                : `Saved design (${robot.wings ? "dragon wings" : "classic frame"}).`}
            </p>
            <button type="button" className="gx-pin-btn" onClick={() => onJump("robot-builder")}>
              {isAr ? "عدّل الروبوت" : "Customize Robot"}
            </button>
          </article>

          <article className="gx-pin-card" style={{ ["--pin-tilt" as string]: "-1.8deg", ["--pin-color" as string]: "#9333ea" }}>
            <h3>{isAr ? "بطولة الروبوتات والكؤوس" : "Robotics Championship"}</h3>
            <p>
              {stats.championshipWon
                ? isAr
                  ? "كأس البطولة الذهبي مفتوح ولامع على اللوحة!"
                  : "Gold Championship Trophy unlocked!"
                : isAr
                  ? "أكمل 3 تحديات متتالية (لغز + سباق + مبارزة) للفوز بالكأس."
                  : "Complete 3 rounds (puzzle + race + duel) to win the trophy."}
            </p>
            <button type="button" className="gx-pin-btn" onClick={() => onJump("championship")}>
              {isAr ? "ادخل البطولة" : "Start Championship"}
            </button>
          </article>

          <article className="gx-pin-card" style={{ ["--pin-tilt" as string]: "1deg", ["--pin-color" as string]: "#0891b2" }}>
            <h3>{isAr ? "مصنع الألوان والرسومات" : "Color Forge Studio"}</h3>
            <p>{isAr ? "ارسم ولون الحيوانات والمكعبات لحفظها ضمن إبداعاتك." : "Paint creatures and mosaic blocks for your gallery."}</p>
            <button type="button" className="gx-pin-btn" onClick={() => onJump("studio")}>
              {isAr ? "افتح المصنع" : "Open Studio"}
            </button>
          </article>
        </div>
      </div>
    </div>
  );
}
