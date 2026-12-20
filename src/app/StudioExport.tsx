export function exportStudioDrawing(svg: SVGSVGElement | null, filename: string, format: "svg" | "png"): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!svg) { reject(new Error("No drawing")); return; }
    const safeName = filename.normalize("NFKC").replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "drawing";
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", "1200");
    copy.setAttribute("height", "880");
    copy.setAttribute("viewBox", "0 0 300 220");
    const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
    title.textContent = `رسمة أدهم: ${filename}`;
    copy.prepend(title);
    const description = document.createElementNS("http://www.w3.org/2000/svg", "desc");
    description.textContent = "رسم ملوّن من استوديو أدهم، جاهز للطباعة أو المشاركة.";
    copy.insertBefore(description, copy.childNodes[1] ?? null);
    const source = new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(source);
    const download = (blob: Blob, extension: string) => {
      const link = document.createElement("a");
      const output = URL.createObjectURL(blob);
      try {
        link.href = output; link.download = `adham-${safeName}-${stamp}.${extension}`;
        document.body.appendChild(link); link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(output), 1000);
      }
    };
    if (format === "svg") {
      try { download(source, "svg"); resolve(); } catch (error) { reject(error); }
      URL.revokeObjectURL(url); return;
    }
    const image = new Image();
    image.onload = () => {
      image.onload = null;
      image.onerror = null;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1200; canvas.height = 880;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        ctx.fillStyle = "#edf3fa"; ctx.fillRect(0, 0, 1200, 880); ctx.drawImage(image, 0, 0, 1200, 880);
        canvas.toBlob(blob => {
          URL.revokeObjectURL(url);
          if (!blob) { reject(new Error("PNG unavailable")); return; }
          try { download(blob, "png"); resolve(); } catch (error) { reject(error); }
        }, "image/png");
      } catch (error) { URL.revokeObjectURL(url); reject(error); }
    };
    image.onerror = () => { image.onload = null; image.onerror = null; URL.revokeObjectURL(url); reject(new Error("Image unavailable")); };
    image.src = url;
  });
}

export function exportStudioBackup(data: unknown) {
  const blob = new Blob([JSON.stringify({ format: "adham-studio-backup-v1", createdAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob), link = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  try {
    link.href = url; link.download = `adham-studio-backup-${stamp}.json`;
    document.body.appendChild(link); link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function readStudioBackup(file: File): Promise<unknown> {
  if (file.size === 0 || file.size > 2_000_000) throw new Error("backup-too-large");
  const raw: unknown = JSON.parse(await file.text());
  if (!raw || typeof raw !== "object" || (raw as { format?: unknown }).format !== "adham-studio-backup-v1") {
    throw new Error("invalid-backup");
  }
  const createdAt = (raw as { createdAt?: unknown }).createdAt;
  if (typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt)) || Date.parse(createdAt) > Date.now() + 60_000) throw new Error("invalid-backup-date");
  if (!Object.hasOwn(raw, "data")) throw new Error("invalid-backup");
  return (raw as { data: unknown }).data;
}
