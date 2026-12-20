import { useCallback, useEffect, useRef, useState } from "react";
import "./roboti-board-game.css";

export const ROBOTI_BOARD_ARTWORK =
  "/assets/aistudio/Meta_AI_932420405_1747761007361086_1840276720985698535_n_20261220_235223_24b62b3d.webp";
export const ROBOTI_BOARD_BEST_KEY = "adham-roboti-board-best";

export type RobotiTileType =
  | "start"
  | "normal"
  | "boost"
  | "gear"
  | "star"
  | "soccer"
  | "signal"
  | "battery"
  | "hazard"
  | "finish";

export type RobotiTile = {
  index: number;
  x: number;
  y: number;
  type: RobotiTileType;
  label?: string;
};

/**
 * Tile center coordinates traced along the neon path on the attached Story 6 board artwork
 * (1376 x 1824) from START (city soccer park) to FINISH (secret lab portal).
 */
export const ROBOTI_BOARD_TILES: readonly RobotiTile[] = [
  { index: 0, x: 448, y: 1380, type: "start", label: "START" },
  { index: 1, x: 602, y: 1412, type: "normal" },
  { index: 2, x: 682, y: 1472, type: "star", label: "+5" },
  { index: 3, x: 748, y: 1528, type: "normal" },
  { index: 4, x: 822, y: 1588, type: "gear", label: "+3" },
  { index: 5, x: 902, y: 1626, type: "boost", label: "+2" },
  { index: 6, x: 998, y: 1622, type: "normal" },
  { index: 7, x: 1086, y: 1558, type: "battery", label: "درع" },
  { index: 8, x: 1140, y: 1468, type: "normal" },
  { index: 9, x: 1158, y: 1368, type: "soccer", label: "+4" },
  { index: 10, x: 1126, y: 1272, type: "star", label: "+5" },
  { index: 11, x: 1048, y: 1218, type: "signal", label: "📡" },
  { index: 12, x: 964, y: 1168, type: "boost", label: "+2" },
  { index: 13, x: 1044, y: 1106, type: "signal", label: "📡" },
  { index: 14, x: 1122, y: 1052, type: "gear", label: "+3" },
  { index: 15, x: 1158, y: 954, type: "battery", label: "درع" },
  { index: 16, x: 1134, y: 862, type: "boost", label: "+1" },
  { index: 17, x: 1058, y: 818, type: "hazard", label: "-2" },
  { index: 18, x: 964, y: 826, type: "normal" },
  { index: 19, x: 874, y: 846, type: "signal", label: "📡" },
  { index: 20, x: 792, y: 876, type: "hazard", label: "-2" },
  { index: 21, x: 716, y: 924, type: "star", label: "+5" },
  { index: 22, x: 638, y: 968, type: "signal", label: "📡" },
  { index: 23, x: 548, y: 1018, type: "star", label: "+5" },
  { index: 24, x: 462, y: 1066, type: "gear", label: "+3" },
  { index: 25, x: 374, y: 1098, type: "normal" },
  { index: 26, x: 292, y: 1062, type: "star", label: "+5" },
  { index: 27, x: 248, y: 982, type: "gear", label: "+3" },
  { index: 28, x: 236, y: 896, type: "normal" },
  { index: 29, x: 278, y: 820, type: "boost", label: "+2" },
  { index: 30, x: 358, y: 764, type: "normal" },
  { index: 31, x: 424, y: 698, type: "boost", label: "+1" },
  { index: 32, x: 384, y: 626, type: "soccer", label: "+4" },
  { index: 33, x: 314, y: 576, type: "hazard", label: "-2" },
  { index: 34, x: 255, y: 520, type: "normal" },
  { index: 35, x: 242, y: 444, type: "gear", label: "+3" },
  { index: 36, x: 278, y: 372, type: "signal", label: "📡" },
  { index: 37, x: 362, y: 322, type: "signal", label: "📡" },
  { index: 38, x: 448, y: 316, type: "normal" },
  { index: 39, x: 534, y: 342, type: "gear", label: "+3" },
  { index: 40, x: 594, y: 412, type: "boost", label: "+2" },
  { index: 41, x: 628, y: 486, type: "normal" },
  { index: 42, x: 676, y: 556, type: "boost", label: "+2" },
  { index: 43, x: 762, y: 578, type: "normal" },
  { index: 44, x: 852, y: 548, type: "normal" },
  { index: 45, x: 916, y: 492, type: "finish", label: "FINISH" },
];

