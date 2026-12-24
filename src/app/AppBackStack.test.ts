import { describe, expect, it } from "vitest";
import { AppBackStack, type AppNavigationRoute } from "./AppBackStack";

type TestScreen = "intro" | "playground" | "maze-game";
type TestStage = "start" | "birthday" | "menu";
const home: AppNavigationRoute<TestScreen, TestStage> = { screen: "intro", welcomeStage: "start" };

describe("app Android back stack", () => {
  it("walks backward through game, playground, menu, then stays at the start page", () => {
    const stack = new AppBackStack<TestScreen, TestStage>(home);
    const menu = { screen: "intro", welcomeStage: "menu" } as const;
    const playground = { screen: "playground", welcomeStage: "menu" } as const;
    const maze = { screen: "maze-game", welcomeStage: "menu" } as const;

    stack.transition(menu);
    stack.transition(playground);
    stack.transition(maze);

    expect(stack.back(home)).toEqual(playground);
    expect(stack.back(home)).toEqual(menu);
    expect(stack.back(home)).toEqual(home);
    expect(stack.back(home)).toBeNull();
  });

  it("treats the birthday animation as transient and returns directly to the start page", () => {
    const stack = new AppBackStack<TestScreen, TestStage>(home);
    const birthday = { screen: "intro", welcomeStage: "birthday" } as const;
    const menu = { screen: "intro", welcomeStage: "menu" } as const;

    stack.transition(birthday);
    expect(stack.back(home)).toEqual(home);
    stack.transition(birthday);
    stack.transition(menu);
    expect(stack.back(home)).toEqual(home);
    expect(stack.back(home)).toBeNull();
  });

  it("resets its route history when returning to the main menu", () => {
    const stack = new AppBackStack<TestScreen, TestStage>(home);
    const menu = { screen: "intro", welcomeStage: "menu" } as const;
    const playground = { screen: "playground", welcomeStage: "menu" } as const;

    stack.transition(menu);
    stack.transition(playground);
    stack.reset(menu);

    expect(stack.back(home)).toEqual(home);
    expect(stack.back(home)).toBeNull();
  });
});
