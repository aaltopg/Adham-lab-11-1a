export type Direction = "N" | "E" | "S" | "W";
export type CircuitTile = { kind: "elbow" | "straight"; rotation: 0 | 90 | 180 | 270 };

const BASE_CONNECTORS: Record<CircuitTile["kind"], readonly Direction[]> = {
  elbow: ["N", "E"],
  straight: ["N", "S"],
};

const CLOCKWISE: Record<Direction, Direction> = { N: "E", E: "S", S: "W", W: "N" };
const OPPOSITE: Record<Direction, Direction> = { N: "S", E: "W", S: "N", W: "E" };

export function connectorsFor(tile: CircuitTile): Direction[] {
  const turns = tile.rotation / 90;
  return BASE_CONNECTORS[tile.kind].map(direction => {
    let result = direction;
    for (let i = 0; i < turns; i++) result = CLOCKWISE[result];
    return result;
  });
}

export function rotateCircuitTile(tile: CircuitTile): CircuitTile {
  return { ...tile, rotation: ((tile.rotation + 90) % 360) as CircuitTile["rotation"] };
}

export function isCircuitSolved(tiles: readonly CircuitTile[]): boolean {
  if (tiles.length !== 4) return false;
  const connectors = tiles.map(connectorsFor);
  const visited = new Set<number>([0]);
  const queue = [0];

  // The source feeds the west side of the upper-left tile.
  if (!connectors[0].includes("W")) return false;

  while (queue.length) {
    const current = queue.shift()!;
    if (current === 3 && connectors[current].includes("E")) return true;
    const row = Math.floor(current / 2);
    const col = current % 2;
    const candidates: Array<{ direction: Direction; index: number }> = [
      { direction: "N", index: current - 2 },
      { direction: "E", index: current + 1 },
      { direction: "S", index: current + 2 },
      { direction: "W", index: current - 1 },
    ];
    for (const candidate of candidates) {
      const inBounds = candidate.index >= 0 && candidate.index < 4
        && (candidate.direction !== "E" || col === 0)
        && (candidate.direction !== "W" || col === 1)
        && (candidate.direction !== "N" || row === 1)
        && (candidate.direction !== "S" || row === 0);
      if (!inBounds || visited.has(candidate.index)) continue;
      if (connectors[current].includes(candidate.direction)
        && connectors[candidate.index].includes(OPPOSITE[candidate.direction])) {
        visited.add(candidate.index);
        queue.push(candidate.index);
      }
    }
  }
  return false;
}

export const INITIAL_CIRCUIT: readonly CircuitTile[] = [
  { kind: "elbow", rotation: 0 },
  { kind: "straight", rotation: 90 },
  { kind: "elbow", rotation: 180 },
  { kind: "straight", rotation: 0 },
];
