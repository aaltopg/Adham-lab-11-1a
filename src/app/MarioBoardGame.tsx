import { useCallback, useEffect, useRef, useState } from "react";
import "./mario-board-game.css";

export const MARIO_BOARD_ARTWORK = "/assets/aistudio/1797770860418_367ab05b.jpg";
export const CLASSIC_MARIO_BOARD_ARTWORK = "/assets/aistudio/Gallery_1797770483587_234420ad.jpg";
export const MARIO_BOARD_BEST_KEY = "adham-mario-board-best";

export type BoardTileType =
  | "start"
  | "normal"
  | "coin"
  | "star"
  | "shell"
  | "vine"
  | "cloud"
  | "finish";

export type BoardTile = {
  index: number;
  x: number;
  y: number;
  type: BoardTileType;
  label?: string;
};

export type BoardTheme = "gallery" | "classic";

/**
 * Exact tile center coordinates mapped onto /assets/aistudio/1797770860418_367ab05b.jpg
 * (831 × 1248, ADHAM'S INVENTION GALLERY) following the continuous neon circuit path from START to FINISH.
 */
export const MARIO_BOARD_TILES: readonly BoardTile[] = [
  { index: 0, x: 138, y: 280, type: "start", label: "START" },
  { index: 1, x: 138, y: 353, type: "normal" },
  { index: 2, x: 138, y: 425, type: "normal" },
  { index: 3, x: 217, y: 425, type: "normal" },
  { index: 4, x: 296, y: 425, type: "normal" },
  { index: 5, x: 296, y: 495, type: "normal" },
  { index: 6, x: 296, y: 565, type: "normal" },
  { index: 7, x: 217, y: 565, type: "coin", label: "+1" },
  { index: 8, x: 138, y: 565, type: "normal" },
  { index: 9, x: 138, y: 633, type: "normal" },
  { index: 10, x: 136, y: 702, type: "shell", label: "-3" },
  { index: 11, x: 138, y: 780, type: "normal" },
  { index: 12, x: 217, y: 780, type: "normal" },
  { index: 13, x: 296, y: 780, type: "coin", label: "+1" },
  { index: 14, x: 373, y: 780, type: "normal" },
  { index: 15, x: 448, y: 780, type: "normal" },
  { index: 16, x: 518, y: 780, type: "normal" },
  { index: 17, x: 518, y: 852, type: "normal" },
  { index: 18, x: 518, y: 922, type: "normal" },
  { index: 19, x: 445, y: 922, type: "normal" },
  { index: 20, x: 371, y: 922, type: "normal" },
  { index: 21, x: 294, y: 922, type: "normal" },
  { index: 22, x: 215, y: 920, type: "shell", label: "-3" },
  { index: 23, x: 138, y: 922, type: "normal" },
  { index: 24, x: 138, y: 995, type: "normal" },
  { index: 25, x: 136, y: 1065, type: "coin", label: "+1" },
  { index: 26, x: 138, y: 1137, type: "normal" },
  { index: 27, x: 217, y: 1137, type: "normal" },
  { index: 28, x: 294, y: 1137, type: "normal" },
  { index: 29, x: 294, y: 1067, type: "normal" },
  { index: 30, x: 374, y: 1067, type: "normal" },
  { index: 31, x: 451, y: 1067, type: "normal" },
  { index: 32, x: 528, y: 1067, type: "normal" },
  { index: 33, x: 606, y: 1067, type: "normal" },
  { index: 34, x: 608, y: 982, type: "coin", label: "+1" },
  { index: 35, x: 606, y: 911, type: "normal" },
  { index: 36, x: 606, y: 839, type: "normal" },
  { index: 37, x: 604, y: 766, type: "shell", label: "-3" },
  { index: 38, x: 540, y: 701, type: "normal" },
  { index: 39, x: 470, y: 701, type: "normal" },
  { index: 40, x: 400, y: 702, type: "star", label: "+5" },
  { index: 41, x: 403, y: 633, type: "normal" },
  { index: 42, x: 403, y: 569, type: "vine", label: "?" },
  { index: 43, x: 479, y: 569, type: "normal" },
  { index: 44, x: 556, y: 569, type: "normal" },
  { index: 45, x: 556, y: 502, type: "normal" },
  { index: 46, x: 556, y: 434, type: "normal" },
  { index: 47, x: 556, y: 369, type: "normal" },
  { index: 48, x: 556, y: 300, type: "coin", label: "+1" },
  { index: 49, x: 484, y: 302, type: "normal" },
  { index: 50, x: 410, y: 298, type: "cloud", label: "كأس الطاقة +5" },
  { index: 51, x: 337, y: 302, type: "normal" },
  { index: 52, x: 261, y: 298, type: "shell", label: "-3" },
  { index: 53, x: 265, y: 230, type: "normal" },
  { index: 54, x: 338, y: 230, type: "normal" },
  { index: 55, x: 410, y: 230, type: "normal" },
  { index: 56, x: 484, y: 230, type: "normal" },
  { index: 57, x: 556, y: 230, type: "normal" },
  { index: 58, x: 629, y: 230, type: "normal" },
  { index: 59, x: 703, y: 230, type: "normal" },
  { index: 60, x: 703, y: 302, type: "normal" },
  { index: 61, x: 703, y: 369, type: "normal" },
  { index: 62, x: 702, y: 436, type: "coin", label: "+1" },
  { index: 63, x: 703, y: 502, type: "normal" },
  { index: 64, x: 703, y: 568, type: "normal" },
  { index: 65, x: 703, y: 636, type: "star", label: "+5" },
  { index: 66, x: 703, y: 703, type: "normal" },
  { index: 67, x: 703, y: 771, type: "normal" },
  { index: 68, x: 703, y: 839, type: "normal" },
  { index: 69, x: 703, y: 898, type: "coin", label: "+1" },
  { index: 70, x: 703, y: 972, type: "normal" },
  { index: 71, x: 703, y: 1042, type: "normal" },
  { index: 72, x: 703, y: 1103, type: "normal" },
  { index: 73, x: 703, y: 1157, type: "normal" },
  { index: 74, x: 624, y: 1155, type: "shell", label: "-3" },
  { index: 75, x: 556, y: 1157, type: "normal" },
  { index: 76, x: 491, y: 1157, type: "finish", label: "FINISH" },
];

