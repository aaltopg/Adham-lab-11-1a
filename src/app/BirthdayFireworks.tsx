import { useEffect, useRef } from "react";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
};

const COLORS = ["#ffe6a7", "#61dff5", "#fff8e8", "#f4c96b", "#b0f9ff"];

export default function BirthdayFireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let lastBurst = 0;
    let previous = performance.now();
    let firstBurst = false;
    let active = true;
    const sparks: Spark[] = [];

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const burst = () => {
      const cx = width * (0.12 + Math.random() * 0.76);
      const cy = height * (0.12 + Math.random() * 0.55);
      const count = 34 + Math.floor(Math.random() * 18);
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
        const speed = 36 + Math.random() * 116;
        const life = 0.75 + Math.random() * 0.7;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: 1.1 + Math.random() * 2.1,
          color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? COLORS[0],
        });
      }
    };

    const tick = (now: number) => {
      if (!active) return;
      if (!firstBurst || now - lastBurst > 1050) {
        burst();
        firstBurst = true;
        lastBurst = now;
      }
      context.clearRect(0, 0, width, height);
      const dt = Math.min(0.04, Math.max(0.001, (now - previous) / 1000));
      previous = now;
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i];
        if (!spark) continue;
        spark.life -= dt;
        if (spark.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.vy += 42 * dt;
        spark.vx *= 0.994;
        const alpha = Math.min(1, spark.life / spark.maxLife);
        context.globalAlpha = alpha;
        context.fillStyle = spark.color;
        context.shadowColor = spark.color;
        context.shadowBlur = 10;
        context.beginPath();
        context.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      context.shadowBlur = 0;
      frame = window.requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    frame = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="welcome-birthday__fireworks" aria-hidden="true" />;
}
