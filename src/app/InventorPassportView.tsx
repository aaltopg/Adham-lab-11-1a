import { useState } from "react";
import type { ExtendedGalleryStats } from "./labGalleryData";
import "./gallery-extras.css";

type Props = {
  stats: ExtendedGalleryStats;
  isAr: boolean;
  onJump: (target: "vault" | "logic" | "missions" | "garage" | "birthday" | "find-robots" | "robot-builder" | "championship") => void;
};

export default function InventorPassportView({ stats, isAr, onJump }: Props) {
  const [downloadStatus, setDownloadStatus] = useState("");

  const handleDownloadPass = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 560;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setDownloadStatus(isAr ? "تعذر تجهيز الصورة في هذا المتصفح." : "Unable to generate image here.");
        return;
      }

      // Rich navy/violet Master Builder pass background
      const grad = ctx.createLinearGradient(0, 0, 960, 560);
      grad.addColorStop(0, "#101a42");
      grad.addColorStop(1, "#2a1454");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 960, 560);

      // Gold double border
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, 912, 512);
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2;
      ctx.strokeRect(38, 38, 884, 484);

      ctx.textAlign = "center";
      ctx.fillStyle = "#67e8f9";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.fillText("ADHAM LAB 11 · EXHIBITION PASS & CERTIFICATE", 480, 96);

      ctx.fillStyle = "#facc15";
      ctx.font = "900 46px system-ui, sans-serif";
      ctx.fillText("MASTER BUILDER PASSPORT", 480, 162);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 32px system-ui, sans-serif";
      ctx.fillText(`ADHAM · ${stats.creatorRankEn}`, 480, 224);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 22px system-ui, sans-serif";
      ctx.fillText(
        `Stamps: ${stats.unlockedStamps}/${stats.stamps.length}   ·   Brands: ${stats.knownBrands}/${stats.totalBrands}   ·   Turbo: ${stats.highwayBest}   ·   Board: ${stats.marioBoardBest}`,
        480,
        292,
      );

      // Stamp badges row
      stats.stamps.forEach((stamp, idx) => {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        const cx = 140 + col * 170;
        const cy = 370 + row * 82;
        ctx.fillStyle = stamp.unlocked ? stamp.color : "rgba(148,163,184,0.18)";
        ctx.beginPath();
        ctx.arc(cx - 42, cy, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = stamp.unlocked ? "#0f172a" : "#94a3b8";
        ctx.font = "900 18px system-ui, sans-serif";
        ctx.fillText(stamp.unlocked ? "✓" : "·", cx - 42, cy + 6);

        ctx.textAlign = "left";
        ctx.fillStyle = stamp.unlocked ? "#ffffff" : "#94a3b8";
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.fillText(stamp.titleEn, cx - 18, cy - 2);
        ctx.font = "600 13px system-ui, sans-serif";
        ctx.fillText(stamp.metric, cx - 18, cy + 16);
        ctx.textAlign = "center";
      });

      const link = document.createElement("a");
      link.download = "adham-lab11-passport.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      setDownloadStatus(isAr ? "تم تحميل تذكرة المعرض وجواز السفر بنجاح." : "Passport PNG downloaded.");
    } catch {
      setDownloadStatus(isAr ? "تعذر تحميل الصورة حاليًا." : "Download unavailable right now.");
    }
  };

  return (
    <div className="gx-wrap" data-stage="inventor-passport">
      <div className="gx-head">
        <div>
          <h2>{isAr ? "جواز سفر المخترع وشهادة الإنجاز" : "INVENTOR PASSPORT & CERTIFICATE"}</h2>
          <p>
            {isAr
              ? "اجمع أختام المعمل تلقائيًا من كل لعبة وتحدٍ، ثم حمّل تذكرة المعرض الرسمية."
              : "Collect lab stamps from every challenge and download your official exhibition pass."}
          </p>
        </div>
        <button type="button" className="gallery-btn gallery-btn--cta" style={{ width: "auto" }} onClick={handleDownloadPass}>
          {isAr ? "تحميل الشهادة وتذكرة المعرض (PNG)" : "Download Pass (PNG)"}
        </button>
      </div>

      {downloadStatus && (
        <p className="gx-meta" role="status" aria-live="polite">
          {downloadStatus}
        </p>
      )}

      <div className="gx-passport-grid">
        <article className="gx-passport-card" aria-label={isAr ? "بطاقة جواز السفر" : "Passport Card"}>
          <span className="gx-passport-code">LAB 11 · EXHIBITION PASS</span>
          <img
            className="gx-passport-portrait"
            src="/assets/adham-home-portrait.png"
            alt={isAr ? "صورة أدهم في جواز سفر المخترع" : "Adham passport portrait"}
            referrerPolicy="no-referrer"
          />
          <h3 className="gx-passport-name">{isAr ? "أدهم · مخترع المستوى 11" : "Adham · Level 11"}</h3>
          <p className="gx-passport-rank">{isAr ? stats.creatorRankAr : stats.creatorRankEn}</p>
          <div className="gx-passport-divider" />
          <div className="gx-passport-facts">
            <div>
              <strong>{stats.unlockedStamps}/{stats.stamps.length}</strong>
              <span>{isAr ? "الأختام" : "Stamps"}</span>
            </div>
            <div>
              <strong>{stats.knownBrands}/{stats.totalBrands}</strong>
              <span>{isAr ? "ماركات السيارات" : "Car Brands"}</span>
            </div>
            <div>
              <strong>{stats.highwayBest}</strong>
              <span>{isAr ? "أعلى سباق" : "Best Race"}</span>
            </div>
            <div>
              <strong>{stats.marioBoardBest}</strong>
              <span>{isAr ? "اللوحة" : "Board Best"}</span>
            </div>
          </div>
          <div className="gx-passport-divider" />
          <small style={{ color: "#94a3b8", fontSize: "0.72rem" }}>
            {stats.championshipWon
              ? isAr
                ? "شهادة بطل بطولة الروبوتات معتمدة ✓"
                : "Robotics Championship Certified ✓"
              : isAr
                ? "اكسب 5 أختام لفتح لقب Master Builder"
                : "Earn 5 stamps to unlock Master Builder"}
          </small>
        </article>

        <div>
          <div className="gx-stamps-grid" role="list" aria-label={isAr ? "أختام المعمل" : "Lab Stamps"}>
            {stats.stamps.map((stamp) => {
              const targetMap: Record<string, Parameters<Props["onJump"]>[0] | undefined> = {
                vault: "vault",
                logic: "logic",
                missions: "missions",
                garage: "garage",
                robots: "find-robots",
                workshop: "robot-builder",
                championship: "championship",
                birthday: "birthday",
              };
              const target = targetMap[stamp.id];
              return (
                <article
                  key={stamp.id}
                  role="listitem"
                  className={`gx-stamp${stamp.unlocked ? " gx-stamp--unlocked" : ""}`}
                  style={{ ["--stamp-color" as string]: stamp.color }}
                >
                  <div className="gx-stamp__top">
                    <span>{stamp.unlocked ? (isAr ? "ختم مفتوح ✓" : "STAMPED ✓") : isAr ? "مقفل" : "LOCKED"}</span>
                    <span>{stamp.metric}</span>
                  </div>
                  <strong>{isAr ? stamp.titleAr : stamp.titleEn}</strong>
                  <small>{stamp.titleEn}</small>
                  {target && !stamp.unlocked && (
                    <button
                      type="button"
                      className="gx-opt-btn"
                      style={{ marginTop: 4 }}
                      onClick={() => onJump(target)}
                    >
                      {isAr ? "افتح التحدي" : "Open"}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
