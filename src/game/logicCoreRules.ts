import type { Direction } from "./circuitRules";

export type LogicTileKind = "elbow" | "straight" | "tee" | "cross";
export type LogicRotation = 0 | 90 | 180 | 270;

export type LogicTile = {
  kind: LogicTileKind;
  rotation: LogicRotation;
  solutionRotation: LogicRotation;
};

export type LogicChamberConfig = {
  id: number;
  size: number;
  entryIndex: number;
  entrySide: Direction;
  exitIndex: number;
  exitSide: Direction;
  ar: string;
  en: string;
  tiles: readonly LogicTile[];
};

export const LOGIC_STORAGE_KEY = "adham-logic-core-cleared";

const BASE_PORTS: Record<LogicTileKind, readonly Direction[]> = {
  elbow: ["N", "E"],
  straight: ["N", "S"],
  tee: ["N", "E", "S"],
  cross: ["N", "E", "S", "W"],
};

const CW: Record<Direction, Direction> = { N: "E", E: "S", S: "W", W: "N" };
const OPP: Record<Direction, Direction> = { N: "S", E: "W", S: "N", W: "E" };

export function portsForTile(tile: Pick<LogicTile, "kind" | "rotation">): Direction[] {
  const turns = ((tile.rotation / 90) % 4 + 4) % 4;
  return BASE_PORTS[tile.kind].map((dir) => {
    let cur = dir;
    for (let i = 0; i < turns; i += 1) cur = CW[cur];
    return cur;
  });
}

export function rotateLogicTile(tile: LogicTile): LogicTile {
  return {
    ...tile,
    rotation: ((tile.rotation + 90) % 360) as LogicRotation,
  };
}

function makeTile(kind: LogicTileKind, rotation: LogicRotation, solutionRotation: LogicRotation): LogicTile {
  return { kind, rotation, solutionRotation };
}

/**
 * Each chamber has a verified continuous path from entryIndex/entrySide
 * to exitIndex/exitSide when tiles match solutionRotation.
 */
