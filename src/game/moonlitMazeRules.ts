export const MOONLIT_MAZE_COLUMNS = 15;
export const MOONLIT_MAZE_ROWS = 19;
export const MOONLIT_MAZE_SEED = 0x11a11;

export type MazeCell = 0 | 1;
export type MazePoint = { col: number; row: number };
export type MazeDirection = "up" | "down" | "left" | "right";
export type MoonlitMaze = {
  cells: MazeCell[][];
  columns: number;
  rows: number;
  start: MazePoint;
  entrance: MazePoint;
  exit: MazePoint;
};

const DIRECTIONS = [
  { col: 0, row: -2 },
  { col: 2, row: 0 },
  { col: 0, row: 2 },
  { col: -2, row: 0 },
] as const;

const STEP_OFFSETS: Record<MazeDirection, MazePoint> = {
  up: { col: 0, row: -1 },
  down: { col: 0, row: 1 },
  left: { col: -1, row: 0 },
  right: { col: 1, row: 0 },
};

export function createMoonlitMaze(seed = MOONLIT_MAZE_SEED): MoonlitMaze {
  const columns = MOONLIT_MAZE_COLUMNS;
  const rows = MOONLIT_MAZE_ROWS;
  const cells = Array.from({ length: rows }, () => Array<MazeCell>(columns).fill(1));
  const start = { col: 1, row: rows - 2 };
  const entrance = { col: start.col, row: rows - 1 };
  const exit = { col: columns - 2, row: 0 };
  let randomState = (seed >>> 0) || 0x9e3779b9;

  const random = () => {
    randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    return randomState / 0x100000000;
  };

  const stack: MazePoint[] = [{ ...start }];
  cells[start.row][start.col] = 0;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = DIRECTIONS
      .map((direction) => ({ col: current.col + direction.col, row: current.row + direction.row }))
      .filter((point) => point.col > 0 && point.col < columns - 1
        && point.row > 0 && point.row < rows - 1
        && cells[point.row][point.col] === 1);

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    const next = neighbors[Math.floor(random() * neighbors.length)];
    cells[(current.row + next.row) / 2][(current.col + next.col) / 2] = 0;
    cells[next.row][next.col] = 0;
    stack.push(next);
  }

  cells[entrance.row][entrance.col] = 0;
  cells[exit.row][exit.col] = 0;

  return { cells, columns, rows, start, entrance, exit };
}

export function isMazeCellOpen(maze: MoonlitMaze, point: MazePoint): boolean {
  return Number.isInteger(point.col) && Number.isInteger(point.row)
    && point.col >= 0 && point.col < maze.columns
    && point.row >= 0 && point.row < maze.rows
    && maze.cells[point.row]?.[point.col] === 0;
}

export function getMazeNextPosition(
  maze: MoonlitMaze,
  current: MazePoint,
  direction: MazeDirection,
): MazePoint | null {
  const offset = STEP_OFFSETS[direction];
  const next = { col: current.col + offset.col, row: current.row + offset.row };
  return isMazeCellOpen(maze, next) ? next : null;
}

export function isMoonlitMazeExitReached(position: MazePoint, exit: MazePoint): boolean {
  return position.col === exit.col && position.row === exit.row;
}
