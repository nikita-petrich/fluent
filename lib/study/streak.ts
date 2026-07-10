// Pure folding helpers for the dashboard's daily-streak stat and the 14-day
// reviews chart. Both turn a set of session timestamps into per-day buckets
// against the app timezone (lib/study/time.ts), so the day boundary matches how
// `due_date` is rounded. I/O-free, so they unit-test directly.

import { addDays, startOfToday } from "@/lib/study/time";

// A calendar day keyed as `yyyy-mm-dd` in APP_TIMEZONE. Deriving keys off
// startOfToday keeps the boundary identical to the rest of the study engine.
export function dayKey(date: Date): string {
  return startOfToday(date).toISOString().slice(0, 10);
}

/**
 * Consecutive-day streak from a set of distinct session-day keys.
 *
 * The streak is the run of days ending today (or yesterday) with at least one
 * session. Today counts if there's a session today; it stays unbroken as long
 * as each earlier day back-to-back also had a session. A session yesterday but
 * not today still counts (the day isn't over) — the run is measured from
 * yesterday. Any gap ends it.
 *
 * @param dayKeys session days as `yyyy-mm-dd` (order/duplicates don't matter —
 *   folded through a Set, so multiple sessions on one day count once).
 * @param today reference "now"; the caller passes `new Date()`.
 */
export function computeStreak(dayKeys: string[], today: Date): number {
  const days = new Set(dayKeys);
  if (days.size === 0) {
    return 0;
  }

  const todayStart = startOfToday(today);
  const todayKey = dayKey(todayStart);
  const yesterdayKey = dayKey(addDays(todayStart, -1));

  // Anchor the run at today if it has a session, else yesterday (today isn't
  // over yet). If neither has one, the streak is broken.
  let cursor: Date;
  if (days.has(todayKey)) {
    cursor = todayStart;
  } else if (days.has(yesterdayKey)) {
    cursor = addDays(todayStart, -1);
  } else {
    return 0;
  }

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Bucket session timestamps into review counts per day for the last `days`
 * calendar days (oldest → newest), ending today. Every day in the window is
 * present — days with no reviews are 0 — so the chart x-axis is continuous.
 *
 * @param sessions rows contributing review counts, each with an ISO
 *   `started_at` and how many cards were reviewed in it.
 * @param today reference "now".
 * @param days window length (default 14).
 */
export function dailyReviewCounts(
  sessions: { started_at: string; cards_reviewed: number }[],
  today: Date,
  days = 14,
): { date: string; reviews: number }[] {
  const totals = new Map<string, number>();
  for (const { started_at, cards_reviewed } of sessions) {
    const key = dayKey(new Date(started_at));
    totals.set(key, (totals.get(key) ?? 0) + cards_reviewed);
  }

  const todayStart = startOfToday(today);
  const result: { date: string; reviews: number }[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = dayKey(addDays(todayStart, -offset));
    result.push({ date: key, reviews: totals.get(key) ?? 0 });
  }
  return result;
}
