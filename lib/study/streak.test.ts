import { describe, expect, it } from "vitest";

import { computeStreak, dailyReviewCounts, dayKey } from "@/lib/study/streak";

// A fixed "now" so every case is deterministic. Mid-day UTC to prove the
// boundary logic ignores wall-clock time within a day.
const TODAY = new Date("2026-07-09T13:00:00Z");

describe("dayKey", () => {
  it("truncates to the calendar day in APP_TIMEZONE (UTC)", () => {
    expect(dayKey(new Date("2026-07-09T23:59:59Z"))).toBe("2026-07-09");
    expect(dayKey(new Date("2026-07-09T00:00:00Z"))).toBe("2026-07-09");
  });
});

describe("computeStreak", () => {
  it("is 0 with no session days", () => {
    expect(computeStreak([], TODAY)).toBe(0);
  });

  it("is 1 for a single session today", () => {
    expect(computeStreak(["2026-07-09"], TODAY)).toBe(1);
  });

  it("counts multiple sessions on the same day once", () => {
    expect(
      computeStreak(["2026-07-09", "2026-07-09", "2026-07-09"], TODAY),
    ).toBe(1);
  });

  it("counts consecutive days ending today", () => {
    expect(
      computeStreak(["2026-07-07", "2026-07-08", "2026-07-09"], TODAY),
    ).toBe(3);
  });

  it("counts a run ending yesterday when today has no session", () => {
    // Today isn't over yet — a session yesterday (and before) still streaks.
    expect(
      computeStreak(["2026-07-06", "2026-07-07", "2026-07-08"], TODAY),
    ).toBe(3);
  });

  it("breaks the streak on a gap", () => {
    // 07-09 today + 07-08, but 07-06 is separated by a missing 07-07.
    expect(
      computeStreak(["2026-07-06", "2026-07-08", "2026-07-09"], TODAY),
    ).toBe(2);
  });

  it("is 0 when the most recent session is two days ago (broken)", () => {
    // No session today or yesterday → streak already broken.
    expect(computeStreak(["2026-07-06", "2026-07-07"], TODAY)).toBe(0);
  });

  it("ignores future-dated days and streaks from today", () => {
    // A stray future day doesn't extend or connect to today's run.
    expect(
      computeStreak(["2026-07-11", "2026-07-09", "2026-07-08"], TODAY),
    ).toBe(2);
  });
});

describe("dailyReviewCounts", () => {
  it("returns one entry per day, oldest → newest, ending today", () => {
    const series = dailyReviewCounts([], TODAY, 14);
    expect(series).toHaveLength(14);
    expect(series[0].date).toBe("2026-06-26");
    expect(series[13].date).toBe("2026-07-09");
    expect(series.every((d) => d.reviews === 0)).toBe(true);
  });

  it("sums cards_reviewed into the right day bucket", () => {
    const series = dailyReviewCounts(
      [
        { started_at: "2026-07-09T08:00:00Z", cards_reviewed: 10 },
        { started_at: "2026-07-09T20:00:00Z", cards_reviewed: 5 },
        { started_at: "2026-07-08T09:00:00Z", cards_reviewed: 3 },
      ],
      TODAY,
      14,
    );
    const byDate = new Map(series.map((d) => [d.date, d.reviews]));
    expect(byDate.get("2026-07-09")).toBe(15);
    expect(byDate.get("2026-07-08")).toBe(3);
    expect(byDate.get("2026-07-07")).toBe(0);
  });

  it("drops sessions older than the window", () => {
    const series = dailyReviewCounts(
      [{ started_at: "2026-06-01T09:00:00Z", cards_reviewed: 99 }],
      TODAY,
      14,
    );
    expect(series.reduce((sum, d) => sum + d.reviews, 0)).toBe(0);
  });
});
