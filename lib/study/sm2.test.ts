import { describe, expect, it } from "vitest";

import {
  deriveStatus,
  MIN_EASE_FACTOR,
  RATINGS,
  schedule,
  type SrState,
} from "@/lib/study/sm2";

// A fresh, never-reviewed card: default ease 2.5, no interval or repetitions.
const NEW_CARD: SrState = {
  ease_factor: 2.5,
  interval_days: 0,
  repetitions: 0,
};

// A fixed review instant so due_date math is deterministic. Mid-day UTC so the
// start-of-today truncation is visible (dueDate lands at midnight UTC).
const TODAY = new Date("2026-07-09T13:30:00.000Z");
const TODAY_MIDNIGHT = "2026-07-09T00:00:00.000Z";

// Days between two ISO instants (both midnight-aligned in these tests).
function daysBetween(fromIso: string, toIso: string): number {
  return Math.round(
    (new Date(toIso).getTime() - new Date(fromIso).getTime()) / 86_400_000,
  );
}

describe("RATINGS", () => {
  it("maps ratings to the locked SM-2 quality values", () => {
    expect(RATINGS).toEqual({ again: 1, hard: 3, good: 4, easy: 5 });
  });
});

describe("schedule — from a new card", () => {
  it("again (lapse): resets reps, interval 1, ease down, learning", () => {
    const next = schedule(NEW_CARD, "again", TODAY);
    expect(next.repetitions).toBe(0);
    expect(next.interval_days).toBe(1);
    expect(next.ease_factor).toBeLessThan(NEW_CARD.ease_factor);
    expect(next.status).toBe("learning");
    // due tomorrow, last_reviewed_at is the review instant
    expect(daysBetween(TODAY_MIDNIGHT, next.due_date)).toBe(1);
    expect(next.last_reviewed_at).toBe(TODAY.toISOString());
  });

  it("hard: passes (rep 1 → interval 1) but nudges ease down", () => {
    const next = schedule(NEW_CARD, "hard", TODAY);
    expect(next.repetitions).toBe(1);
    expect(next.interval_days).toBe(1);
    // q=3 → ef + (0.1 - 2*(0.08 + 2*0.02)) = 2.5 - 0.14 = 2.36
    expect(next.ease_factor).toBeCloseTo(2.36, 5);
    expect(next.status).toBe("learning");
  });

  it("good: rep 1 → interval 1, ease holds", () => {
    const next = schedule(NEW_CARD, "good", TODAY);
    expect(next.repetitions).toBe(1);
    expect(next.interval_days).toBe(1);
    // q=4 → ef + (0.1 - 1*(0.08 + 1*0.02)) = 2.5 + 0.0 = 2.5
    expect(next.ease_factor).toBeCloseTo(2.5, 5);
  });

  it("easy: rep 1 → interval 1, ease rises", () => {
    const next = schedule(NEW_CARD, "easy", TODAY);
    expect(next.repetitions).toBe(1);
    expect(next.interval_days).toBe(1);
    // q=5 → ef + 0.1 = 2.6
    expect(next.ease_factor).toBeCloseTo(2.6, 5);
  });
});

describe("schedule — interval progression 1 → 6 → ×ef", () => {
  it("second pass jumps to a 6-day interval", () => {
    const afterFirst = schedule(NEW_CARD, "good", TODAY);
    const afterSecond = schedule(afterFirst, "good", TODAY);
    expect(afterSecond.repetitions).toBe(2);
    expect(afterSecond.interval_days).toBe(6);
  });

  it("third+ pass grows by round(interval × ease)", () => {
    const first = schedule(NEW_CARD, "good", TODAY); // int 1, ef 2.5
    const second = schedule(first, "good", TODAY); // int 6, ef 2.5
    const third = schedule(second, "good", TODAY); // round(6 * 2.5) = 15
    expect(third.repetitions).toBe(3);
    expect(third.interval_days).toBe(15);
  });
});

describe("schedule — ease floor at 1.3", () => {
  it("never drops ease below 1.3, even from repeated hard/again", () => {
    // Start already near the floor and rate hard repeatedly.
    let state: SrState = { ease_factor: 1.35, interval_days: 10, repetitions: 5 };
    for (let i = 0; i < 5; i++) {
      const next = schedule(state, "hard", TODAY);
      expect(next.ease_factor).toBeGreaterThanOrEqual(MIN_EASE_FACTOR);
      state = next;
    }
    expect(state.ease_factor).toBe(MIN_EASE_FACTOR);
  });
});

describe("schedule — lapse resets a matured card", () => {
  it("again on a long-interval card resets reps/interval to 0/1", () => {
    const matured: SrState = {
      ease_factor: 2.5,
      interval_days: 40,
      repetitions: 8,
    };
    const next = schedule(matured, "again", TODAY);
    expect(next.repetitions).toBe(0);
    expect(next.interval_days).toBe(1);
    expect(next.status).toBe("learning");
    expect(daysBetween(TODAY_MIDNIGHT, next.due_date)).toBe(1);
  });
});

describe("deriveStatus — mastered threshold (21 days + ease ≥ 2.0)", () => {
  it("is new only while never reviewed", () => {
    expect(deriveStatus(0, 2.5, false)).toBe("new");
    expect(deriveStatus(99, 2.5, false)).toBe("new");
  });

  it("is learning below the interval OR ease threshold", () => {
    expect(deriveStatus(20, 2.5, true)).toBe("learning"); // interval too low
    expect(deriveStatus(21, 1.9, true)).toBe("learning"); // ease too low
  });

  it("is mastered at exactly 21 days and ease 2.0", () => {
    expect(deriveStatus(21, 2.0, true)).toBe("mastered");
  });
});

describe("schedule — mastered crossing and lapse back to learning", () => {
  it("flips to mastered once the interval crosses 21 with healthy ease", () => {
    // interval 10, ease 2.5 → round(10 * 2.5) = 25 days ≥ 21, ease ≥ 2.0
    const state: SrState = { ease_factor: 2.5, interval_days: 10, repetitions: 5 };
    const next = schedule(state, "good", TODAY);
    expect(next.interval_days).toBe(25);
    expect(next.status).toBe("mastered");
  });

  it("drops a mastered card back to learning on a lapse", () => {
    // A mastered-looking card (long interval, high ease) rated again.
    const mastered: SrState = {
      ease_factor: 2.6,
      interval_days: 30,
      repetitions: 7,
    };
    const next = schedule(mastered, "again", TODAY);
    expect(next.interval_days).toBe(1);
    expect(next.status).toBe("learning");
  });
});
