import { useCallback, useEffect, useRef, useState } from "react";
import "./enchanted-forest-board.css";

export const FOREST_BOARD_ARTWORK =
  "/assets/aistudio/Meta_AI_933524428_1884276336257622_2067866935886763056_n_20261220_234917_4ac7eb8b.webp";
export const FOREST_BOARD_BEST_KEY = "adham-forest-board-best";

export type ForestTileType =
  | "start"
  | "normal"
  | "jewel"
  | "star"
  | "rune"
  | "bridge"
  | "bird"
  | "riddle"
  | "spell"
  | "finish";

export type ForestTile = {
  index: number;
  x: number;
  y: number;
  type: ForestTileType;
  jewelId?: number;
  label?: string;
};

/**
 * Tile center coordinates traced smoothly along the painted stepping stones,
 * wooden bridges, river crossing, birds, 5 glowing jewels, and cave finish
 * on the attached Gate 5 board artwork (1376 x 1824).
 */
export const FOREST_BOARD_TILES: readonly ForestTile[] = [
  { index: 0, x: 465, y: 1685, type: "start", label: "البداية" },
  { index: 1, x: 576, y: 1705, type: "jewel", jewelId: 1, label: "جوهرة 1" },
  { index: 2, x: 696, y: 1690, type: "normal" },
  { index: 3, x: 818, y: 1648, type: "rune", label: "رمز" },
  { index: 4, x: 924, y: 1632, type: "jewel", jewelId: 2, label: "جوهرة 2" },
  { index: 5, x: 1082, y: 1612, type: "rune", label: "رمز" },
  { index: 6, x: 1192, y: 1518, type: "star", label: "درع" },
  { index: 7, x: 1182, y: 1442, type: "bird", label: "الحارس" },
  { index: 8, x: 1070, y: 1344, type: "riddle", label: "لغز" },
  { index: 9, x: 882, y: 1300, type: "bridge", label: "جسر" },
  { index: 10, x: 678, y: 1326, type: "rune", label: "رمز" },
  { index: 11, x: 638, y: 1246, type: "spell", label: "تعويذة" },
  { index: 12, x: 668, y: 1178, type: "rune", label: "رمز" },
  { index: 13, x: 830, y: 1160, type: "bridge", label: "عبور" },
  { index: 14, x: 1006, y: 1106, type: "normal" },
  { index: 15, x: 1112, y: 1076, type: "rune", label: "رمز" },
  { index: 16, x: 1194, y: 1020, type: "normal" },
  { index: 17, x: 1174, y: 926, type: "normal" },
  { index: 18, x: 1082, y: 876, type: "spell", label: "تعويذة" },
  { index: 19, x: 986, y: 876, type: "normal" },
  { index: 20, x: 892, y: 912, type: "normal" },
  { index: 21, x: 808, y: 932, type: "jewel", jewelId: 3, label: "جوهرة 3" },
  { index: 22, x: 706, y: 916, type: "normal" },
  { index: 23, x: 650, y: 846, type: "star", label: "درع" },
  { index: 24, x: 516, y: 780, type: "bridge", label: "جسر" },
  { index: 25, x: 374, y: 774, type: "jewel", jewelId: 4, label: "جوهرة 4" },
  { index: 26, x: 292, y: 706, type: "rune", label: "رمز" },
  { index: 27, x: 228, y: 650, type: "jewel", jewelId: 5, label: "جوهرة 5" },
  { index: 28, x: 306, y: 566, type: "normal" },
  { index: 29, x: 388, y: 526, type: "spell", label: "تعويذة" },
  { index: 30, x: 476, y: 480, type: "normal" },
  { index: 31, x: 582, y: 466, type: "star", label: "نجمة" },
  { index: 32, x: 698, y: 496, type: "rune", label: "رمز" },
  { index: 33, x: 790, y: 566, type: "riddle", label: "لغز" },
  { index: 34, x: 782, y: 654, type: "bird", label: "الحارس" },
  { index: 35, x: 904, y: 678, type: "normal" },
  { index: 36, x: 994, y: 622, type: "normal" },
  { index: 37, x: 1090, y: 518, type: "finish", label: "الكهف" },
];