const LAST_INDEX = MARIO_BOARD_TILES.length - 1;
const VINE_BOTTOM_INDEX = 42;
const VINE_TOP_INDEX = 50;
const FINISH_BONUS = 5;

const DICE_PIPS: Record<number, readonly number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

type GameMode = "vs-mario" | "two-player";
type PlayerId = 0 | 1;
type Phase = "PLAYING" | "MOVING" | "DUEL" | "GAME_OVER";

type PlayerState = {
  id: PlayerId;
  name: string;
  badge: string;
  pos: number;
  score: number;
  coins: number;
  stars: number;
  shells: number;
  shield: boolean;
  finished: boolean;
};

type DuelState = {
  reason: string;
  rolled: boolean;
  p0Die: number | null;
  p1Die: number | null;
  resultText: string;
  loser: PlayerId | null;
};

type Props = {
  previewOnly?: boolean;
  onBack: () => void;
};

function createInitialPlayers(mode: GameMode): [PlayerState, PlayerState] {
  return [
    { id: 0, name: "أدهم", badge: "D", pos: 0, score: 0, coins: 0, stars: 0, shells: 0, shield: false, finished: false },
    {
      id: 1,
      name: mode === "vs-mario" ? "ماريو" : "اللاعب الثاني",
      badge: "M",
      pos: 0,
      score: 0,
      coins: 0,
      stars: 0,
      shells: 0,
      shield: false,
      finished: false,
    },
  ];
}

function loadBestScore(previewOnly: boolean): number {
  if (previewOnly || typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(MARIO_BOARD_BEST_KEY);
    const parsed = Number.parseInt(raw ?? "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number, previewOnly: boolean): void {
  if (previewOnly || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MARIO_BOARD_BEST_KEY, String(Math.max(0, Math.floor(value))));
  } catch {
    // Ignore storage quota / privacy failures
  }
}

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6);
}

