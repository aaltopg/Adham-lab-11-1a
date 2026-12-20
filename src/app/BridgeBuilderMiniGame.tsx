import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  BRIDGE_BLUEPRINTS,
  BRIDGE_MAX_MISTAKES,
  BRIDGE_ROLE_LABELS,
  getBridgePieceSpec,
  getShuffledBridgePieceIds,
  isBridgeSlotMatch,
  isBridgeSolved,
  placeBridgePiece,
  removeBridgePiece,
  type BridgeApproach,
  type BridgePieceRole,
} from "./gameplayRules";
import "./light-workshop-comic.css";

type BridgeBuilderMiniGameProps = { approach: BridgeApproach; onComplete: () => void };

const CROSSING_ART = "/assets/aistudio/1797774789609_6d8aa128.jpg";

function BridgeRoleGlyph({ role, ghost = false }: { role: BridgePieceRole; ghost?: boolean }) {
  const stroke = ghost ? "rgba(186, 230, 253, 0.72)" : "currentColor";
  const fill = ghost ? "none" : "currentColor";
  const opacity = ghost ? 0.85 : 0.92;

  if (role === "anchor") {
    return (
      <svg className="lw-role-glyph" viewBox="0 0 40 26" aria-hidden="true">
        <path
          d="M4 21 L12 8 H28 L36 21 Z"
          fill={fill}
          fillOpacity={ghost ? 0 : 0.28}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
          opacity={opacity}
        />
        <line x1="2" y1="21" x2="38" y2="21" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" opacity={opacity} />
      </svg>
    );
  }

  if (role === "brace") {
    return (
      <svg className="lw-role-glyph" viewBox="0 0 40 26" aria-hidden="true">
        <rect
          x="7"
          y="4"
          width="26"
          height="5"
          rx="2"
          fill={fill}
          fillOpacity={ghost ? 0 : 0.35}
          stroke={stroke}
          strokeWidth="2.1"
          opacity={opacity}
        />
        <line x1="12" y1="9" x2="12" y2="22" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" opacity={opacity} />
        <line x1="28" y1="9" x2="28" y2="22" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" opacity={opacity} />
        <line x1="12" y1="21" x2="28" y2="10" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" opacity={opacity * 0.88} />
      </svg>
    );
  }

  return (
    <svg className="lw-role-glyph" viewBox="0 0 40 26" aria-hidden="true">
      <path
        d="M3 21 V11 Q20 1 37 11 V21 H29 V15 Q20 10 11 15 V21 Z"
        fill={fill}
        fillOpacity={ghost ? 0 : 0.32}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
        opacity={opacity}
      />
      <circle cx="20" cy="7.5" r="2" fill={stroke} opacity={opacity} />
    </svg>
  );
}

function playSnapSfx(freq: number, wave: OscillatorType = "triangle", duration = 0.14) {
  if (typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
    window.setTimeout(() => { void ctx.close().catch(() => {}); }, Math.round(duration * 1000) + 80);
  } catch {
    /* Optional sound effect */
  }
}