export const FOREST_LAST_INDEX = FOREST_BOARD_TILES.length - 1;
export const FOREST_TOTAL_JEWELS = 5;
const WINGS_MAX_CHARGE = 3;
const FINISH_BONUS = 15;
const ALL_JEWELS_BONUS = 20;

type ForestRiddle = {
  id: number;
  creature: string;
  question: string;
  options: readonly [string, string, string];
  correctIndex: 0 | 1 | 2;
  hint: string;
};

export const FOREST_RIDDLES: readonly ForestRiddle[] = [
  {
    id: 0,
    creature: "الطائر حارس الغابة",
    question: "من الذي سرق الجواهر السحرية من الغابة؟",
    options: ["ساحر شرير", "ثعلب صغير", "روبوتي"],
    correctIndex: 0,
    hint: "تذكر من اختبأ داخل الكهف في القصة.",
  },
  {
    id: 1,
    creature: "ثعلب الغابة الحكيم",
    question: "ماذا فعل أدهم وأصدقاؤه عندما وجدوا النهر المتدفق؟",
    options: ["رجعوا فورًا إلى القرية", "عبروه بشجاعة وواصلوا البحث", "ناموا بجانب الشجرة"],
    correctIndex: 1,
    hint: "التعاون والشجاعة ساعداهم على متابعة الطريق.",
  },
  {
    id: 2,
    creature: "غزال الرموز السحرية",
    question: "كم جوهرة سحرية نحتاج لاستعادة نور الغابة بالكامل؟",
    options: ["3 جواهر", "5 جواهر", "8 جواهر"],
    correctIndex: 1,
    hint: "انظر إلى عداد الجواهر في أعلى اللوحة.",
  },
  {
    id: 3,
    creature: "حارس باب الكهف",
    question: "بماذا شكر الطائر أدهم وأصدقاءه بعد استعادة الجواهر؟",
    options: ["منح كل واحد جوهرة سحرية", "أعطاهم دراجة هوائية", "بنى لهم منزلًا"],
    correctIndex: 0,
    hint: "عادوا إلى قريتهم بهدية تتلألأ وذكريات لا تُنسى.",
  },
];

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
  jewels: number[];
  runes: number;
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
    jewels: [],
    runes: 0,
    shield: false,
    finished: false,
  };
  if (mode === "solo") return [adham];
  return [
    adham,
    {
      id: 1,
      name: "الساحر",
      badge: "س",
      pos: 0,
      score: 0,
      jewels: [],
      runes: 0,
      shield: false,
      finished: false,
    },
  ];
}

