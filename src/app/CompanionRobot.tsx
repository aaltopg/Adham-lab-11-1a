import "./companion-robot.css";

type Props = { message?: string };

export default function CompanionRobot({ message }: Props) {
  return <div className="companion-robot" role="img" aria-label="روبوت أدهم المساعد">
    {message && <span className="companion-robot__speech-bubble speech-bubble">{message}</span>}
    <svg className="companion-robot__art" viewBox="0 0 120 112" aria-hidden="true">
      <path d="M60 7v10m-5-10h10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <rect x="19" y="19" width="82" height="69" rx="23" fill="#ADB4BB" stroke="#070B14" strokeWidth="5" />
      <rect x="27" y="27" width="66" height="48" rx="16" fill="#10172B" stroke="#B0F9FF" strokeWidth="3" />
      <circle cx="46" cy="49" r="7" fill="#B0F9FF" />
      <circle cx="74" cy="49" r="7" fill="#B0F9FF" />
      <path d="M46 64q14 11 28 0" fill="none" stroke="#FFC66B" strokeWidth="4" strokeLinecap="round" />
      <path d="M19 46H9m102 0h-10M39 88l-7 13m49-13 7 13" stroke="#BA29E2" strokeWidth="6" strokeLinecap="round" />
      <path d="M42 88h36" stroke="#070B14" strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="8" r="4" fill="#BA29E2" />
    </svg>
  </div>;
}
