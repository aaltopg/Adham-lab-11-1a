import "./music-volume.css";

export default function MusicVolume({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const percent = Math.round(value * 100);
  return <details className="music-volume" dir="rtl">
    <summary aria-controls="music-volume-controls">♫ مستوى الموسيقى</summary>
    <label>
      <span>الصوت · {percent}٪</span>
      <input id="music-volume-controls" type="range" min="0" max="100" step="1" value={percent}
        aria-label="مستوى صوت موسيقى المغامرة"
        aria-valuetext={percent === 0 ? "صامت" : `${percent} بالمئة`}
        onChange={event => onChange(Number(event.currentTarget.value) / 100)} />
      <div className="music-volume-quick" aria-label="اختيارات مستوى الصوت">
        {[0, 25, 50, 75, 100].map(value => <button key={value} type="button" aria-pressed={percent === value}
          aria-label={value === 0 ? "كتم الموسيقى" : `ضبط صوت الموسيقى على ${value} بالمئة`}
          onClick={() => onChange(value / 100)}>{value === 0 ? "صامت" : `${value}٪`}</button>)}
      </div>
    </label>
  </details>;
}