function loadBestScore(previewOnly: boolean): number {
  if (previewOnly || typeof window === "undefined") return 0;
  try {
    const parsed = Number.parseInt(window.localStorage.getItem(FOREST_BOARD_BEST_KEY) ?? "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number, previewOnly: boolean): void {
  if (previewOnly || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FOREST_BOARD_BEST_KEY, String(Math.max(0, Math.floor(value))));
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
    <div className={`efg-die${rolling ? " efg-die--rolling" : ""}`} aria-label={`النرد: ${value}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`efg-pip${active.includes(i) ? "" : " efg-pip--empty"}`} />
      ))}
    </div>
  );
}

const TILE_DOT_COLOR: Record<ForestTileType, string> = {
  start: "#34d399",
  normal: "#cbd5e1",
  jewel: "#fbbf24",
  star: "#fde047",
  rune: "#38bdf8",
  bridge: "#14b8a6",
  bird: "#f97316",
  riddle: "#c084fc",
  spell: "#fb7185",
  finish: "#a855f7",
};

export default function EnchantedForestBoardGame({ previewOnly = false, onBack }: Props) {
  const [mode, setMode] = useState<GameMode>("solo");
  const [players, setPlayers] = useState<PlayerState[]>(() => createPlayers("solo"));
  const [turn, setTurn] = useState<PlayerId>(0);
  const [phase, setPhase] = useState<"PLAYING" | "MOVING" | "RIDDLE" | "GAME_OVER">("PLAYING");
  const [dieValue, setDieValue] = useState(3);
  const [rolling, setRolling] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showPathDots, setShowPathDots] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [popup, setPopup] = useState("");
  const [log, setLog] = useState("ارمِ النرد لتجمع الجواهر الخمس السحرية وتعيدها إلى الطائر الحارس في الكهف!");
  const [bestScore, setBestScore] = useState(() => loadBestScore(previewOnly));
  const [winner, setWinner] = useState<PlayerId | null>(null);
  const [turnsUsed, setTurnsUsed] = useState(0);
  const [activeRiddle, setActiveRiddle] = useState<ForestRiddle | null>(null);
  const [riddleHint, setRiddleHint] = useState("");
  const [riddleFromCave, setRiddleFromCave] = useState(false);
  const riddleCursorRef = useRef(0);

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
    const id = window.setTimeout(() => setPopup(""), 2000);
    timersRef.current.push(id);
  }, []);

  const resetGame = useCallback(
    (nextMode: GameMode = mode) => {
      clearTimers();
      setMode(nextMode);
      setPlayers(createPlayers(nextMode));
      setTurn(0);
      setPhase("PLAYING");
      setDieValue(3);
      setRolling(false);
      setPopup("");
      setWinner(null);
      setTurnsUsed(0);
      setActiveRiddle(null);
      setRiddleHint("");
      setRiddleFromCave(false);
      riddleCursorRef.current = 0;
      setLog(
        nextMode === "solo"
          ? "ارمِ النرد لتتبع آثار الساحر وتستعيد الجواهر الخمس!"
          : "سباق مع الساحر الشرير! استعد الجواهر الخمس واصل للكهف قبله!",
      );
    },
    [clearTimers, mode],
  );

  const collectJewelIfPresent = (player: PlayerState, tileIndex: number): number | null => {
    const tile = FOREST_BOARD_TILES[tileIndex];
    if (!tile || tile.type !== "jewel" || !tile.jewelId) return null;
    if (player.jewels.includes(tile.jewelId)) return null;
    player.jewels = [...player.jewels, tile.jewelId];
    player.score += 8;
    return tile.jewelId;
  };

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
        flashPopup(`${winnerPlayer.name} وصل إلى الكهف السحري!`);
        setLog(
          movedPlayerId === 0
            ? `أحسنت يا أدهم! استعدت ${winnerPlayer.jewels.length}/${FOREST_TOTAL_JEWELS} جواهر وأعدتها للطائر الحارس برصيد ${winnerPlayer.score} نقطة.`
            : "وصل الساحر الشرير أولًا للكهف — جرّب جولة جديدة لاستعادة الجواهر!",
        );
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

  const openRiddle = useCallback(
    (fromCave = false) => {
      const riddle = FOREST_RIDDLES[riddleCursorRef.current % FOREST_RIDDLES.length];
      riddleCursorRef.current += 1;
      setRiddleHint("");
      setRiddleFromCave(fromCave);
      setActiveRiddle(riddle);
      setPhase("RIDDLE");
      playTone(660, "sine", 0.16);
      setLog(
        fromCave
          ? "قبل فتح الكهف، حل لغز الحارس لتستعيد الجواهر المتبقية!"
          : `${riddle.creature} يختبر ذكاءك بلغز سحري!`,
      );
    },
    [playTone],
  );

  const answerRiddle = useCallback(
    (optionIdx: number) => {
      if (!activeRiddle || phase !== "RIDDLE") return;
      if (optionIdx !== activeRiddle.correctIndex) {
        playTone(240, "sawtooth", 0.16);
        setRiddleHint(`حاول مرة أخرى! تلميح: ${activeRiddle.hint}`);
        return;
      }

      const next = playersRef.current.map((p) => ({ ...p, jewels: [...p.jewels] }));
      const adham = next[0];
      adham.score += 6;

      // Grant a missing jewel as a reward for solving the riddle.
      const missingJewel = [1, 2, 3, 4, 5].find((id) => !adham.jewels.includes(id));
      if (missingJewel !== undefined) {
        adham.jewels.push(missingJewel);
        adham.score += 4;
      }

      setActiveRiddle(null);
      setRiddleHint("");
      playTone(900, "triangle", 0.24);

      if (riddleFromCave) {
        // Fill any remaining jewels on the cave guardian victory so the story resolves warmly.
        adham.jewels = [1, 2, 3, 4, 5];
        adham.pos = FOREST_LAST_INDEX;
        adham.finished = true;
        adham.score += FINISH_BONUS + ALL_JEWELS_BONUS;
        setPlayers(next);
        setRiddleFromCave(false);
        finishTurn(0, true, next);
        return;
      }

      adham.pos = Math.min(FOREST_LAST_INDEX, adham.pos + 2);
      collectJewelIfPresent(adham, adham.pos);
      const reachedEnd = adham.pos >= FOREST_LAST_INDEX;
      if (reachedEnd) {
        adham.finished = true;
        adham.score += FINISH_BONUS + (adham.jewels.length >= FOREST_TOTAL_JEWELS ? ALL_JEWELS_BONUS : 0);
      }
      setPlayers(next);
      flashPopup("إجابة ذكية! +2 خطوات وجوهرة");
      setLog(`أحسنت يا أدهم! حللت اللغز وتقدمت خطوتين! الجواهر: ${adham.jewels.length}/${FOREST_TOTAL_JEWELS}`);
      const id = window.setTimeout(() => finishTurn(0, reachedEnd, next), 360);
      timersRef.current.push(id);
    },
    [activeRiddle, finishTurn, flashPopup, phase, playTone, riddleFromCave],
  );

  const resolveTileEffect = useCallback(
    (playerId: PlayerId, tileIndex: number, basePlayers: PlayerState[]) => {
      const tile = FOREST_BOARD_TILES[tileIndex];
      const next = basePlayers.map((p) => ({ ...p, jewels: [...p.jewels] }));
      const player = next[playerId];
      let reachedEnd = tile.type === "finish" || tileIndex >= FOREST_LAST_INDEX;
      let extraStepDelta = 0;

      // Always collect a jewel when landing directly on its stone.
      const landedJewel = collectJewelIfPresent(player, tileIndex);

      if (tile.type === "riddle" && playerId === 0) {
        setPlayers(next);
        openRiddle(false);
        return;
      }

      switch (tile.type) {
        case "jewel":
          playTone(820, "triangle", 0.22);
          if (landedJewel !== null) {
            flashPopup(`استعدت الجوهرة ${landedJewel} (${player.jewels.length}/${FOREST_TOTAL_JEWELS})`);
            setLog(`${player.name} استعاد الجوهرة السحرية رقم ${landedJewel}! (+8 نقاط)`);
          } else {
            player.score += 3;
            setLog(`${player.name} عبر خانة الجوهرة المتلألئة (+3 نقاط).`);
          }
          break;
        case "star":
          player.shield = true;
          player.score += 5;
          playTone(760, "triangle", 0.16);
          flashPopup(`درع الغابة مفعّل لـ ${player.name}`);
          setLog(`${player.name} حصل على درع حماية من تعويذات الساحر (+5 نقاط).`);
          break;
        case "rune":
          player.runes = Math.min(WINGS_MAX_CHARGE, player.runes + 1);
          player.score += 3;
          playTone(680, "sine", 0.14);
          flashPopup(`طاقة رمز (${player.runes}/${WINGS_MAX_CHARGE})`);
          setLog(`${player.name} شحن رمزًا سحريًا لطيران الحارس (${player.runes}/${WINGS_MAX_CHARGE}).`);
          break;
        case "bridge":
          extraStepDelta = 2;
          player.score += 4;
          playTone(720, "triangle", 0.16);
          flashPopup("عبور النهر! +2 خطوات");
          setLog(`${player.name} عبر النهر المتدفق بشجاعة وتقدم خطوتين إضافيتين!`);
          break;
        case "bird":
          player.runes = WINGS_MAX_CHARGE;
          extraStepDelta = 2;
          player.score += 4;
          playTone(860, "sine", 0.18);
          flashPopup("الطائر الحارس يشحن أجنحتك!");
          setLog(`الطائر الحارس ساعد ${player.name} وشحن طاقة الأجنحة كاملة!`);
          break;
        case "spell":
          if (player.shield) {
            player.shield = false;
            playTone(540, "sine", 0.15);
            flashPopup("الدرع صدّ تعويذة الساحر!");
            setLog(`درع الغابة حمى ${player.name} من تعويذة الساحر!`);
          } else {
            extraStepDelta = -2;
            playTone(220, "sawtooth", 0.2);
            flashPopup("تعويذة ساحر · رجوع خطوتين");
            setLog(`${player.name} واجه تعويذة الساحر وتراجع خطوتين.`);
          }
          break;
        case "finish":
          if (playerId === 0 && player.jewels.length < FOREST_TOTAL_JEWELS) {
            setPlayers(next);
            openRiddle(true);
            return;
          }
          player.pos = FOREST_LAST_INDEX;
          player.finished = true;
          player.score += FINISH_BONUS + (player.jewels.length >= FOREST_TOTAL_JEWELS ? ALL_JEWELS_BONUS : 0);
          reachedEnd = true;
          break;
        default:
          setLog(`${player.name} تقدم إلى الخانة ${tileIndex + 1}.`);
          break;
      }

      if (extraStepDelta !== 0 && !reachedEnd) {
        const shifted = Math.max(0, Math.min(FOREST_LAST_INDEX, player.pos + extraStepDelta));
        player.pos = shifted;
        collectJewelIfPresent(player, shifted);
        if (shifted >= FOREST_LAST_INDEX) {
          if (playerId === 0 && player.jewels.length < FOREST_TOTAL_JEWELS) {
            setPlayers(next);
            openRiddle(true);
            return;
          }
          player.finished = true;
          player.score += FINISH_BONUS + (player.jewels.length >= FOREST_TOTAL_JEWELS ? ALL_JEWELS_BONUS : 0);
          reachedEnd = true;
        }
      }

      setPlayers(next);
      const id = window.setTimeout(() => finishTurn(playerId, reachedEnd, next), 360);
      timersRef.current.push(id);
    },
    [finishTurn, flashPopup, openRiddle, playTone],
  );

  const movePlayer = useCallback(
    (playerId: PlayerId, steps: number) => {
      const startPos = playersRef.current[playerId]?.pos ?? 0;
      const targetPos = Math.min(FOREST_LAST_INDEX, startPos + steps);
      let current = startPos;

      const stepForward = () => {
        if (current < targetPos) {
          current += 1;
          playTone(360 + (current % 6) * 42, "triangle", 0.08);
          setPlayers((prev) =>
            prev.map((p) => {
              if (p.id !== playerId) return p;
              const copy = { ...p, pos: current, jewels: [...p.jewels] };
              // Collect any jewel Adham passes over so players never miss a story jewel!
              if (playerId === 0) collectJewelIfPresent(copy, current);
              return copy;
            }),
          );
          const id = window.setTimeout(stepForward, 175);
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
        setLog(`رمى ${activeName} النرد وحصل على ${v}!`);
        movePlayer(activeId, v);
      };
      spin();
    },
    [movePlayer, phase, rolling, turn],
  );

  const useGuardianWings = useCallback(() => {
    const active = playersRef.current[turn];
    if (phase !== "PLAYING" || rolling || !active || active.id !== 0 || active.runes < WINGS_MAX_CHARGE) return;
    setPhase("MOVING");
    setPlayers((prev) =>
      prev.map((p) => (p.id === 0 ? { ...p, runes: 0, score: p.score + 4 } : p)),
    );
    playTone(900, "sine", 0.22);
    flashPopup("أجنحة الحارس! طيران +4 خطوات");
    setLog("استخدم أدهم طاقة الرموز وحلق 4 خطوات فوق الغابة مع الطائر الحارس!");
    movePlayer(0, 4);
  }, [flashPopup, movePlayer, phase, playTone, rolling, turn]);

  // Auto-roll for the Wizard in Race mode
  useEffect(() => {
    if (mode !== "race" || turn !== 1 || phase !== "PLAYING" || rolling) return;
    const id = window.setTimeout(() => handleRoll(1), 650);
    timersRef.current.push(id);
  }, [handleRoll, mode, phase, rolling, turn]);

  const activePlayer = players[turn] ?? players[0];
  const adham = players[0];
  const progressPct = Math.round(((adham?.pos ?? 0) / FOREST_LAST_INDEX) * 100);

  return (
    <section
      className="efg-shell"
      dir="rtl"
      aria-label="تحدي استعادة جواهر الغابة السحرية"
      data-stage="enchanted-forest-board"
    >
      <header className="efg-topbar">
        <button type="button" className="efg-ctrl-btn" onClick={onBack}>
          ← القصة
        </button>
        <div className="efg-mode-group" role="group" aria-label="وضع اللعب">
          <button
            type="button"
            className={`efg-ctrl-btn${mode === "solo" ? " is-active" : ""}`}
            aria-pressed={mode === "solo"}
            onClick={() => resetGame("solo")}
          >
            مغامرة فردية
          </button>
          <button
            type="button"
            className={`efg-ctrl-btn${mode === "race" ? " is-active" : ""}`}
            aria-pressed={mode === "race"}
            onClick={() => resetGame("race")}
          >
            سباق مع الساحر
          </button>
        </div>
        <button
          type="button"
          className="efg-ctrl-btn"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "كتم الصوت" : "تشغيل الصوت"}
          onClick={() => setSoundEnabled((s) => !s)}
        >
          {soundEnabled ? "♪" : "◌"}
        </button>
      </header>

      <div className="efg-hud">
        {players.map((p) => (
          <div
            key={p.id}
            className={`efg-player-card efg-player-card--${p.id}${turn === p.id && phase !== "GAME_OVER" ? " is-turn" : ""}`}
          >
            <span className="efg-avatar" aria-hidden="true">{p.badge}</span>
            <div className="efg-player-meta">
              <strong>
                {p.name}{p.shield ? " · درع نشط" : ""}
              </strong>
              <small>
                الخانة {p.pos + 1}/{FOREST_BOARD_TILES.length}
                {p.id === 0 ? ` · الجواهر ${p.jewels.length}/${FOREST_TOTAL_JEWELS} · الرموز ${p.runes}/${WINGS_MAX_CHARGE}` : ""}
              </small>
            </div>
            <span className="efg-score">{p.score}</span>
          </div>
        ))}
      </div>

      <div className="efg-board-wrap">
        {imageFailed ? (
          <div className="efg-fallback">
            <strong>تحدي جواهر الغابة السحرية</strong>
            <p>الخانة الحالية: {activePlayer.pos + 1} من {FOREST_BOARD_TILES.length}</p>
          </div>
        ) : (
          <svg
            className="efg-board-svg"
            viewBox="0 0 1376 1824"
            role="img"
            aria-label="لوحة مغامرة الغابة السحرية من بوابة 5 إلى الكهف السحري"
          >
            <image
              href={FOREST_BOARD_ARTWORK}
              x="0"
              y="0"
              width="1376"
              height="1824"
              preserveAspectRatio="xMidYMid meet"
              onError={() => setImageFailed(true)}
            />

            {showPathDots && (
              <g aria-hidden="true" opacity="0.78">
                {FOREST_BOARD_TILES.map((tile) => {
                  const collected = tile.jewelId !== undefined && adham.jewels.includes(tile.jewelId);
                  return (
                    <circle
                      key={tile.index}
                      className={tile.jewelId ? "efg-jewel-marker" : undefined}
                      cx={tile.x}
                      cy={tile.y}
                      r={tile.type === "start" || tile.type === "finish" ? 18 : tile.type === "jewel" ? 15 : tile.type === "normal" ? 8 : 12}
                      fill={collected ? "#10b981" : TILE_DOT_COLOR[tile.type]}
                      stroke="#051818"
                      strokeWidth="3.5"
                      opacity={collected ? 0.5 : 1}
                    />
                  );
                })}
              </g>
            )}

            {/* Live jewel counter pill drawn directly over the board banner slot */}
            <g transform="translate(688 242)" aria-hidden="true">
              <rect x="-102" y="-34" width="204" height="68" rx="34" fill="#3b2112" stroke="#fbbf24" strokeWidth="4" />
              <text y="12" textAnchor="middle" fill="#fef3c7" fontSize="34" fontWeight="900">
                {adham.jewels.length}/{FOREST_TOTAL_JEWELS}
              </text>
            </g>

            {players.map((p, idx) => {
              const tile = FOREST_BOARD_TILES[p.pos] ?? FOREST_BOARD_TILES[0];
              const offsetX = players.length > 1 ? (idx === 0 ? -24 : 24) : 0;
              const offsetY = players.length > 1 ? (idx === 0 ? -12 : 12) : 0;
              return (
                <g
                  key={p.id}
                  className="efg-token"
                  transform={`translate(${tile.x + offsetX} ${tile.y + offsetY})`}
                >
                  <circle r="40" fill={p.id === 0 ? "#10b981" : "#9333ea"} opacity="0.34" />
                  <circle
                    r="28"
                    fill={p.id === 0 ? "#059669" : "#7e22ce"}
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
          <div className="efg-popup" role="status" aria-live="polite">
            {popup}
          </div>
        )}

        {phase === "RIDDLE" && activeRiddle && (
          <div className="efg-riddle-overlay" role="dialog" aria-modal="true" aria-label={`لغز من ${activeRiddle.creature}`}>
            <div className="efg-riddle-card">
              <span className="efg-riddle-kicker">{activeRiddle.creature}</span>
              <p className="efg-riddle-question">{activeRiddle.question}</p>
              <div className="efg-riddle-options">
                {activeRiddle.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="efg-riddle-btn"
                    onClick={() => answerRiddle(idx)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {riddleHint && <p className="efg-riddle-hint" role="status">{riddleHint}</p>}
            </div>
          </div>
        )}
      </div>

      <div className="efg-controls-card">
        <div className="efg-dice-row">
          <DieFace value={dieValue} rolling={rolling} />
          <div className="efg-status-col">
            <p className="efg-log" aria-live="polite">{log}</p>
            <div className="efg-progress-row">
              <span>التقدّم: {progressPct}%</span>
              <span>الجواهر: {adham.jewels.length}/{FOREST_TOTAL_JEWELS}</span>
              <span>المحاولات: {turnsUsed}</span>
              <span>الأفضل: {bestScore}</span>
            </div>
            <progress value={adham?.pos ?? 0} max={FOREST_LAST_INDEX} aria-label="تقدم أدهم نحو الكهف السحري" />
          </div>
        </div>

        <div className="efg-action-row">
          <button
            type="button"
            className="efg-roll-btn"
            disabled={phase !== "PLAYING" || rolling || (mode === "race" && turn === 1)}
            onClick={() => handleRoll()}
          >
            {phase === "GAME_OVER"
              ? "انتهت المغامرة"
              : rolling
                ? "جاري رمي النرد..."
                : `ارمِ النرد (${activePlayer.name})`}
          </button>

          {activePlayer.id === 0 && (
            <button
              type="button"
              className="efg-wing-btn"
              disabled={phase !== "PLAYING" || rolling || activePlayer.runes < WINGS_MAX_CHARGE}
              onClick={useGuardianWings}
            >
              أجنحة الحارس ({activePlayer.runes}/{WINGS_MAX_CHARGE})
            </button>
          )}
        </div>

        <div className="efg-sub-actions">
          <button
            type="button"
            className="efg-mini-btn"
            aria-pressed={showPathDots}
            onClick={() => setShowPathDots((v) => !v)}
          >
            {showPathDots ? "إخفاء نقاط المسار" : "إظهار نقاط المسار"}
          </button>
          <button type="button" className="efg-mini-btn" onClick={() => resetGame(mode)}>
            ↺ إعادة التحدي
          </button>
        </div>

        {phase === "GAME_OVER" && winner !== null && (
          <div className="efg-win-banner" role="status">
            <strong>
              {winner === 0
                ? "أحسنت يا أدهم! استعدت الجواهر الخمس وأهدى كل صديق جوهرة سحرية!"
                : "سبقك الساحر الشرير إلى الكهف — جرّب جولة أخرى!"}
            </strong>
            <button type="button" className="efg-roll-btn" onClick={() => resetGame(mode)}>
              العب جولة جديدة
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
