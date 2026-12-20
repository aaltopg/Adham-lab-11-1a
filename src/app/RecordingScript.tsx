import { useEffect, useState } from "react";
import { fetchVoiceoverManifest, inspectRecordingManifest, recordingIdsByStory } from "./storyRecordings";

export const recordingSceneIds = ["1", "2", "3", "4a", "4b", "5", "extra"] as const;
const MAX_IMPORT_BYTES = 1_000_000;
type Props = { storyId: number; title: string; lines: string[]; current: number };

export default function RecordingScript({ storyId, title, lines, current }: Props) {
  const key = "adham-recording-draft-" + storyId;
  const [draft, setDraft] = useState(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (Array.isArray(stored) && stored.length === lines.length && stored.every(x => typeof x === "string")) return stored as string[];
    } catch { /* The original script remains available. */ }
    return [...lines];
  });
  const [scene, setScene] = useState(current);
  const [message, setMessage] = useState("");
  const [manifestMessage, setManifestMessage] = useState("جارٍ فحص بيان التسجيلات…");
  useEffect(() => {
    let active = true;
    void fetchVoiceoverManifest().then(data => {
      return inspectRecordingManifest(data, recordingIdsByStory[storyId] ?? []);
    }).then(report => {
      if (!active) return;
      const parts = [`المتاح لهذه الحكاية: ${Object.keys(report.valid).filter(id => id.startsWith(`S${storyId + 1}-`)).length}`];
      if (report.missing.length) parts.push(`ناقص: ${report.missing.join("، ")}`);
      if (report.invalid.length) parts.push(`أسماء أو معرّفات غير صالحة: ${report.invalid.join("، ")}`);
      setManifestMessage(parts.join(" — "));
    }).catch(() => { if (active) setManifestMessage("لم يُعثر على manifest.json أو تعذر قراءته؛ سيُستخدم صوت المتصفح."); });
    return () => { active = false; };
  }, [storyId]);
  const [recorded, setRecorded] = useState<boolean[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key + "-recorded") ?? "null");
      return Array.isArray(value) && value.length === lines.length && value.every(x => typeof x === "boolean")
        ? value : lines.map(() => false);
    } catch { return lines.map(() => false); }
  });
  const update = (value: string) => {
    const next = draft.map((line, i) => i === scene ? value : line);
    setDraft(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setMessage("اتحفظت مسودة التسجيل محليًا."); }
    catch { setMessage("تعذر حفظ المسودة محليًا."); }
  };
  const script = () => title + "\n\n" + draft.map((line, i) => `مشهد ${storyId + 1}.${recordingSceneIds[i] ?? i + 1}\n${line}`).join("\n\n");
  const copy = async () => {
    try { await navigator.clipboard.writeText(script()); setMessage("اتنسخ نص التسجيل."); }
    catch { setMessage("تعذر النسخ التلقائي. استخدم تنزيل النص."); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([script()], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = `adham-story-${storyId + 1}-recording.txt`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("تم تجهيز ملف النص للتنزيل.");
  };
  const exportBundle = () => {
    const payload = { format: "adham-voice-script", version: 1, storyId, title, sceneIds: lines.map((_, i) => recordingSceneIds[i] ?? String(i + 1)), lines: draft, recorded };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `adham-story-${storyId + 1}-voice-script.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("تم تنزيل نسخة احتياطية قابلة للاستيراد.");
  };
  const importBundle = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { setMessage("الملف أكبر من الحد المسموح (1 ميغابايت)."); return; }
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !("format" in parsed) || parsed.format !== "adham-voice-script" ||
          !("version" in parsed) || parsed.version !== 1 || !("storyId" in parsed) || parsed.storyId !== storyId ||
          !("lines" in parsed) || !Array.isArray(parsed.lines) || parsed.lines.length !== lines.length ||
          !parsed.lines.every((x: unknown) => typeof x === "string" && x.length <= 5000) ||
          !("sceneIds" in parsed) || !Array.isArray(parsed.sceneIds) ||
          JSON.stringify(parsed.sceneIds) !== JSON.stringify(lines.map((_, i) => recordingSceneIds[i] ?? String(i + 1)))) {
        setMessage("النسخة غير مطابقة: تحقق من رقم الحكاية ومعرّفات المشاهد وحدّ حجم النص."); return;
      }
      const imported = parsed.lines as string[];
      const states = "recorded" in parsed && Array.isArray(parsed.recorded) && parsed.recorded.length === lines.length &&
        parsed.recorded.every((x: unknown) => typeof x === "boolean") ? parsed.recorded as boolean[] : lines.map(() => false);
      const oldDraft = localStorage.getItem(key);
      const oldRecorded = localStorage.getItem(key + "-recorded");
      try {
        localStorage.setItem(key, JSON.stringify(imported));
        localStorage.setItem(key + "-recorded", JSON.stringify(states));
      } catch (error) {
        try {
          oldDraft === null ? localStorage.removeItem(key) : localStorage.setItem(key, oldDraft);
          oldRecorded === null ? localStorage.removeItem(key + "-recorded") : localStorage.setItem(key + "-recorded", oldRecorded);
        } catch { /* Keep the import failure visible even if storage rollback is unavailable. */ }
        throw error;
      }
      setDraft(imported); setRecorded(states);
      setMessage("تم استيراد المسودة لهذه الحكاية.");
    } catch { setMessage("تعذّر استيراد الملف؛ تحقق من أنه JSON صالح ومن توفر مساحة تخزين محلية."); }
  };
  const markRecorded = (checked: boolean) => {
    const next = recorded.map((value, i) => i === scene ? checked : value);
    setRecorded(next);
    try { localStorage.setItem(key + "-recorded", JSON.stringify(next)); } catch { /* Optional local checklist. */ }
  };
  return <details className="narrator-note">
    <summary>استوديو نص التسجيل</summary>
    <p>المسودة للتسجيل فقط، وتظل نصوص اللعبة كما هي.</p>
    <p role="status">حالة بيان التسجيلات: {manifestMessage}</p>
    <p>اسم ملف كل مشهد يطابق معرّفه تمامًا، مثل {recordingIdsByStory[storyId]?.[0]}.mp3.</p>
    <p role="status">تسجيل {recorded.filter(Boolean).length} من {lines.length} مشاهد</p>
    <label>المشهد
      <select value={scene} onChange={e => setScene(Number(e.target.value))}>
        {lines.map((_, i) => <option key={i} value={i}>مشهد {storyId + 1}.{recordingSceneIds[i] ?? i + 1}</option>)}
      </select>
    </label>
    <label>نص التسجيل القابل للتعديل
      <textarea dir="rtl" rows={4} value={draft[scene]} onChange={e => update(e.target.value)} />
    </label>
    <label><input type="checkbox" checked={recorded[scene] ?? false} onChange={e => markRecorded(e.target.checked)} /> تم تسجيل هذا المشهد</label>
    <label>استورد نسخة JSON للحكاية نفسها
      <input type="file" accept="application/json,.json" onChange={e => { void importBundle(e.target.files?.[0]); e.currentTarget.value = ""; }} />
    </label>
    <div className="story-choices">
      <button className="home-tool" onClick={() => void copy()}>انسخ النص كله</button>
      <button className="home-tool" onClick={download}>نزّل ملف النص</button>
      <button className="home-tool" onClick={exportBundle}>صدّر نسخة قابلة للاستيراد</button>
      <button className="home-tool" onClick={() => update(lines[scene])}>استعد نص المشهد الأصلي</button>
    </div>
    {message && <p role="status">{message}</p>}
  </details>;
}
