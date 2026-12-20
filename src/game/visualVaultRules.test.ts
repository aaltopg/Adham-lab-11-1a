import { describe, expect, it } from "vitest";
import {
  buildVaultSequenceRibbon,
  calculateMatchScore,
  calculateVaultStars,
  countMatches,
  createVaultDeck,
  findUnmatchedPair,
  VAULT_LEVELS,
} from "./visualVaultRules";

describe("visualVaultRules", () => {
  it("builds exact paired decks for every level", () => {
    for (const cfg of VAULT_LEVELS) {
      const deck = createVaultDeck(cfg.level, 11);
      expect(deck).toHaveLength(cfg.pairs * 2);
      const counts = new Map<string, number>();
      for (const card of deck) counts.set(card.symbol, (counts.get(card.symbol) ?? 0) + 1);
      for (const count of counts.values()) expect(count).toBe(2);
    }
  });

  it("finds unmatched pairs for scanner hints", () => {
    const deck = createVaultDeck(4, 11);
    const pair = findUnmatchedPair(deck);
    expect(pair).not.toBeNull();
    expect(deck[pair![0]].symbol).toBe(deck[pair![1]].symbol);

    const allMatched = deck.map((c) => ({ ...c, matched: true }));
    expect(findUnmatchedPair(allMatched)).toBeNull();
    expect(countMatches(allMatched)).toBe(8);
  });

  it("scales combo score with a cap and computes star ratings", () => {
    expect(calculateMatchScore(1)).toBe(100);
    expect(calculateMatchScore(3)).toBe(300);
    expect(calculateMatchScore(9)).toBe(500);
    expect(calculateVaultStars(1, 8)).toBe(3);
    expect(calculateVaultStars(5, 8)).toBe(2);
    expect(calculateVaultStars(12, 8)).toBe(1);
    expect(buildVaultSequenceRibbon(4)).toHaveLength(6);
  });
});