export default function BridgeBuilderMiniGame({ approach, onComplete }: BridgeBuilderMiniGameProps) {
  const slotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const inventoryRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wobbleTimerRef = useRef<number | null>(null);
  const blueprint = BRIDGE_BLUEPRINTS[approach];
  const trayPieceIds = useMemo(() => getShuffledBridgePieceIds(approach), [approach]);

  const [slots, setSlots] = useState<Array<string | null>>(() => Array(blueprint.length).fill(null));
  const [selectedPiece, setSelectedPiece] = useState<string | null>(null);
  const [message, setMessage] = useState("طابق كل قطعة (طرف / دعامة / قوس) مع شكل الفتحة المناسبة في الجسر.");
  const [built, setBuilt] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wobbleSlot, setWobbleSlot] = useState<number | null>(null);
  const [lastAction, setLastAction] = useState("اختار قطعة من المجموعة وركّبها في فتحتها المطابقة.");

  useEffect(() => {
    return () => {
      if (wobbleTimerRef.current !== null) window.clearTimeout(wobbleTimerRef.current);
    };
  }, []);

  const placedCount = slots.filter(Boolean).length;
  const triesLeft = Math.max(0, BRIDGE_MAX_MISTAKES - mistakes);
  const blueprintDimmed = placedCount > 0 && !showHint && !built;
  const nextSlot = slots.findIndex(slot => slot === null);
  const nextRole = nextSlot >= 0 ? blueprint[nextSlot] : null;
  const nextMatchingPiece = nextRole
    ? trayPieceIds.find(id => !slots.includes(id) && getBridgePieceSpec(id)?.role === nextRole) ?? null
    : null;
  const selectedSpec = getBridgePieceSpec(selectedPiece);

  const robotMood = built
    ? { icon: "✨", title: "الروبوت فرحان جدًا!", text: "هندسة ممتازة يا أدهم! الجسر متماسك ونقدر نعدّي سوا." }
    : wobbleSlot !== null
      ? { icon: "⚠️", title: "اهتزّت القطعة!", text: "النوع ده مش مطابق للفتحة دي — راقب الشكل (طرف، دعامة، قوس)." }
      : placedCount >= 3
        ? { icon: "😊", title: "الروبوت متفائل", text: `ممتاز! باقي ${blueprint.length - placedCount} قطع مطابقة والجسر يثبت.` }
        : placedCount > 0
          ? { icon: "🤖", title: "الروبوت بيساعدك", text: "ركز في شكل الفتحات الباقية — تقدر تطلب تلميح لو احتجت." }
          : {
              icon: "🔧",
              title: "الروبوت مستني مساعدتك",
              text: approach === "wide-base"
                ? "خطة القاعدة العريضة: طرفان بره، دعامتان جوه، وقوس في النص."
                : "خطة الدعامات الجانبية: دعامتان بره، طرفان جوه، وقوس في النص.",
            };

  const triggerWobble = (slotIndex: number) => {
    setWobbleSlot(slotIndex);
    if (wobbleTimerRef.current !== null) window.clearTimeout(wobbleTimerRef.current);
    wobbleTimerRef.current = window.setTimeout(() => {
      setWobbleSlot(null);
      wobbleTimerRef.current = null;
    }, 520);
  };

  const restart = (customMessage?: string) => {
    if (wobbleTimerRef.current !== null) {
      window.clearTimeout(wobbleTimerRef.current);
      wobbleTimerRef.current = null;
    }
    setShowHint(false);
    setPlacedOrder([]);
    setSlots(Array(blueprint.length).fill(null));
    setSelectedPiece(null);
    setMistakes(0);
    setWobbleSlot(null);
    setBuilt(false);
    setMessage(customMessage ?? "رجعت القطع للمجموعة. طابق كل قطعة مع نوع الفتحة.");
    setLastAction("الجسر جاهز لمحاولة جديدة.");
  };

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number, refs: typeof slotRefs.current) => {
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    for (let offset = 1; offset <= refs.length; offset++) {
      const next = (index + delta * offset + refs.length) % refs.length;
      const button = refs[next];
      if (button && !button.disabled) { button.focus(); break; }
    }
  };

  const cancelSelection = () => {
    if (!selectedPiece || built) return;
    setSelectedPiece(null);
    setMessage("ألغيت تحديد القطعة. يمكنك اختيار قطعة أخرى.");
    setLastAction("لم يتم تغيير مواضع الجسر.");
  };

  const placeInSlot = (index: number) => {
    if (built || !Number.isInteger(index) || index < 0 || index >= blueprint.length) return;
    setShowHint(false);
    if (slots[index]) {
      const removed = slots[index]!;
      const removedSpec = getBridgePieceSpec(removed);
      setSelectedPiece(removed);
      setSlots((previous) => removeBridgePiece(previous, index) ?? previous);
      setPlacedOrder(previous => {
        const orderIndex = previous.lastIndexOf(removed);
        return orderIndex < 0 ? previous : [...previous.slice(0, orderIndex), ...previous.slice(orderIndex + 1)];
      });
      playSnapSfx(330);
      setMessage("رجعت القطعة للمجموعة. اختار موضعًا مطابقًا.");
      setLastAction(`شلت قطعة ${removedSpec?.label ?? ""} من الموضع ${index + 1}.`);
      return;
    }
    if (!selectedPiece || !getBridgePieceSpec(selectedPiece)) {
      setMessage("اختار قطعة من المجموعة الأول.");
      return;
    }

    const pieceSpec = getBridgePieceSpec(selectedPiece)!;
    const expectedRole = blueprint[index];
    if (!isBridgeSlotMatch(approach, index, selectedPiece)) {
      const nextMistakes = mistakes + 1;
      playSnapSfx(165, "sawtooth", 0.2);
      if (nextMistakes >= BRIDGE_MAX_MISTAKES) {
        restart(`اهتزّت القاعدة بعد ${BRIDGE_MAX_MISTAKES} محاولات غير مطابقة! أعدنا القطع لمحاولة أثبت.`);
        return;
      }
      setMistakes(nextMistakes);
      triggerWobble(index);
      const remaining = BRIDGE_MAX_MISTAKES - nextMistakes;
      setMessage(`القطعة «${pieceSpec.label}» ما تناسبش الفتحة دي! الفتحة عايزة «${BRIDGE_ROLE_LABELS[expectedRole]}».`);
      setLastAction(`موضع غير مطابق في الخانة ${index + 1} · المتبقي ${remaining} من ${BRIDGE_MAX_MISTAKES}.`);
      return;
    }

    const next = placeBridgePiece(slots, selectedPiece, index);
    if (!next) {
      setMessage("اختار موضعًا فاضيًا للقطعة.");
      return;
    }
    const nextCount = next.filter(Boolean).length;
    setSlots(next);
    setPlacedOrder(previous => [...previous, selectedPiece]);
    setLastAction(`ثبتت قطعة ${pieceSpec.label} (${pieceSpec.number}) في الموضع ${index + 1}.`);
    setSelectedPiece(null);
    if (isBridgeSolved(approach, next)) {
      setBuilt(true);
      playSnapSfx(880);
      setMessage("اتصلت كل القطع بثبات! صار في طريق آمن للمرصد.");
    } else {
      playSnapSfx(440 + nextCount * 75);
      setMessage(`ممتاز! ثبتت قطعة «${pieceSpec.label}» في مكانها الصحيح.`);
    }
  };

  const undoLastPlacement = () => {
    const piece = [...placedOrder].reverse().find(item => slots.includes(item));
    if (!piece) return;
    const spec = getBridgePieceSpec(piece);
    const slotIndex = slots.indexOf(piece);
    setSlots(previous => removeBridgePiece(previous, slotIndex) ?? previous);
    setPlacedOrder(previous => {
      const orderIndex = previous.lastIndexOf(piece);
      return orderIndex < 0 ? previous : [...previous.slice(0, orderIndex), ...previous.slice(orderIndex + 1)];
    });
    setSelectedPiece(null);
    setMessage(`تراجعت عن تركيب القطعة ${spec?.number ?? ""} (${spec?.label ?? ""}).`);
    setLastAction(`أزلت آخر قطعة من الموضع ${slotIndex + 1}.`);
  };

  return <section className={`story-card bridge-game lw-workshop-game ${approach}`} dir="rtl" aria-labelledby="bridge-title" onKeyDown={event => { if (event.key === "Escape") cancelSelection(); }}>
    <span className="eyebrow">المرحلة الثالثة · ورشة النور</span>
    <h2 id="bridge-title">ركّب جسرًا يوصل للمرصد</h2>

    <div className={`lw-robot-banner ${wobbleSlot !== null ? "is-warning" : ""}`} aria-live="polite">
      <div className="lw-robot-avatar" aria-hidden="true">{robotMood.icon}</div>
      <div>
        <strong>{robotMood.title}</strong>
        <p>{robotMood.text}</p>
      </div>
    </div>

    <div className="lw-bridge-intro">
      <p>كل فتحة لها شكل هندسي محدد: <strong>طرف</strong>، <strong>دعامة</strong>، أو <strong>قوس</strong>. طابق القطع الثلاث أنواع لإكمال الجسر قبل نفاد محاولات الثبات.</p>
      <p id="bridge-help" className="lw-bridge-help-note">التنقل بين القطع والمواضع بزر Tab، والاختيار بمفتاح Enter.</p>
    </div>

    <div className="lw-bridge-status-row" aria-live="polite">
      <div className="lw-bridge-tries" aria-label={`محاولات الثبات المتبقية ${triesLeft} من ${BRIDGE_MAX_MISTAKES}`}>
        <span>ثبات الجسر:</span>
        <span className="lw-try-dots" aria-hidden="true">
          {Array.from({ length: BRIDGE_MAX_MISTAKES }, (_, idx) => (
            <span key={idx} className={`lw-try-dot ${idx < triesLeft ? "is-active" : "is-lost"}`} />
          ))}
        </span>
        <strong>{triesLeft}/{BRIDGE_MAX_MISTAKES}</strong>
      </div>
      <div className="lw-blueprint-badge">
        {approach === "wide-base" ? "مخطط قاعدة عريضة" : "مخطط دعامة جانبية"}
      </div>
    </div>

    <div className={`bridge-track lw-bridge-track-pro ${built ? "is-built" : ""} ${blueprintDimmed ? "is-dimmed" : ""}`} role="group" aria-label="خمس مواضع لبناء الجسر" aria-describedby="bridge-help">
      {slots.map((piece, index) => {
        const expectedRole = blueprint[index];
        const placedSpec = getBridgePieceSpec(piece);
        const isHintTarget = showHint && nextSlot === index;
        const isWobbling = wobbleSlot === index;
        return <button
          ref={node => { slotRefs.current[index] = node; }}
          className={[
            "bridge-slot",
            "lw-bridge-slot-pro",
            `role-${expectedRole}`,
            piece ? "filled" : "",
            selectedPiece && !piece ? "available" : "",
            isHintTarget ? "is-hint-target" : "",
            isWobbling ? "lw-slot-wobble" : "",
          ].filter(Boolean).join(" ")}
          key={index}
          aria-label={piece
            ? `إزالة قطعة ${placedSpec?.label ?? ""} من الموضع ${index + 1}`
            : `موضع الجسر ${index + 1} يتطلب ${BRIDGE_ROLE_LABELS[expectedRole]}`}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
          onKeyDown={event => moveFocus(event, index, slotRefs.current)}
          onClick={() => placeInSlot(index)}
          disabled={built}
        >
          {placedSpec ? (
            <span className="lw-piece-content">
              <BridgeRoleGlyph role={placedSpec.role} />
              <span className="lw-piece-label">{placedSpec.label}</span>
              <span className="lw-piece-num">{placedSpec.number}</span>
            </span>
          ) : (
            <span className="lw-slot-blueprint" aria-hidden="true">
              <BridgeRoleGlyph role={expectedRole} ghost />
              <span className="lw-blueprint-text">{showHint || !blueprintDimmed ? BRIDGE_ROLE_LABELS[expectedRole] : index + 1}</span>
            </span>
          )}
        </button>;
      })}
    </div>

    <div className="bridge-inventory lw-bridge-inventory" role="group" aria-label="قطع الجسر المتاحة" aria-describedby="bridge-help">
      {trayPieceIds.map((pieceId, index) => {
        const spec = getBridgePieceSpec(pieceId)!;
        const isPlaced = slots.includes(pieceId);
        const isSelected = selectedPiece === pieceId;
        const isHintPiece = showHint && nextMatchingPiece === pieceId;
        return <button
          ref={node => { inventoryRefs.current[index] = node; }}
          className={[
            "bridge-inventory-piece",
            "lw-inventory-tile",
            `role-${spec.role}`,
            isSelected ? "selected" : "",
            isHintPiece ? "is-hint-piece" : "",
          ].filter(Boolean).join(" ")}
          key={pieceId}
          onClick={() => {
            if (!built && !isPlaced) {
              setSelectedPiece(previous => previous === pieceId ? null : pieceId);
              setMessage(
                isSelected
                  ? "ألغيت تحديد القطعة."
                  : `اخترت قطعة «${spec.label}» رقم ${spec.number}. ابحث عن فتحة «${spec.label}».`
              );
            }
          }}
          disabled={built || isPlaced}
          aria-pressed={isSelected}
          aria-keyshortcuts="Enter Space"
          onKeyDown={event => moveFocus(event, index, inventoryRefs.current)}
          aria-label={`قطعة ${spec.label} رقم ${spec.number}${isSelected ? " محددة" : ""}`}
        >
          <span className="lw-piece-num">{spec.number}</span>
          <BridgeRoleGlyph role={spec.role} />
          <span className="lw-piece-label">{spec.label}</span>
        </button>;
      })}
    </div>

    <div className="lw-bridge-readout">
      <p role="status" aria-live="polite" aria-atomic="true">
        القطع المثبتة {placedCount} / {blueprint.length}
        {selectedSpec ? ` · المحددة: ${selectedSpec.label} (${selectedSpec.number})` : ""}
        {built ? " · اكتمل الجسر!" : ""}
      </p>
      <p className="lw-last-action" aria-live="polite">{lastAction}</p>
      <progress aria-label="تقدم بناء الجسر" value={placedCount} max={blueprint.length} />
    </div>

    <div className="lw-bridge-actions">
      {!built && (
        <button className="secondary-action" onClick={() => setShowHint(!showHint)} aria-expanded={showHint}>
          {showHint ? "إخفاء المخطط" : "💡 تلميح البناء"}
        </button>
      )}
      {!built && placedOrder.some(piece => slots.includes(piece)) && (
        <button className="secondary-action" onClick={undoLastPlacement}>تراجع عن آخر قطعة</button>
      )}
      <button className="secondary-action" onClick={() => restart()}>أعد تركيب الجسر</button>
    </div>

    {showHint && nextSlot >= 0 && nextRole && (
      <p className="lw-hint-callout" role="status">
        الموضع {nextSlot + 1} يحتاج قطعة «{BRIDGE_ROLE_LABELS[nextRole]}»
        {nextMatchingPiece ? ` (جرّب رقم ${getBridgePieceSpec(nextMatchingPiece)?.number}).` : "."}
      </p>
    )}
    <p className={`pattern-feedback lw-bridge-feedback ${built ? "success" : wobbleSlot !== null ? "is-error" : ""}`} aria-live="polite">{message}</p>

    {built && (
      <div className="lw-crossing-celebration" role="status">
        <img src={CROSSING_ART} alt="أدهم والروبوت فوق الجسر البلوري المكتمل" referrerPolicy="no-referrer" />
        <div>
          <strong>الخير بيكبر لما نشارك ونراعي غيرنا!</strong>
          <p>عدّى أدهم والروبوت الجسر المضيء بنجاح ووصلوا لبوابة المرصد البلوري.</p>
        </div>
      </div>
    )}

    {built && <button className="story-action" onClick={onComplete}>تابع إلى تحدي الذاكرة</button>}
  </section>;
}

