import { describe, expect, it } from "vitest";
import {
  createMoonlitMaze,
  getMazeNextPosition,
  isMazeCellOpen,
  isMoonlitMazeExitReached,
  type MazeDirection,
} from "./moonlitMazeRules";

describe("moonlit garden maze rules", () => {
  it("creates the same child-friendly maze for the first stage seed", () => {
    const first = createMoonlitMaze();
    const second = createMoonlitMaze();

    expect(first.cells).toEqual(second.cells);
    expect(first.cells[first.entrance.row][first.entrance.col]).toBe(0);
    expect(first.cells[first.exit.row][first.exit.col]).toBe(0);
    expect(first.cells.flat()).toContain(1);
    expect(first.cells.flat()).toContain(0);
  });

  it("provides a route from the start to the golden exit", () => {
    const maze = createMoonlitMaze();
    const queue = [maze.start];
    const visited = new Set([`${maze.start.col},${maze.start.row}`]);
    const directions: MazeDirection[] = ["up", "right", "down", "left"];

    for (let index = 0; index < queue.length; index += 1) {
      const point = queue[index];
      for (const direction of directions) {
        const next = getMazeNextPosition(maze, point, direction);
        if (!next) continue;
        const key = `${next.col},${next.row}`;
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push(next);
      }
    }

    expect(visited.has(`${maze.exit.col},${maze.exit.row}`)).toBe(true);
  });

  it("allows only open neighboring cells and recognizes the exit", () => {
    const maze = createMoonlitMaze();
    const start = maze.start;

    expect(isMazeCellOpen(maze, start)).toBe(true);
    expect(getMazeNextPosition(maze, maze.entrance, "down")).toBeNull();
    expect(isMoonlitMazeExitReached(start, maze.exit)).toBe(false);
    expect(isMoonlitMazeExitReached(maze.exit, maze.exit)).toBe(true);

    const openNeighbor = (["up", "right", "down", "left"] as MazeDirection[])
      .map((direction) => getMazeNextPosition(maze, start, direction))
      .find((point) => point !== null);
    expect(openNeighbor).toBeDefined();
    expect(isMazeCellOpen(maze, openNeighbor!)).toBe(true);
  });
});