export const LOGIC_CHAMBERS: readonly LogicChamberConfig[] = [
  {
    id: 1,
    size: 2,
    entryIndex: 0,
    entrySide: "W",
    exitIndex: 3,
    exitSide: "E",
    ar: "الغرفة 01 · رابط الطاقة",
    en: "CHAMBER 01 · REACTOR LINK",
    // Path: (0,0) W->S -> (1,0) N->E -> (1,1) W->E
    // Tile 0 (elbow): solution 180 => S,W
    // Tile 1 (straight): decoy/helper solution 90 => E,W
    // Tile 2 (elbow): solution 0 => N,E
    // Tile 3 (straight): solution 90 => E,W
    tiles: [
      makeTile("elbow", 0, 180),
      makeTile("elbow", 90, 90),
      makeTile("elbow", 180, 0),
      makeTile("straight", 0, 90),
    ],
  },
  {
    id: 2,
    size: 3,
    entryIndex: 0,
    entrySide: "W",
    exitIndex: 8,
    exitSide: "E",
    ar: "الغرفة 02 · مصفوفة الترحيل",
    en: "CHAMBER 02 · RELAY MATRIX",
    // 3x3 snake path:
    // 0(W,E)=straight 90 | 1(W,S)=elbow 180 | 2(S,W)=elbow 180
    // 3(N,E)=elbow 0     | 4(N,S)=straight 0 | 5(N,S)=straight 0
    // 6(E,W)=straight 90 | 7(W,E)=straight 90 | 8(W,E)=straight 90
    // Let's trace clearly:
    // 0(W,E) -> 1(W,S) -> 4(N,E) -> 5(W,S) -> 8(N,E)
    // Verification:
    //   0: straight rot 90 => E,W (enters W, exits E -> 1)
    //   1: elbow rot 180 => S,W (enters W, exits S -> 4)
    //   4: elbow rot 0 => N,E (enters N, exits E -> 5)
    //   5: elbow rot 180 => S,W (enters W, exits S -> 8)
    //   8: elbow rot 0 => N,E (enters N, exits E -> OUT)
    tiles: [
      makeTile("straight", 0, 90),
      makeTile("elbow", 90, 180),
      makeTile("elbow", 0, 90),
      makeTile("elbow", 270, 0),
      makeTile("elbow", 180, 0),
      makeTile("elbow", 0, 180),
      makeTile("straight", 90, 90),
      makeTile("tee", 0, 270),
      makeTile("elbow", 90, 0),
    ],
  },
  {
    id: 3,
    size: 3,
    entryIndex: 3,
    entrySide: "W",
    exitIndex: 5,
    exitSide: "E",
    ar: "الغرفة 03 · النواة المزدوجة",
    en: "CHAMBER 03 · TWIN CORE",
    // Path: 3(W,N) -> 0(S,E) -> 1(W,E,S) -> 4(N,E,S,W) -> 7(N,E) -> 8(W,N) -> 5(S,E)
    // Check:
    //   3: elbow rot 270 => W,N (enters W, exits N -> 0)
    //   0: elbow rot 90 => E,S (enters S, exits E -> 1)
    //   1: tee rot 90 => E,S,W (enters W, exits S -> 4)
    //   4: cross rot 0 => N,E,S,W (enters N, exits E -> 5!)
    //   5: straight rot 90 => E,W (enters W, exits E -> OUT)
    tiles: [
      makeTile("elbow", 180, 90),
      makeTile("tee", 270, 90),
      makeTile("elbow", 0, 180),
      makeTile("elbow", 90, 270),
      makeTile("cross", 0, 0),
      makeTile("straight", 0, 90),
      makeTile("elbow", 90, 0),
      makeTile("straight", 0, 90),
      makeTile("elbow", 180, 270),
    ],
  },
  {
    id: 4,
    size: 4,
    entryIndex: 0,
    entrySide: "W",
    exitIndex: 15,
    exitSide: "E",
    ar: "الغرفة 04 · قلب المفاعل",
    en: "CHAMBER 04 · MASTER REACTOR",
    // 4x4 winding path:
    // 0(W,E) -> 1(W,S) -> 5(N,E) -> 6(W,S) -> 10(N,S) -> 14(N,E) -> 15(W,E)
    //   0: straight 90 (E,W)
    //   1: elbow 180 (S,W)
    //   5: elbow 0 (N,E)
    //   6: elbow 180 (S,W)
    //  10: tee 0 (N,E,S)
    //  14: elbow 0 (N,E)
    //  15: straight 90 (E,W)
    tiles: [
      makeTile("straight", 0, 90),
      makeTile("elbow", 0, 180),
      makeTile("elbow", 90, 90),
      makeTile("elbow", 180, 180),
      makeTile("elbow", 270, 0),
      makeTile("elbow", 90, 0),
      makeTile("elbow", 270, 180),
      makeTile("straight", 90, 0),
      makeTile("straight", 0, 0),
      makeTile("elbow", 0, 90),
      makeTile("tee", 90, 0),
      makeTile("elbow", 180, 270),
      makeTile("elbow", 90, 0),
      makeTile("straight", 0, 90),
      makeTile("elbow", 180, 0),
      makeTile("straight", 0, 90),
    ],
  },
] as const;

export function getLogicChamber(chamberId: number): LogicChamberConfig {
  return LOGIC_CHAMBERS.find((entry) => entry.id === chamberId) ?? LOGIC_CHAMBERS[0];
}

