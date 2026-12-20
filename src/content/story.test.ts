import { describe, expect, it } from "vitest";
import { ADHAM_MVP_STORY, StoryEngine, validateStoryDefinition, type StoryDefinition } from "./story";

const branchingStory: StoryDefinition = {
  id: "engine-smoke-test",
  startNodeId: "opening",
  nodes: {
    opening: {
      id: "opening",
      sceneId: "comic-panel-01",
      title: "Opening",
      dialogue: "The adventure begins.",
      nextNodeId: "choice",
    },
    choice: {
      id: "choice",
      sceneId: "comic-panel-02",
      title: "Choose a route",
      dialogue: "Which route should we explore?",
      choices: [
        { id: "left", label: "Left route", nextNodeId: "left-branch" },
        { id: "right", label: "Right route", nextNodeId: "right-branch" },
      ],
    },
    "left-branch": {
      id: "left-branch",
      sceneId: "comic-panel-03a",
      title: "Left route",
      dialogue: "A short branch.",
      nextNodeId: "shared-ending",
    },
    "right-branch": {
      id: "right-branch",
      sceneId: "comic-panel-03b",
      title: "Right route",
      dialogue: "Another short branch.",
      nextNodeId: "shared-ending",
    },
    "shared-ending": {
      id: "shared-ending",
      sceneId: "comic-panel-04",
      title: "Shared ending",
      dialogue: "Both routes meet here.",
    },
  },
};

describe("StoryEngine", () => {
  it("advances through linear nodes", () => {
    const engine = new StoryEngine(branchingStory);
    expect(engine.getCurrentNodeId()).toBe("opening");
    expect(engine.advance()).toBe(true);
    expect(engine.getCurrentNodeId()).toBe("choice");
  });

  it("supports branching choices that converge on one shared node", () => {
    const left = new StoryEngine(branchingStory);
    left.advance();
    expect(left.choose("left")).toBe(true);
    expect(left.getCurrentNodeId()).toBe("left-branch");
    left.advance();
    expect(left.getCurrentNodeId()).toBe("shared-ending");
    expect(left.isEnding()).toBe(true);

    const right = new StoryEngine(branchingStory);
    right.advance();
    expect(right.choose("right")).toBe(true);
    right.advance();
    expect(right.getCurrentNodeId()).toBe("shared-ending");
  });

  it("rejects unknown choices and stops at endings", () => {
    const engine = new StoryEngine(branchingStory);
    engine.advance();
    expect(engine.choose("not-a-choice")).toBe(false);
    engine.choose("left");
    engine.advance();
    expect(engine.advance()).toBe(false);
  });

  it("reports broken node references before the story can run", () => {
    const invalid = {
      id: "broken",
      startNodeId: "start",
      nodes: {
        start: {
          id: "start",
          sceneId: "scene",
          title: "Start",
          dialogue: "Hello",
          nextNodeId: "missing",
        },
      },
    };
    expect(validateStoryDefinition(invalid)).toContain('Node "start" points to missing node "missing".');
    expect(() => new StoryEngine(invalid as StoryDefinition)).toThrow("Invalid story definition");
  });
});

describe("ADHAM Browser MVP story", () => {
  it("is valid and sends both choices through distinct branches to gameplay", () => {
    expect(validateStoryDefinition(ADHAM_MVP_STORY)).toEqual([]);

    const curious = new StoryEngine(ADHAM_MVP_STORY);
    expect(curious.choose("curious")).toBe(true);
    expect(curious.getCurrentNodeId()).toBe("curiosity");
    curious.advance();
    expect(curious.getCurrentNodeId()).toBe("shared");
    curious.advance();
    expect(curious.getCurrentNode().sceneId).toBe("game");

    const brave = new StoryEngine(ADHAM_MVP_STORY);
    expect(brave.choose("brave")).toBe(true);
    expect(brave.getCurrentNodeId()).toBe("courage");
    brave.advance();
    expect(brave.getCurrentNodeId()).toBe("shared");
    brave.advance();
    expect(brave.getCurrentNode().sceneId).toBe("game");
  });
});
