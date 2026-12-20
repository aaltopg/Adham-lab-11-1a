import { describe, expect, it } from "vitest";
import {
  calculatePlayerTitle,
  claimQuestRewardInState,
  completeQuestInState,
  createDailyQuestState,
  getLocalDateKey,
  isDailyQuestState,
} from "./questRules";

describe("daily quest rules", () => {
  it("creates three uncompleted, unclaimed quests", () => {
    const state = createDailyQuestState("2026-12-19");
    expect(state.quests).toHaveLength(3);
    expect(state.quests.every(quest => !quest.completed && !quest.claimed)).toBe(true);
    expect(isDailyQuestState(state)).toBe(true);
  });

  it("completes a quest without paying the reward automatically", () => {
    const state = completeQuestInState(createDailyQuestState("2026-12-19"), "logic");
    expect(state.quests.find(quest => quest.id === "logic")).toMatchObject({ completed: true, claimed: false });
    expect(state.shardBalance).toBe(0);
  });

  it("pays a completed quest once and prevents duplicate claims", () => {
    const completed = completeQuestInState(createDailyQuestState("2026-12-19"), "logic");
    const first = claimQuestRewardInState(completed, "logic");
    const second = claimQuestRewardInState(first.state, "logic");
    expect(first.awarded).toBe(3);
    expect(first.state.shardBalance).toBe(3);
    expect(second.awarded).toBe(0);
    expect(second.state.shardBalance).toBe(3);
  });

  it("does not pay a quest before completion", () => {
    const result = claimQuestRewardInState(createDailyQuestState("2026-12-19"), "garage");
    expect(result.awarded).toBe(0);
    expect(result.state.shardBalance).toBe(0);
  });

  it("rejects malformed and impossible claimed states", () => {
    const state = createDailyQuestState("2026-12-19");
    expect(isDailyQuestState({ ...state, shardBalance: -1 })).toBe(false);
    expect(isDailyQuestState({ ...state, quests: [{ ...state.quests[0], claimed: true }] })).toBe(false);
  });

  it("uses local calendar dates with zero-padded month and day", () => {
    expect(getLocalDateKey(new Date(2026, 0, 5, 12))).toBe("2026-01-05");
  });
});

describe("player titles", () => {
  it("keeps the starter title until an achievement threshold is met", () => {
    expect(calculatePlayerTitle({ drawnCount: 0, garageKnown: 0, completedStory: false })).toBe("مستكشف مبتدئ");
  });

  it("awards titles from actual supplied stats", () => {
    expect(calculatePlayerTitle({ drawnCount: 4, garageKnown: 0, completedStory: false })).toBe("فنان الألوان");
    expect(calculatePlayerTitle({ drawnCount: 0, garageKnown: 4, completedStory: false })).toBe("مهندس المعمل");
    expect(calculatePlayerTitle({ drawnCount: 0, garageKnown: 0, completedStory: true })).toBe("حكيم الوادي");
    expect(calculatePlayerTitle({ drawnCount: 5, garageKnown: 5, completedStory: true })).toBe("صانع الأساطير");
  });
});