export function getEnergizedTiles(
  chamber: LogicChamberConfig,
  tiles: readonly Pick<LogicTile, "kind" | "rotation">[],
): Set<number> {
  const { size, entryIndex, entrySide } = chamber;
  if (tiles.length !== size * size) return new Set();
  const ports = tiles.map(portsForTile);
  if (!ports[entryIndex].includes(entrySide)) return new Set();

  const energized = new Set<number>([entryIndex]);
  const queue: number[] = [entryIndex];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const row = Math.floor(current / size);
    const col = current % size;

    const neighbors: Array<{ dir: Direction; next: number; valid: boolean }> = [
      { dir: "N", next: current - size, valid: row > 0 },
      { dir: "S", next: current + size, valid: row < size - 1 },
      { dir: "W", next: current - 1, valid: col > 0 },
      { dir: "E", next: current + 1, valid: col < size - 1 },
    ];

    for (const { dir, next, valid } of neighbors) {
      if (!valid || energized.has(next)) continue;
      if (ports[current].includes(dir) && ports[next].includes(OPP[dir])) {
        energized.add(next);
        queue.push(next);
      }
    }
  }

  return energized;
}

export function isChamberSolved(
  chamber: LogicChamberConfig,
  tiles: readonly Pick<LogicTile, "kind" | "rotation">[],
): boolean {
  const energized = getEnergizedTiles(chamber, tiles);
  if (!energized.has(chamber.exitIndex)) return false;
  return portsForTile(tiles[chamber.exitIndex]).includes(chamber.exitSide);
}

export function getSolutionPath(chamber: LogicChamberConfig): number[] {
  const { size, entryIndex, entrySide, exitIndex, exitSide, tiles } = chamber;
  const solvedTiles = tiles.map((tile) => ({ kind: tile.kind, rotation: tile.solutionRotation }));
  if (solvedTiles.length !== size * size) return [];
  const ports = solvedTiles.map(portsForTile);
  if (!ports[entryIndex].includes(entrySide) || !ports[exitIndex].includes(exitSide)) return [];

  const visited = new Set<number>([entryIndex]);
  const parent = new Map<number, number>();
  const queue: number[] = [entryIndex];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === exitIndex) {
      const path: number[] = [];
      let cursor: number | undefined = exitIndex;
      while (cursor !== undefined) {
        path.push(cursor);
        cursor = parent.get(cursor);
      }
      return path.reverse();
    }

    const row = Math.floor(current / size);
    const col = current % size;
    const neighbors: Array<{ dir: Direction; next: number; valid: boolean }> = [
      { dir: "N", next: current - size, valid: row > 0 },
      { dir: "S", next: current + size, valid: row < size - 1 },
      { dir: "W", next: current - 1, valid: col > 0 },
      { dir: "E", next: current + 1, valid: col < size - 1 },
    ];

    for (const { dir, next, valid } of neighbors) {
      if (!valid || visited.has(next)) continue;
      if (ports[current].includes(dir) && ports[next].includes(OPP[dir])) {
        visited.add(next);
        parent.set(next, current);
        queue.push(next);
      }
    }
  }

  return [];
}

function samePortSet(a: Pick<LogicTile, "kind" | "rotation">, b: Pick<LogicTile, "kind" | "rotation">): boolean {
  return portsForTile(a).sort().join(",") === portsForTile(b).sort().join(",");
}

export function getHintTileIndex(tiles: readonly LogicTile[], chamber?: LogicChamberConfig): number | null {
  if (chamber) {
    if (isChamberSolved(chamber, tiles)) return null;
    const path = getSolutionPath(chamber);
    for (const index of path) {
      const tile = tiles[index];
      if (!tile || tile.kind === "cross") continue;
      if (!samePortSet(tile, { kind: tile.kind, rotation: tile.solutionRotation })) return index;
    }
    return null;
  }

  for (let i = 0; i < tiles.length; i += 1) {
    const tile = tiles[i];
    if (tile.kind === "cross") continue;
    if (!samePortSet(tile, { kind: tile.kind, rotation: tile.solutionRotation })) return i;
  }
  return null;
}

export function loadClearedChambers(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(LOGIC_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return Array.from(new Set(raw.filter((v): v is number => Number.isInteger(v) && v >= 1 && v <= LOGIC_CHAMBERS.length))).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function saveClearedChambers(cleared: readonly number[]): void {
  try {
    const unique = Array.from(new Set(cleared)).sort((a, b) => a - b);
    localStorage.setItem(LOGIC_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    /* Progress remains playable without storage. */
  }
}