export const ROBOTI_LAST_INDEX = ROBOTI_BOARD_TILES.length - 1;
const FINISH_BONUS = 10;
const RADAR_MAX_CHARGE = 3;

const DICE_PIPS: Record<number, readonly number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

type GameMode = "solo" | "race";
type PlayerId = 0 | 1;

type PlayerState = {
  id: PlayerId;
  name: string;
  badge: string;
  pos: number;
  score: number;
  signals: number;
  gears: number;
  stars: number;
  shield: boolean;
  finished: boolean;
};

type Props = {
  previewOnly?: boolean;
  onBack: () => void;
};

function createPlayers(mode: GameMode): PlayerState[] {
  const adham: PlayerState = {
    id: 0,
    name: "أدهم",
    badge: "أ",
    pos: 0,
    score: 0,
    signals: 0,
    gears: 0,
    stars: 0,
    shield: false,
    finished: false,
  };
  if (mode === "solo") return [adham];
  return [
    adham,
    {
      id: 1,
      name: "روبوتي",
      badge: "ر",
      pos: 0,
      score: 0,
      signals: 0,
      gears: 0,
      stars: 0,
      shield: false,
      finished: false,
    },
  ];
}

function loadBestScore(previewOnly: boolean): number {
  if (previewOnly || typeof window === "undefined") return 0;
  try {
    const parsed = Number.parseInt(window.localStorage.getItem(ROBOTI_BOARD_BEST_KEY) ?? "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number, previewOnly: boolean): void {
  if (previewOnly || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROBOTI_BOARD_BEST_KEY, String(Math.max(0, Math.floor(value))));
  } catch {
    /* Optional persistence */
  }
}

function rollDieValue(): number {
  return 1 + Math.floor(Math.random() * 6);
}

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const active = DICE_PIPS[value] ?? DICE_PIPS[1];
  return (
    <div className={`rbg-die${rolling ? " rbg-die--rolling" : ""}`} aria-label={`النرد: ${value}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`rbg-pip${active.includes(i) ? "" : " rbg-pip--empty"}`} />
      ))}
    </div>
  );
}

const TILE_DOT_COLOR: Record<RobotiTileType, string> = {
  start: "#34d399",
  normal: "#38bdf8",
  boost: "#2dd4bf",
  gear: "#fbbf24",
  star: "#fde047",
  soccer: "#f97316",
  signal: "#7ef9ff",
  battery: "#a855f7",
  hazard: "#fb7185",
  finish: "#22c55e",
};

export default function RobotiBoardGame({ previewOnly = false, onBack }: Props) {
  const [mode, setMode] = useState<GameMode>("solo");
  const [players, setPlayers] = useState<PlayerState[]>(() => createPlayers("solo"));
  const [turn, setTurn] = useState<PlayerId>(0);
  const [phase, setPhase] = useState<"PLAYING" | "MOVING" | "GAME_OVER">("PLAYING");
  const [dieValue, setDieValue] = useState(4);
  const [rolling, setRolling] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showPathDots, setShowPathDots] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [popup, setPopup] = useState("");
  const [log, setLog] = useState("ارمِ نرد الإشارة لتقود أدهم من الحديقة إلى بوابة المختبر وتعيد روبوتي!");
  const [bestScore, setBestScore] = useState(() => loadBestScore(previewOnly));
  const [winner, setWinner] = useState<PlayerId | null>(null);
  const [turnsUsed, setTurnsUsed] = useState(0);

  const timersRef = useRef<number[]>([]);
  const playersRef = useRef(players);
  playersRef.current = players;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const playTone = useCallback(
    (freq: number, wave: OscillatorType = "triangle", dur = 0.14) => {
      if (!soundEnabled || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur + 0.02);
        window.setTimeout(() => {
          void ctx.close().catch(() => undefined);
        }, Math.round(dur * 1000) + 80);
      } catch {
        /* Sound optional */
      }
    },
    [soundEnabled],
  );

  const flashPopup = useCallback((text: string) => {
    setPopup(text);
    const id = window.setTimeout(() => setPopup(""), 1800);
    timersRef.current.push(id);
  }, []);

  const resetGame = useCallback(
    (nextMode: GameMode = mode) => {
      clearTimers();
      setMode(nextMode);
      setPlayers(createPlayers(nextMode));
      setTurn(0);
      setPhase("PLAYING");
      setDieValue(4);
      setRolling(false);
      setPopup("");
      setWinner(null);
      setTurnsUsed(0);
      setLog(
        nextMode === "solo"
          ? "ارمِ نرد الإشارة لتتتبع روبوتي وتصل إلى بوابة المختبر!"
          : "سباق أدهم ضد روبوتي! من يصل أولًا لبوابة المختبر بأعلى نقاط؟",
      );
    },
    [clearTimers, mode],
  );

  const finishTurn = useCallback(
    (movedPlayerId: PlayerId, reachedEnd: boolean, updatedPlayers: PlayerState[]) => {
      if (reachedEnd) {
        const winnerPlayer = updatedPlayers[movedPlayerId];
        setWinner(movedPlayerId);
        setPhase("GAME_OVER");
        if (movedPlayerId === 0 && winnerPlayer.score > bestScore) {
          setBestScore(winnerPlayer.score);
          saveBestScore(winnerPlayer.score, previewOnly);
        }
        playTone(880, "triangle", 0.3);
        flashPopup(`${winnerPlayer.name} وصل لبوابة المختبر! 🎉`);
        setLog(`انتهى التحدي بنجاح! ${winnerPlayer.name} أعاد روبوتي إلى المختبر برصيد ${winnerPlayer.score} نقطة.`);
        return;
      }

      if (mode === "solo") {
        setTurn(0);
        setPhase("PLAYING");
        return;
      }

      const nextTurn: PlayerId = movedPlayerId === 0 ? 1 : 0;
      setTurn(nextTurn);
      setPhase("PLAYING");
    },
    [bestScore, flashPopup, mode, playTone, previewOnly],
  );

  const resolveTileEffect = useCallback(
    (playerId: PlayerId, tileIndex: number, basePlayers: PlayerState[]) => {
      const tile = ROBOTI_BOARD_TILES[tileIndex];
      const next = basePlayers.map((p) => ({ ...p }));
      const player = next[playerId];
      let reachedEnd = tile.type === "finish" || tileIndex >= ROBOTI_LAST_INDEX;
      let extraStepDelta = 0;

      switch (tile.type) {
        case "star":
          player.score += 5;
          player.stars += 1;
          playTone(760, "triangle", 0.16);
          flashPopup(`⭐ +5 نقاط لـ ${player.name}`);
          setLog(`${player.name} جمع نجمة طاقة (+5 نقاط).`);
          break;
        case "gear":
          player.score += 3;
          player.gears += 1;
          playTone(620, "triangle", 0.15);
          flashPopup(`⚙️ ترس مختبر +3`);
          setLog(`${player.name} التقط ترس صيانة لروبوتي (+3 نقاط).`);
          break;
        case "soccer":
          player.score += 4;
          playTone(700, "sine", 0.18);
          flashPopup(`⚽ جووول! +4 نقاط`);
          setLog(`حركة كرة قدم رائعة مع روبوتي! (+4 نقاط لـ ${player.name}).`);
          break;
        case "signal":
          player.signals = Math.min(RADAR_MAX_CHARGE, player.signals + 1);
          player.score += 2;
          playTone(840, "sine", 0.14);
          flashPopup(`📡 إشارة تتبع (${player.signals}/${RADAR_MAX_CHARGE})`);
          setLog(`${player.name} التقط إشارة رادار جديدة لروبوتي!`);
          break;
        case "battery":
          player.shield = true;
          player.score += 2;
          playTone(580, "triangle", 0.16);
          flashPopup(`🔋 درع البطارية مفعّل`);
          setLog(`${player.name} شحن درع البطارية لحمايته من العوائق!`);
          break;
        case "boost": {
          const boost = Number.parseInt(tile.label ?? "2", 10) || 2;
          extraStepDelta = boost;
          player.score += boost;
          playTone(780, "triangle", 0.15);
          flashPopup(`⚡ تسريع +${boost} خطوات`);
          setLog(`${player.name} حصل على دفعة سرعة (+${boost} خطوات)!`);
          break;
        }
        case "hazard":
          if (player.shield) {
            player.shield = false;
            playTone(520, "sine", 0.15);
            flashPopup("🛡️ الدرع حماك من العائق!");
            setLog(`درع البطارية حمى ${player.name} من خانة التحذير!`);
          } else {
            extraStepDelta = -2;
            playTone(220, "sawtooth", 0.2);
            flashPopup("⚠️ تشويش إشارة · رجوع خطوتين");
            setLog(`${player.name} صادف تشويش إشارة وتراجع خطوتين.`);
          }
          break;
        case "finish":
          player.pos = ROBOTI_LAST_INDEX;
          player.finished = true;
          player.score += FINISH_BONUS;
          reachedEnd = true;
          break;
        default:
          setLog(`${player.name} تقدم إلى الخانة ${tileIndex + 1}.`);
          break;
      }

      if (extraStepDelta !== 0 && !reachedEnd) {
        const shifted = Math.max(0, Math.min(ROBOTI_LAST_INDEX, player.pos + extraStepDelta));
        player.pos = shifted;
        if (shifted >= ROBOTI_LAST_INDEX) {
          player.finished = true;
          player.score += FINISH_BONUS;
          reachedEnd = true;
        }
      }

      setPlayers(next);
      const id = window.setTimeout(() => finishTurn(playerId, reachedEnd, next), 360);
      timersRef.current.push(id);
    },
    [finishTurn, flashPopup, playTone],
  );

  const movePlayer = useCallback(
    (playerId: PlayerId, steps: number) => {
      const startPos = playersRef.current[playerId]?.pos ?? 0;
      const targetPos = Math.min(ROBOTI_LAST_INDEX, startPos + steps);
      let current = startPos;

      const stepForward = () => {
        if (current < targetPos) {
          current += 1;
          playTone(360 + (current % 6) * 45, "triangle", 0.08);
          setPlayers((prev) =>
            prev.map((p) => (p.id === playerId ? { ...p, pos: current } : p)),
          );
          const id = window.setTimeout(stepForward, 170);
          timersRef.current.push(id);
          return;
        }
        resolveTileEffect(playerId, targetPos, playersRef.current);
      };

      const id = window.setTimeout(stepForward, 150);
      timersRef.current.push(id);
    },
    [playTone, resolveTileEffect],
  );

  const handleRoll = useCallback(
    (overridePlayer?: PlayerId) => {
      const activeId = overridePlayer ?? turn;
      if (phase !== "PLAYING" || rolling) return;
      setPhase("MOVING");
      setRolling(true);
      if (activeId === 0) setTurnsUsed((n) => n + 1);

      let ticks = 0;
      const spin = () => {
        ticks += 1;
        const v = rollDieValue();
        setDieValue(v);
        if (ticks < 6) {
          const id = window.setTimeout(spin, 75);
          timersRef.current.push(id);
          return;
        }
        setRolling(false);
        const activeName = playersRef.current[activeId]?.name ?? "أدهم";
        setLog(`رمى ${activeName} نرد الإشارة وحصل على ${v}!`);
        movePlayer(activeId, v);
      };
      spin();
    },
    [movePlayer, phase, rolling, turn],
  );

  const useRadarBoost = useCallback(() => {
    const active = playersRef.current[turn];
    if (phase !== "PLAYING" || rolling || !active || active.signals < RADAR_MAX_CHARGE) return;
    setPhase("MOVING");
    setPlayers((prev) =>
      prev.map((p) => (p.id === turn ? { ...p, signals: 0, score: p.score + 3 } : p)),
    );
    playTone(900, "sine", 0.22);
    flashPopup("📡 نبضة رادار! +4 خطوات");
    setLog(`${active.name} استخدم طاقة الرادار الكاملة وقفز 4 خطوات نحو بوابة المختبر!`);
    movePlayer(turn, 4);
  }, [flashPopup, movePlayer, phase, playTone, rolling, turn]);

  // Auto-roll for Roboti in Race mode
  useEffect(() => {
    if (mode !== "race" || turn !== 1 || phase !== "PLAYING" || rolling) return;
    const id = window.setTimeout(() => handleRoll(1), 650);
    timersRef.current.push(id);
  }, [handleRoll, mode, phase, rolling, turn]);

  const activePlayer = players[turn] ?? players[0];
  const progressPct = Math.round(((players[0]?.pos ?? 0) / ROBOTI_LAST_INDEX) * 100);

  return (
    <section
      className="rbg-shell"
      dir="rtl"
      aria-label="تحدي استعادة روبوتي اللوحي"
      data-stage="roboti-board-game"
    >
      <header className="rbg-topbar">
        <button type="button" className="rbg-ctrl-btn" onClick={onBack}>
          ← القصة
        </button>
        <div className="rbg-mode-group" role="group" aria-label="وضع اللعب">
          <button
            type="button"
            className={`rbg-ctrl-btn${mode === "solo" ? " is-active" : ""}`}
            aria-pressed={mode === "solo"}
            onClick={() => resetGame("solo")}
          >
            مغامرة فردية
          </button>
          <button
            type="button"
            className={`rbg-ctrl-btn${mode === "race" ? " is-active" : ""}`}
            aria-pressed={mode === "race"}
            onClick={() => resetGame("race")}
          >
            سباق مع روبوتي
          </button>
        </div>
        <button
          type="button"
          className="rbg-ctrl-btn"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "كتم الصوت" : "تشغيل الصوت"}
          onClick={() => setSoundEnabled((s) => !s)}
        >
          {soundEnabled ? "♪" : "◌"}
        </button>
      </header>

      <div className="rbg-hud">
        {players.map((p) => (
          <div
            key={p.id}
            className={`rbg-player-card rbg-player-card--${p.id}${turn === p.id && phase !== "GAME_OVER" ? " is-turn" : ""}`}
          >
            <span className="rbg-avatar" aria-hidden="true">{p.badge}</span>
            <div className="rbg-player-meta">
              <strong>
                {p.name} {p.shield ? "🔋" : ""}
              </strong>
              <small>
                الخانة {p.pos + 1}/{ROBOTI_BOARD_TILES.length} · ⭐ {p.stars} · ⚙️ {p.gears} · 📡 {p.signals}/{RADAR_MAX_CHARGE}
              </small>
            </div>
            <span className="rbg-score">{p.score}</span>
          </div>
        ))}
      </div>

      <div className="rbg-board-wrap">
        {imageFailed ? (
          <div className="rbg-fallback">
            <strong>تحدي استعادة روبوتي</strong>
            <p>الخانة الحالية: {activePlayer.pos + 1} من {ROBOTI_BOARD_TILES.length}</p>
          </div>
        ) : (
          <svg
            className="rbg-board-svg"
            viewBox="0 0 1376 1824"
            role="img"
            aria-label="لوحة تحدي استعادة روبوتي من حديقة المدينة إلى المختبر السري"
          >
            <image
              href={ROBOTI_BOARD_ARTWORK}
              x="0"
              y="0"
              width="1376"
              height="1824"
              preserveAspectRatio="xMidYMid meet"
              onError={() => setImageFailed(true)}
            />

            {showPathDots && (
              <g aria-hidden="true" opacity="0.72">
                {ROBOTI_BOARD_TILES.map((tile) => (
                  <circle
                    key={tile.index}
                    cx={tile.x}
                    cy={tile.y}
                    r={tile.type === "start" || tile.type === "finish" ? 18 : tile.type === "normal" ? 8 : 12}
                    fill={TILE_DOT_COLOR[tile.type]}
                    stroke="#041022"
                    strokeWidth="3"
                  />
                ))}
              </g>
            )}

            {players.map((p, idx) => {
              const tile = ROBOTI_BOARD_TILES[p.pos] ?? ROBOTI_BOARD_TILES[0];
              const offsetX = players.length > 1 ? (idx === 0 ? -24 : 24) : 0;
              const offsetY = players.length > 1 ? (idx === 0 ? -12 : 12) : 0;
              return (
                <g
                  key={p.id}
                  className="rbg-token"
                  transform={`translate(${tile.x + offsetX} ${tile.y + offsetY})`}
                >
                  <circle r="38" fill={p.id === 0 ? "#0284c7" : "#a855f7"} opacity="0.34" />
                  <circle
                    r="28"
                    fill={p.id === 0 ? "#0ea5e9" : "#9333ea"}
                    stroke="#ffffff"
                    strokeWidth="5"
                  />
                  <text
                    y="10"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="28"
                    fontWeight="900"
                  >
                    {p.badge}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {popup && (
          <div className="rbg-popup" role="status" aria-live="polite">
            {popup}
          </div>
        )}
      </div>

      <div className="rbg-controls-card">
        <div className="rbg-dice-row">
          <DieFace value={dieValue} rolling={rolling} />
          <div className="rbg-status-col">
            <p className="rbg-log" aria-live="polite">{log}</p>
            <div className="rbg-progress-row">
              <span>تقدّم أدهم: {progressPct}%</span>
              <span>محاولات: {turnsUsed}</span>
              <span>أفضل نتيجة: {bestScore}</span>
            </div>
            <progress value={players[0]?.pos ?? 0} max={ROBOTI_LAST_INDEX} aria-label="تقدم أدهم نحو بوابة المختبر" />
          </div>
        </div>

        <div className="rbg-action-row">
          <button
            type="button"
            className="rbg-roll-btn"
            disabled={phase !== "PLAYING" || rolling || (mode === "race" && turn === 1)}
            onClick={() => handleRoll()}
          >
            {phase === "GAME_OVER"
              ? "انتهى السباق"
              : rolling
                ? "جاري رمي النرد..."
                : `🎲 ارمِ نرد الإشارة (${activePlayer.name})`}
          </button>

          {activePlayer.id === 0 && (
            <button
              type="button"
              className="rbg-radar-btn"
              disabled={phase !== "PLAYING" || rolling || activePlayer.signals < RADAR_MAX_CHARGE}
              onClick={useRadarBoost}
            >
              📡 نبضة الرادار ({activePlayer.signals}/{RADAR_MAX_CHARGE})
            </button>
          )}
        </div>

        <div className="rbg-sub-actions">
          <button
            type="button"
            className="rbg-mini-btn"
            aria-pressed={showPathDots}
            onClick={() => setShowPathDots((v) => !v)}
          >
            {showPathDots ? "إخفاء نقاط المسار" : "إظهار نقاط المسار"}
          </button>
          <button type="button" className="rbg-mini-btn" onClick={() => resetGame(mode)}>
            ↺ إعادة اللعبة
          </button>
        </div>

        {phase === "GAME_OVER" && winner !== null && (
          <div className="rbg-win-banner" role="status">
            <strong>
              🎉 {winner === 0 ? "أحسنت يا أدهم! استعدت روبوتي بنجاح!" : "روبوتي سبقك للمختبر — جرّب مرة تانية!"}
            </strong>
            <button type="button" className="rbg-roll-btn" onClick={() => resetGame(mode)}>
              العب جولة جديدة
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