function DieFace({ value, rolling = false }: { value: number; rolling?: boolean }) {
  const active = DICE_PIPS[value] ?? DICE_PIPS[1];
  return (
    <div className={`mbg-die${rolling ? " mbg-die--rolling" : ""}`} aria-label={`النرد: ${value}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`mbg-pip${active.includes(i) ? "" : " mbg-pip--empty"}`} />
      ))}
    </div>
  );
}

export default function MarioBoardGame({ previewOnly = false, onBack }: Props) {
  const [boardTheme, setBoardTheme] = useState<BoardTheme>("gallery");
  const [mode, setMode] = useState<GameMode>("vs-mario");
  const [players, setPlayers] = useState<[PlayerState, PlayerState]>(() => createInitialPlayers("vs-mario"));
  const [turn, setTurn] = useState<PlayerId>(0);
  const [phase, setPhase] = useState<Phase>("PLAYING");
  const [dieValue, setDieValue] = useState<number>(4);
  const [rolling, setRolling] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [popup, setPopup] = useState("");
  const [lastLog, setLastLog] = useState("ارمِ النرد لتتحرك من START نحو FINISH وتجمع التروس الذهبية والنجوم والكأس.");
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore(previewOnly));
  const [winner, setWinner] = useState<PlayerId | "draw" | null>(null);

  const timersRef = useRef<number[]>([]);
  const audioRef = useRef<AudioContext | null>(null);
  const playersRef = useRef(players);
  playersRef.current = players;

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((item) => item !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const playTone = useCallback(
    (kind: "roll" | "step" | "coin" | "star" | "shell" | "vine" | "duel" | "win") => {
      if (!soundEnabled || typeof window === "undefined") return;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        if (!audioRef.current) audioRef.current = new AudioCtx();
        const ctx = audioRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const now = ctx.currentTime;
        const beep = (freq: number, start: number, dur: number, type: OscillatorType = "triangle", gainPeak = 0.08) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now + start);
          gain.gain.setValueAtTime(0.0001, now + start);
          gain.gain.exponentialRampToValueAtTime(gainPeak, now + start + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + start);
          osc.stop(now + start + dur + 0.02);
        };

        if (kind === "roll") {
          beep(320, 0, 0.05, "square", 0.04);
          beep(420, 0.06, 0.05, "square", 0.04);
          beep(520, 0.12, 0.06, "square", 0.04);
        } else if (kind === "step") {
          beep(480, 0, 0.05, "sine", 0.045);
        } else if (kind === "coin") {
          beep(988, 0, 0.08, "triangle", 0.09);
          beep(1319, 0.08, 0.16, "triangle", 0.09);
        } else if (kind === "star") {
          beep(659, 0, 0.08, "triangle", 0.09);
          beep(784, 0.08, 0.08, "triangle", 0.09);
          beep(1047, 0.16, 0.1, "triangle", 0.1);
          beep(1319, 0.26, 0.18, "triangle", 0.1);
        } else if (kind === "shell") {
          beep(260, 0, 0.1, "sawtooth", 0.06);
          beep(185, 0.09, 0.14, "sawtooth", 0.06);
        } else if (kind === "vine") {
          beep(392, 0, 0.07, "sine", 0.08);
          beep(523, 0.07, 0.07, "sine", 0.08);
          beep(659, 0.14, 0.07, "sine", 0.08);
          beep(784, 0.21, 0.14, "sine", 0.09);
        } else if (kind === "duel") {
          beep(220, 0, 0.1, "sawtooth", 0.05);
          beep(294, 0.1, 0.1, "sawtooth", 0.05);
          beep(440, 0.2, 0.16, "triangle", 0.07);
        } else if (kind === "win") {
          beep(523, 0, 0.1, "triangle", 0.1);
          beep(659, 0.1, 0.1, "triangle", 0.1);
          beep(784, 0.2, 0.1, "triangle", 0.1);
          beep(1047, 0.3, 0.3, "triangle", 0.12);
        }
      } catch {
        // Audio playback unavailable
      }
    },
    [soundEnabled],
  );

  const flashPopup = useCallback(
    (text: string, ms = 1650) => {
      setPopup(text);
      schedule(() => setPopup((curr) => (curr === text ? "" : curr)), ms);
    },
    [schedule],
  );

  const finishGame = useCallback(
    (finalPlayers: [PlayerState, PlayerState], whoArrived: PlayerId) => {
      const winnerId: PlayerId =
        finalPlayers[0].score > finalPlayers[1].score
          ? 0
          : finalPlayers[1].score > finalPlayers[0].score
            ? 1
            : whoArrived;
      setWinner(winnerId);
      setPhase("GAME_OVER");
      playTone("win");
      const adhamScore = finalPlayers[0].score;
      if (adhamScore > bestScore) {
        setBestScore(adhamScore);
        saveBestScore(adhamScore, previewOnly);
      }
      setLastLog(`انتهى السباق عند FINISH! الفائز: ${finalPlayers[winnerId].name}`);
    },
    [bestScore, playTone, previewOnly],
  );

  const resolveTile = useCallback(
    (playerId: PlayerId, landedIndex: number, currentPlayers: [PlayerState, PlayerState]) => {
      const next: [PlayerState, PlayerState] = [{ ...currentPlayers[0] }, { ...currentPlayers[1] }];
      const p = next[playerId];
      const other = next[playerId === 0 ? 1 : 0];
      const tile = MARIO_BOARD_TILES[landedIndex];
      let note = "";

      if (tile.type === "coin") {
        p.score += 1;
        p.coins += 1;
        note = `${p.name} جمع ${boardTheme === "gallery" ? "ترسًا ذهبيًا" : "عملة ذهبية"} (+1 نقطة)!`;
        flashPopup(boardTheme === "gallery" ? "+1 ترس ذهبي" : "+1 عملة ذهبية");
        playTone("coin");
      } else if (tile.type === "star") {
        p.score += 5;
        p.stars += 1;
        note = `${p.name} أخذ نجمة لامعة (+5 نقاط)!`;
        flashPopup("+5 نجمة ذهبية");
        playTone("star");
      } else if (tile.type === "shell") {
        if (p.shield) {
          p.shield = false;
          note = `درع الطاقة حمى ${p.name} من الصدفة الحمراء!`;
          flashPopup("الدرع حمى نقاطك");
          playTone("vine");
        } else {
          p.score = Math.max(0, p.score - 3);
          p.shells += 1;
          note = `صدفة سلحفاة حمراء! خسر ${p.name} 3 نقاط (-3).`;
          flashPopup("-3 صدفة حمراء");
          playTone("shell");
        }
      } else if (tile.type === "vine") {
        p.pos = VINE_TOP_INDEX;
        p.score += 5;
        p.stars += 1;
        p.shield = true;
        note =
          boardTheme === "gallery"
            ? `${p.name} فتح مكعب (?) وانتقل بشعاع الطاقة إلى الكأس الذهبي (+5 + درع)!`
            : `${p.name} فتح مربع (?) وتسلّق ساق النبات للسحابة (+5 + درع)!`;
        flashPopup(boardTheme === "gallery" ? "شعاع الطاقة للكأس +5" : "اختصار السحابة +5");
        playTone("vine");
      } else if (tile.type === "cloud") {
        p.score += 5;
        p.shield = true;
        note =
          boardTheme === "gallery"
            ? `${p.name} فاز بالكأس الذهبي (+5) وحصل على درع يحميه من الصدفة القادمة!`
            : `${p.name} وصل للسحابة الزرقاء (+5) وحصل على درع يحميه من الصدفة القادمة!`;
        flashPopup(boardTheme === "gallery" ? "+5 الكأس الذهبي ودرع" : "+5 درع السحابة");
        playTone("star");
      } else if (tile.type === "finish") {
        p.score += FINISH_BONUS;
        p.finished = true;
        setPlayers(next);
        finishGame(next, playerId);
        return;
      } else {
        note = `${p.name} توقف في المربع ${landedIndex}.`;
      }

      setPlayers(next);
      setLastLog(note);

      if (p.pos > 0 && p.pos === other.pos) {
        playTone("duel");
        setDuel({
          reason: `التقى ${p.name} و${other.name} في المربع ${p.pos}!`,
          rolled: false,
          p0Die: null,
          p1Die: null,
          resultText: "",
          loser: null,
        });
        setPhase("DUEL");
        return;
      }

      setTurn(playerId === 0 ? 1 : 0);
      setPhase("PLAYING");
    },
    [boardTheme, finishGame, flashPopup, playTone],
  );

  const performRoll = useCallback(
    (playerId: PlayerId) => {
      if (phase !== "PLAYING" || rolling) return;
      setRolling(true);
      setPhase("MOVING");
      playTone("roll");

      const steps = rollDie();
      let tick = 0;
      const animateDie = () => {
        tick += 1;
        if (tick < 6) {
          setDieValue(rollDie());
          schedule(animateDie, 55);
          return;
        }
        setDieValue(steps);
        setRolling(false);

        const snapshot = playersRef.current;
        const startPos = snapshot[playerId].pos;
        const targetPos = Math.min(LAST_INDEX, startPos + steps);
        const totalHops = targetPos - startPos;
        let hopped = 0;

        setLastLog(`${snapshot[playerId].name} رمى النرد وحصل على ${steps}!`);

        const stepForward = () => {
          hopped += 1;
          const nextPos = startPos + hopped;
          setPlayers((prev) => {
            const copy: [PlayerState, PlayerState] = [{ ...prev[0] }, { ...prev[1] }];
            copy[playerId].pos = nextPos;
            return copy;
          });
          playTone("step");

          if (hopped < totalHops) {
            schedule(stepForward, 175);
          } else {
            schedule(() => {
              const latest = playersRef.current;
              resolveTile(playerId, targetPos, latest);
            }, 220);
          }
        };

        if (totalHops > 0) schedule(stepForward, 140);
        else resolveTile(playerId, targetPos, snapshot);
      };

      schedule(animateDie, 55);
    },
    [phase, playTone, resolveTile, rolling, schedule],
  );

  // Automatic turn pacing when playing against Mario
  useEffect(() => {
    if (mode !== "vs-mario" || phase !== "PLAYING" || turn !== 1 || rolling) return;
    const id = window.setTimeout(() => performRoll(1), 750);
    return () => window.clearTimeout(id);
  }, [mode, performRoll, phase, rolling, turn]);

  const startManualDuel = () => {
    if (phase !== "PLAYING" || rolling) return;
    playTone("duel");
    setDuel({
      reason: "جولة مبارزة مباشرة بين اللاعبين!",
      rolled: false,
      p0Die: null,
      p1Die: null,
      resultText: "",
      loser: null,
    });
    setPhase("DUEL");
  };

  const rollDuel = () => {
    if (!duel) return;
    playTone("roll");
    const d0 = rollDie();
    const d1 = rollDie();
    if (d0 === d1) {
      setDuel({
        ...duel,
        rolled: true,
        p0Die: d0,
        p1Die: d1,
        resultText: `تعادل (${d0} - ${d1})! ارموا النرد مرة تانية للحسم.`,
        loser: null,
      });
      return;
    }
    const loser: PlayerId = d0 < d1 ? 0 : 1;
    const winnerName = players[loser === 0 ? 1 : 0].name;
    const loserName = players[loser].name;
    setDuel({
      ...duel,
      rolled: true,
      p0Die: d0,
      p1Die: d1,
      resultText: `فاز ${winnerName}! يرجع ${loserName} للخلف مساحتين.`,
      loser,
    });
  };

  const closeDuel = () => {
    if (!duel) return;
    const loser = duel.loser;
    if (loser !== null) {
      setPlayers((prev) => {
        const copy: [PlayerState, PlayerState] = [{ ...prev[0] }, { ...prev[1] }];
        copy[loser].pos = Math.max(0, copy[loser].pos - 2);
        return copy;
      });
      setLastLog(`نتيجة DUEL: رجع ${players[loser].name} للخلف مساحتين!`);
      flashPopup(`رجع ${players[loser].name} مساحتين للخلف`);
      playTone("shell");
    }
    setDuel(null);
    setPhase("PLAYING");
    setTurn((curr) => (curr === 0 ? 1 : 0));
  };

  const resetGame = (nextMode: GameMode = mode) => {
    clearAllTimers();
    setMode(nextMode);
    setPlayers(createInitialPlayers(nextMode));
    setTurn(0);
    setPhase("PLAYING");
    setDieValue(4);
    setRolling(false);
    setDuel(null);
    setWinner(null);
    setPopup("");
    setLastLog("بدأت جولة جديدة! ارمِ النرد للتحرك من START إلى FINISH.");
  };

  const handleQuestionBlockClick = () => {
    flashPopup(
      boardTheme === "gallery"
        ? "مكعب (?): قف تحته ليصعد بك شعاع الطاقة للكأس الذهبي (+5)!"
        : "مربع (?): قف تحته لتتسلق ساق النبات للسحابة (+5)!",
    );
    playTone("vine");
  };

  const activeArtwork = boardTheme === "gallery" ? MARIO_BOARD_ARTWORK : CLASSIC_MARIO_BOARD_ARTWORK;
  const currentPlayer = players[turn];
  const isHumanTurn = mode === "two-player" || turn === 0;
  const sameSquare = players[0].pos === players[1].pos;
  const activeTile = MARIO_BOARD_TILES[currentPlayer.pos] ?? MARIO_BOARD_TILES[0];
  const p0Tile = MARIO_BOARD_TILES[players[0].pos] ?? MARIO_BOARD_TILES[0];
  const p1Tile = MARIO_BOARD_TILES[players[1].pos] ?? MARIO_BOARD_TILES[0];

  return (
    <section
      className={`mbg-shell${boardTheme === "classic" ? " mbg-shell--classic" : ""}`}
      dir="rtl"
      aria-label="تحدي معرض أدهم اللوحي"
      data-stage="mario-board-game"
      data-board-theme={boardTheme}
    >
      <header className="mbg-topbar">
        <div className="mbg-topbar__group">
          <button type="button" className="mbg-btn" onClick={onBack}>
            ← قصة ماريو
          </button>
          <h1 className="mbg-title-line">
            اللعبة اللوحية <small>THE BOARD GAME</small>
          </h1>
        </div>

        <div className="mbg-topbar__group">
          <div className="mbg-segmented" role="group" aria-label="تصميم اللوحة">
            <button
              type="button"
              className={`mbg-seg-btn${boardTheme === "gallery" ? " mbg-seg-btn--active" : ""}`}
              aria-pressed={boardTheme === "gallery"}
              onClick={() => { setBoardTheme("gallery"); setImageFailed(false); }}
            >
              معرض أدهم
            </button>
            <button
              type="button"
              className={`mbg-seg-btn${boardTheme === "classic" ? " mbg-seg-btn--active" : ""}`}
              aria-pressed={boardTheme === "classic"}
              onClick={() => { setBoardTheme("classic"); setImageFailed(false); }}
            >
              كلاسيك
            </button>
          </div>
          <div className="mbg-segmented" role="group" aria-label="وضع اللعب">
            <button
              type="button"
              className={`mbg-seg-btn${mode === "vs-mario" ? " mbg-seg-btn--active" : ""}`}
              aria-pressed={mode === "vs-mario"}
              onClick={() => resetGame("vs-mario")}
            >
              ضد ماريو
            </button>
            <button
              type="button"
              className={`mbg-seg-btn${mode === "two-player" ? " mbg-seg-btn--active" : ""}`}
              aria-pressed={mode === "two-player"}
              onClick={() => resetGame("two-player")}
            >
              لاعبان
            </button>
          </div>
          <button
            type="button"
            className="mbg-btn"
            aria-pressed={soundEnabled}
            onClick={() => setSoundEnabled((prev) => !prev)}
          >
            {soundEnabled ? "♪ الصوت" : "♪ صامت"}
          </button>
        </div>
      </header>

      <div className="mbg-layout">
        <div className="mbg-board-frame">
          {imageFailed ? (
            <div className="mbg-fallback" role="img" aria-label="ADHAM'S INVENTION GALLERY THE BOARD GAME">
              <strong>ADHAM&apos;S INVENTION GALLERY</strong>
              <small>START → FINISH · +1 · +5 · -3</small>
            </div>
          ) : (
            <svg
              className="mbg-svg"
              viewBox="0 0 831 1248"
              role="img"
              aria-label={
                boardTheme === "gallery"
                  ? "لوحة معرض اختراعات أدهم اللوحية من START إلى FINISH"
                  : "لوحة لعبة ماريو اللوحية الكلاسيكية من START إلى FINISH"
              }
            >
              <image
                href={activeArtwork}
                x="0"
                y="0"
                width="831"
                height="1248"
                preserveAspectRatio="xMidYMid meet"
                onError={() => setImageFailed(true)}
              />

              {/* Subtle pulsing highlight ring on the active player's current square */}
              <rect
                className="mbg-tile-pulse"
                x={activeTile.x - 32}
                y={activeTile.y - 32}
                width="64"
                height="64"
                rx="12"
                fill="none"
                stroke={boardTheme === "gallery" ? "#67e8f9" : "#fef08a"}
                strokeWidth="4.5"
              />

              {/* Interactive hotspot on the floating ? mystery cube / block */}
              <g
                className="mbg-hotspot"
                role="button"
                tabIndex={0}
                aria-label="مربع علامة الاستفهام واختصار الطاقة السري"
                onClick={handleQuestionBlockClick}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleQuestionBlockClick();
                  }
                }}
              >
                <rect
                  x="373"
                  y="468"
                  width="74"
                  height="74"
                  rx="12"
                  fill="transparent"
                  stroke={boardTheme === "gallery" ? "#e879f9" : "#fde047"}
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  opacity="0.72"
                />
              </g>

              {/* Dashed guide linking the ? cube tile to the upper trophy / cloud tile */}
              <line
                x1={MARIO_BOARD_TILES[VINE_BOTTOM_INDEX].x + 5}
                y1={MARIO_BOARD_TILES[VINE_BOTTOM_INDEX].y - 32}
                x2={MARIO_BOARD_TILES[VINE_TOP_INDEX].x}
                y2={MARIO_BOARD_TILES[VINE_TOP_INDEX].y + 32}
                stroke={boardTheme === "gallery" ? "#67e8f9" : "#fef08a"}
                strokeWidth="3"
                strokeDasharray="6 6"
                opacity="0.34"
                pointerEvents="none"
              />

              {/* Player 1: Adham (Super Dodo D token) */}
              <g
                className={`mbg-token${turn === 0 ? " mbg-token--active" : ""}`}
                transform={`translate(${p0Tile.x + (sameSquare ? -16 : 0)}, ${p0Tile.y + (sameSquare ? -8 : 0)})`}
                aria-label={`موقع أدهم: المربع ${players[0].pos}`}
              >
                <circle r="24" fill="#dc2626" stroke="#ffffff" strokeWidth="4.5" />
                <text
                  y="8"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="22"
                  fontWeight="900"
                  fontFamily="system-ui, sans-serif"
                >
                  D
                </text>
              </g>

              {/* Player 2: Mario or Second Player */}
              <g
                className={`mbg-token${turn === 1 ? " mbg-token--active" : ""}`}
                transform={`translate(${p1Tile.x + (sameSquare ? 16 : 0)}, ${p1Tile.y + (sameSquare ? 10 : 0)})`}
                aria-label={`موقع ${players[1].name}: المربع ${players[1].pos}`}
              >
                <circle r="24" fill="#0284c7" stroke="#fef08a" strokeWidth="4.5" />
                <text
                  y="8"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="21"
                  fontWeight="900"
                  fontFamily="system-ui, sans-serif"
                >
                  M
                </text>
              </g>
            </svg>
          )}

          {popup && (
            <div className="mbg-popup" role="status" aria-live="polite">
              {popup}
            </div>
          )}
        </div>

        <aside className="mbg-panel" aria-label="لوحة التحكم والنقاط">
          <p className="mbg-meta-line">
            <span>{boardTheme === "gallery" ? "الترس الذهبي +1" : "العملة +1"}</span>
            <span aria-hidden="true">·</span>
            <span>النجمة والكأس +5</span>
            <span aria-hidden="true">·</span>
            <span>الصدفة الحمراء -3</span>
            <span aria-hidden="true">·</span>
            <span>أفضل نتيجة {bestScore}</span>
          </p>

          <div className="mbg-players">
            {players.map((p) => (
              <div key={p.id} className={`mbg-player${turn === p.id && phase !== "GAME_OVER" ? " mbg-player--turn" : ""}`}>
                <div className="mbg-player__head">
                  <span>{p.name}</span>
                  <span className={`mbg-cap-mark ${p.id === 0 ? "mbg-cap-mark--adham" : "mbg-cap-mark--rival"}`}>
                    {p.badge}
                  </span>
                </div>
                <strong className="mbg-player__score">{p.score} نقطة</strong>
                <span className="mbg-player__sub">
                  مربع {p.pos}/{LAST_INDEX}
                  {p.shield ? " · درع نشط" : ""}
                </span>
              </div>
            ))}
          </div>

          <div className="mbg-dice-zone">
            <DieFace value={dieValue} rolling={rolling} />
            <div className="mbg-turn-block">
              <p className="mbg-turn-title">
                {phase === "GAME_OVER"
                  ? "انتهت الجولة"
                  : mode === "vs-mario" && turn === 1
                    ? "دور ماريو الآن..."
                    : `دور ${currentPlayer.name}`}
              </p>
              <p className="mbg-turn-log" aria-live="polite">
                {lastLog}
              </p>
            </div>
          </div>

          <div className="mbg-actions">
            <button
              type="button"
              className="mbg-btn mbg-btn--primary"
              disabled={phase !== "PLAYING" || rolling || !isHumanTurn}
              onClick={() => performRoll(turn)}
            >
              {rolling ? "النرد يتدحرج..." : `ارمِ النرد (${currentPlayer.name})`}
            </button>

            <div className="mbg-secondary-row">
              <button
                type="button"
                className="mbg-btn mbg-btn--duel"
                disabled={phase !== "PLAYING" || rolling}
                onClick={startManualDuel}
              >
                مبارزة DUEL
              </button>
              <button type="button" className="mbg-btn" onClick={() => resetGame(mode)}>
                إعادة الجولة
              </button>
            </div>
          </div>

          <div className="mbg-rules">
            <div>
              <strong>قاعدة المبارزة (DUEL):</strong> عند التقاء اللاعبين في نفس المربع أو بدء مبارزة مباشرة، ارميا النرد؛ صاحب الرقم الأقل يرجع للخلف مساحتين.
            </div>
            <div>
              <strong>
                {boardTheme === "gallery" ? "مكعب (?) وشعاع الطاقة:" : "مربع السحابة و (?):"}
              </strong>{" "}
              {boardTheme === "gallery"
                ? "الوقوف أسفل مكعب علامة الاستفهام يصعد بك بشعاع الطاقة إلى الكأس الذهبي (+5) ويمنحك درعًا ضد الصدفة الحمراء."
                : "الوقوف أسفل مربع علامة الاستفهام يصعد بك على ساق النبات إلى السحابة (+5) ويمنحك درعًا ضد الصدفة الحمراء."}
            </div>
          </div>
        </aside>
      </div>

      {phase === "DUEL" && duel && (
        <div className="mbg-modal-backdrop" role="dialog" aria-modal="true" aria-label="جولة مبارزة">
          <div className="mbg-modal">
            <h2>DUEL · مبارزة بالنرد</h2>
            <p>{duel.reason}</p>
            <p>صاحب الرقم الأقل يرجع للخلف مساحتين.</p>

            <div className="mbg-duel-dice">
              <div className="mbg-duel-side">
                <span>{players[0].name}</span>
                <DieFace value={duel.p0Die ?? 1} />
              </div>
              <span className="mbg-duel-vs">VS</span>
              <div className="mbg-duel-side">
                <span>{players[1].name}</span>
                <DieFace value={duel.p1Die ?? 1} />
              </div>
            </div>

            {duel.resultText && <p role="status">{duel.resultText}</p>}

            {!duel.rolled || duel.loser === null ? (
              <button type="button" className="mbg-btn mbg-btn--primary" onClick={rollDuel}>
                {duel.rolled ? "أعد رمي النرد للحسم" : "ارمِ نرد المبارزة"}
              </button>
            ) : (
              <button type="button" className="mbg-btn mbg-btn--primary" onClick={closeDuel}>
                تطبيق النتيجة والمتابعة
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "GAME_OVER" && winner !== null && (
        <div className="mbg-modal-backdrop" role="dialog" aria-modal="true" aria-label="نهاية اللعبة اللوحية">
          <div className="mbg-modal">
            <h2>{winner === "draw" ? "تعادل رائع" : `فاز ${players[winner].name}`}</h2>
            <p>وصلت إلى خط FINISH! تم احتساب مكافأة الوصول (+{FINISH_BONUS}) مع نقاط التروس والنجوم والكأس والأصداف.</p>
            <div className="mbg-summary-grid">
              {players.map((p) => (
                <div key={p.id} className="mbg-summary-box">
                  <strong>{p.score}</strong>
                  <span>
                    {p.name} · {boardTheme === "gallery" ? "تروس" : "عملات"} {p.coins} · نجوم/كأس {p.stars} · صدفات {p.shells}
                  </span>
                </div>
              ))}
            </div>
            <button type="button" className="mbg-btn mbg-btn--primary" onClick={() => resetGame(mode)}>
              العب مرة أخرى
            </button>
            <button type="button" className="mbg-btn" onClick={onBack}>
              العودة لقصة ماريو
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
