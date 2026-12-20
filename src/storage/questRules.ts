export type DailyQuestId = "studio" | "logic" | "garage";

export type DailyQuest = {
  id: DailyQuestId;
  title: string;
  description: string;
  rewardShards: number;
  completed: boolean;
  claimed: boolean;
};

export type DailyQuestState = {
  date: string;
  shardBalance: number;
  quests: DailyQuest[];
};

export type PlayerTitle =
  | "مستكشف مبتدئ"
  | "مهندس المعمل"
  | "فنان الألوان"
  | "حكيم الوادي"
  | "صانع الأساطير";

export type PlayerTitleStats = {
  drawnCount: number;
  garageKnown: number;
  completedStory: boolean;
};

const QUEST_DEFINITIONS: ReadonlyArray<Omit<DailyQuest, "completed" | "claimed">> = [
  { id: "studio", title: "إبداع في الاستوديو", description: "أنجز نشاطًا إبداعيًا في استوديو الألوان.", rewardShards: 2 },
  { id: "logic", title: "تركيز فائق", description: "حل لغزًا في نواة المنطق.", rewardShards: 3 },
  { id: "garage", title: "خبير الميكانيكا", description: "أكمل نشاطًا في جراج المعمل.", rewardShards: 2 },
];

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createDailyQuestState(date: string, shardBalance = 0): DailyQuestState {
  return {
    date,
    shardBalance: Number.isSafeInteger(shardBalance) && shardBalance >= 0 ? shardBalance : 0,
    quests: QUEST_DEFINITIONS.map(quest => ({ ...quest, completed: false, claimed: false })),
  };
}

export function isDailyQuestState(value: unknown): value is DailyQuestState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const state = value as Record<string, unknown>;
  if (typeof state.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(state.date)) return false;
  const quests = state.quests;
  if (!Number.isSafeInteger(state.shardBalance) || (state.shardBalance as number) < 0 || !Array.isArray(quests)) return false;
  if (quests.length !== QUEST_DEFINITIONS.length) return false;
  return QUEST_DEFINITIONS.every(definition => {
    const quest = quests.find((item: unknown) => !!item && typeof item === "object" && (item as Record<string, unknown>).id === definition.id) as Record<string, unknown> | undefined;
    return !!quest
      && quest.title === definition.title
      && quest.description === definition.description
      && quest.rewardShards === definition.rewardShards
      && typeof quest.completed === "boolean"
      && typeof quest.claimed === "boolean"
      && (!quest.claimed || quest.completed);
  });
}

export function completeQuestInState(state: DailyQuestState, id: DailyQuestId): DailyQuestState {
  return { ...state, quests: state.quests.map(quest => quest.id === id ? { ...quest, completed: true } : quest) };
}

export function claimQuestRewardInState(state: DailyQuestState, id: DailyQuestId): { state: DailyQuestState; awarded: number } {
  const quest = state.quests.find(item => item.id === id);
  if (!quest || !quest.completed || quest.claimed) return { state, awarded: 0 };
  const awarded = quest.rewardShards;
  return {
    awarded,
    state: {
      ...state,
      shardBalance: state.shardBalance + awarded,
      quests: state.quests.map(item => item.id === id ? { ...item, claimed: true } : item),
    },
  };
}

export function calculatePlayerTitle(stats: PlayerTitleStats): PlayerTitle {
  if (stats.completedStory && stats.drawnCount >= 5 && stats.garageKnown >= 5) return "صانع الأساطير";
  if (stats.garageKnown >= 4) return "مهندس المعمل";
  if (stats.drawnCount >= 4) return "فنان الألوان";
  if (stats.completedStory) return "حكيم الوادي";
  return "مستكشف مبتدئ";
}
