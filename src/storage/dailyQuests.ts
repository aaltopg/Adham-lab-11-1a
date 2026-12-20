import { openDB } from "idb";
import {
  claimQuestRewardInState,
  completeQuestInState,
  createDailyQuestState,
  getLocalDateKey,
  isDailyQuestState,
  type DailyQuestId,
  type DailyQuestState,
} from "./questRules";

const DB_NAME = "adham-lab-11";
const STORE = "progress";
const QUEST_STATE_KEY = "daily-quests-v1";

async function getDatabase() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    },
  });
}

function stateForToday(stored: unknown, today: string): DailyQuestState {
  if (stored === undefined) return createDailyQuestState(today);
  if (!isDailyQuestState(stored)) {
    throw new TypeError("Stored daily quest data is invalid; refusing to overwrite it.");
  }
  return stored.date === today
    ? stored
    : createDailyQuestState(today, stored.shardBalance);
}

export async function loadDailyQuestState(now = new Date()): Promise<DailyQuestState> {
  const db = await getDatabase();
  const stored: unknown = await db.get(STORE, QUEST_STATE_KEY);
  return stateForToday(stored, getLocalDateKey(now));
}

async function updateToday(
  update: (state: DailyQuestState) => DailyQuestState,
  now = new Date(),
): Promise<DailyQuestState> {
  const db = await getDatabase();
  const transaction = db.transaction(STORE, "readwrite");
  try {
    const stored: unknown = await transaction.store.get(QUEST_STATE_KEY);
    const current = stateForToday(stored, getLocalDateKey(now));
    const next = update(current);
    await transaction.store.put(next, QUEST_STATE_KEY);
    await transaction.done;
    return next;
  } catch (error) {
    transaction.abort();
    throw error;
  }
}

export function completeDailyQuest(id: DailyQuestId, now = new Date()): Promise<DailyQuestState> {
  return updateToday(state => completeQuestInState(state, id), now);
}

export async function claimDailyQuestReward(
  id: DailyQuestId,
  now = new Date(),
): Promise<{ state: DailyQuestState; awarded: number }> {
  let awarded = 0;
  const state = await updateToday(current => {
    const result = claimQuestRewardInState(current, id);
    awarded = result.awarded;
    return result.state;
  }, now);
  return { state, awarded };
}
