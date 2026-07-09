import { describe, expect, it } from "vitest";

import {
  buildChoices,
  canUseMultipleChoice,
  type ChoiceCard,
  MIN_MC_OPTIONS,
} from "@/lib/study/choices";

// Deterministic shuffles for testing — no Math.random(). `identity` keeps input
// order; `reverse` returns a reversed copy. Both return a fresh array.
const identity = <T>(items: T[]): T[] => [...items];
const reverse = <T>(items: T[]): T[] => [...items].reverse();

const CARD: ChoiceCard = {
  translation: "house",
  synonym1: "home",
  synonym2: null,
};

// A deck translation pool with plenty of distinct distractors.
const POOL = ["house", "car", "tree", "book", "river", "home"];

describe("canUseMultipleChoice", () => {
  it("is false below the option threshold", () => {
    expect(canUseMultipleChoice(0)).toBe(false);
    expect(canUseMultipleChoice(3)).toBe(false);
  });

  it("is true at or above the option threshold", () => {
    expect(canUseMultipleChoice(MIN_MC_OPTIONS)).toBe(true);
    expect(canUseMultipleChoice(10)).toBe(true);
  });
});

describe("buildChoices", () => {
  it("returns exactly 4 options including the correct answer", () => {
    const options = buildChoices(CARD, POOL, identity);
    expect(options).toHaveLength(MIN_MC_OPTIONS);
    expect(options).toContain("house");
  });

  it("has exactly one correct answer among the options", () => {
    const options = buildChoices(CARD, POOL, identity);
    const correct = options.filter((o) => o === CARD.translation);
    expect(correct).toHaveLength(1);
  });

  it("excludes the answer and the card's synonyms from distractors", () => {
    const options = buildChoices(CARD, POOL, identity);
    const distractors = options.filter((o) => o !== CARD.translation);
    // "home" is a synonym → must not appear as a distractor.
    expect(distractors).not.toContain("home");
    // ...and the answer appears only as the correct option (checked above).
    expect(distractors).toEqual(["car", "tree", "book"]);
  });

  it("dedupes distractors case/accent-insensitively", () => {
    const pool = ["house", "Car", "car", "café", "cafe", "tree"];
    const options = buildChoices(
      { translation: "house", synonym1: null, synonym2: null },
      pool,
      identity,
    );
    expect(options).toHaveLength(MIN_MC_OPTIONS);
    const distractors = options.filter((o) => o !== "house");
    // Only one of Car/car and one of café/cafe survive.
    expect(distractors).toHaveLength(3);
    const carLike = distractors.filter((o) => o.toLowerCase() === "car");
    expect(carLike).toHaveLength(1);
  });

  it("respects the injected shuffle order", () => {
    // With reverse, the pool is walked back-to-front and the final options list
    // is also reversed — deterministic given the shuffle.
    const options = buildChoices(CARD, POOL, reverse);
    expect(options).toHaveLength(MIN_MC_OPTIONS);
    expect(options).toContain("house");
    // Reverse-walking the pool [..., river, home, book, tree, car, house]
    // skips "house"/"home", taking river, book, tree as distractors, then the
    // [answer, ...distractors] list is reversed.
    expect(options).toEqual(["tree", "book", "river", "house"]);
  });

  it("still yields 4 options by padding when distinct distractors are scarce", () => {
    // Exactly 4 cards but the card under test shares a synonym with the pool, so
    // after exclusion only 3 distinct distractors remain — the minimum. Result
    // must never be shorter than 4.
    const pool = ["house", "car", "tree", "book"];
    const options = buildChoices(
      { translation: "house", synonym1: null, synonym2: null },
      pool,
      identity,
    );
    expect(options).toHaveLength(MIN_MC_OPTIONS);
  });

  it("does not mutate the input pool", () => {
    const pool = [...POOL];
    buildChoices(CARD, pool, reverse);
    expect(pool).toEqual(POOL);
  });
});
