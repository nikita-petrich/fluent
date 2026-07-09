import { describe, expect, it } from "vitest";

import { orderQueue, SESSION_LIMIT } from "@/lib/study/queue";
import type { QueueCard } from "@/types/study";

const NOW = new Date("2026-07-09T12:00:00.000Z");

// Minimal QueueCard builder — only the fields orderQueue reads matter here.
function card(
  id: string,
  opts: { dueDate: string; reviewed?: boolean },
): QueueCard {
  return {
    id,
    word: id,
    translation: id,
    synonym_1: null,
    synonym_2: null,
    example_1: null,
    example_1_translation: null,
    example_2: null,
    example_2_translation: null,
    example_3: null,
    example_3_translation: null,
    ease_factor: 2.5,
    interval_days: 0,
    repetitions: 0,
    due_date: opts.dueDate,
    last_reviewed_at: opts.reviewed ? "2026-07-01T00:00:00.000Z" : null,
  };
}

describe("orderQueue", () => {
  it("puts new (never-reviewed) cards ahead of reviewed ones", () => {
    const cards = [
      card("reviewed", { dueDate: "2026-07-01T00:00:00.000Z", reviewed: true }),
      card("new", { dueDate: "2026-07-09T00:00:00.000Z", reviewed: false }),
    ];
    const ordered = orderQueue(cards, NOW);
    expect(ordered.map((c) => c.id)).toEqual(["new", "reviewed"]);
  });

  it("orders reviewed cards by due_date ascending", () => {
    const cards = [
      card("late", { dueDate: "2026-07-08T00:00:00.000Z", reviewed: true }),
      card("early", { dueDate: "2026-07-05T00:00:00.000Z", reviewed: true }),
      card("mid", { dueDate: "2026-07-06T00:00:00.000Z", reviewed: true }),
    ];
    const ordered = orderQueue(cards, NOW);
    expect(ordered.map((c) => c.id)).toEqual(["early", "mid", "late"]);
  });

  it("orders new-first, then reviewed by due date", () => {
    const cards = [
      card("r2", { dueDate: "2026-07-08T00:00:00.000Z", reviewed: true }),
      card("n1", { dueDate: "2026-07-09T00:00:00.000Z", reviewed: false }),
      card("r1", { dueDate: "2026-07-02T00:00:00.000Z", reviewed: true }),
      card("n2", { dueDate: "2026-07-01T00:00:00.000Z", reviewed: false }),
    ];
    const ordered = orderQueue(cards, NOW);
    // Both new cards first (their relative due order breaks the tie), then
    // reviewed by due date.
    expect(ordered.map((c) => c.id)).toEqual(["n2", "n1", "r1", "r2"]);
  });

  it("is deterministic for equal due dates via id tiebreak", () => {
    const cards = [
      card("b", { dueDate: "2026-07-05T00:00:00.000Z", reviewed: true }),
      card("a", { dueDate: "2026-07-05T00:00:00.000Z", reviewed: true }),
    ];
    expect(orderQueue(cards, NOW).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("caps the queue at the given limit", () => {
    const cards = Array.from({ length: 5 }, (_, i) =>
      card(`c${i}`, { dueDate: "2026-07-05T00:00:00.000Z", reviewed: true }),
    );
    expect(orderQueue(cards, NOW, 3)).toHaveLength(3);
  });

  it("defaults the cap to SESSION_LIMIT (50)", () => {
    const cards = Array.from({ length: SESSION_LIMIT + 10 }, (_, i) =>
      card(`c${String(i).padStart(3, "0")}`, {
        dueDate: "2026-07-05T00:00:00.000Z",
        reviewed: true,
      }),
    );
    expect(orderQueue(cards, NOW)).toHaveLength(SESSION_LIMIT);
  });

  it("does not mutate the input array", () => {
    const cards = [
      card("late", { dueDate: "2026-07-08T00:00:00.000Z", reviewed: true }),
      card("early", { dueDate: "2026-07-05T00:00:00.000Z", reviewed: true }),
    ];
    const snapshot = cards.map((c) => c.id);
    orderQueue(cards, NOW);
    expect(cards.map((c) => c.id)).toEqual(snapshot);
  });
});
