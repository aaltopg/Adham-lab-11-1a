import type { AdventureScreen } from "../storage/progress";

type CheckpointCompletionState = { screen: AdventureScreen; completed?: boolean };

export function canOpenFamilyMessage(checkpoint: CheckpointCompletionState | null): boolean {
  return checkpoint?.screen === "ending" && checkpoint.completed === true;
}

export function shouldClearAdventureCheckpointForPortal(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index <= 2;
}
