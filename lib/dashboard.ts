// Server-side dashboard reads. Each helper is RLS-scoped to the authenticated
// user (policies restrict `deck`/`card`/`study_session` to their owner) and
// keeps the query count low — no per-deck loops. Pure folding lives in
// lib/study/streak.ts so it can be unit-tested without a database.

import { addDays, startOfToday } from "@/lib/study/time";
import {
  computeStreak,
  dailyReviewCounts,
  dayKey,
} from "@/lib/study/streak";
import { createClient } from "@/lib/supabase/server";
import type { CardStatus } from "@/types/card";
import type { StudyMode } from "@/types/study";

export interface DeckProgress {
  new: number;
  learning: number;
  mastered: number;
  total: number;
}

export interface RecentActivity {
  id: string;
  deckName: string;
  mode: StudyMode;
  cardsReviewed: number;
  accuracy: number; // 0–100, 0 when nothing was reviewed
  studiedAt: string; // ISO; the session's started_at
}

export interface DailyReview {
  date: string; // yyyy-mm-dd
  reviews: number;
}

/**
 * Consecutive-day study streak. Reads the user's session start times (RLS-
 * scoped), reduces them to distinct day keys, and folds via the pure
 * `computeStreak`. Ordering doesn't matter — the helper dedupes through a Set.
 */
export async function getStreak(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("study_session")
    .select("started_at")
    .order("started_at", { ascending: false });

  const dayKeys = (data ?? []).map((row) =>
    dayKey(new Date(row.started_at as string)),
  );
  return computeStreak(dayKeys, new Date());
}

/**
 * Count of cards due today across all the user's decks. Cards join to owned
 * decks under RLS; "due today" is `due_date < start-of-tomorrow` so every
 * review scheduled for today (or overdue) is included. Uses a head/count query
 * — no rows are transferred.
 */
export async function getDueTodayCount(): Promise<number> {
  const supabase = await createClient();
  const endOfToday = addDays(startOfToday(new Date()), 1).toISOString();

  const { count } = await supabase
    .from("card")
    .select("id", { count: "exact", head: true })
    .lt("due_date", endOfToday);

  return count ?? 0;
}

/**
 * Aggregate new/learning/mastered counts across all the user's cards, keyed by
 * deck id. One read of every owned card (RLS-scoped), folded in memory — shared
 * by the vocabulary grid and the dashboard so neither does an N+1.
 */
export async function getDeckProgress(): Promise<Map<string, DeckProgress>> {
  const supabase = await createClient();
  const { data } = await supabase.from("card").select("deck_id, status");

  const rows = (data ?? []) as { deck_id: string; status: CardStatus }[];
  const progressByDeck = new Map<string, DeckProgress>();
  for (const { deck_id, status } of rows) {
    const progress =
      progressByDeck.get(deck_id) ??
      ({ new: 0, learning: 0, mastered: 0, total: 0 } as DeckProgress);
    progress[status] += 1;
    progress.total += 1;
    progressByDeck.set(deck_id, progress);
  }
  return progressByDeck;
}

/**
 * The user's most recent study sessions with their deck name, for the recent-
 * activity table. Joins `study_session → deck` in one query (RLS scopes both to
 * the owner) and maps to a display shape with a precomputed accuracy.
 */
export async function getRecentActivity(limit = 10): Promise<RecentActivity[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("study_session")
    .select("id, mode, cards_reviewed, correct_count, started_at, deck(name)")
    .order("started_at", { ascending: false })
    .limit(limit);

  // PostgREST types an embedded relation as an array even when it's to-one, so
  // the join comes back as `deck: { name }[]`; take the first (there's only one).
  const rows = (data ?? []) as unknown as {
    id: string;
    mode: StudyMode;
    cards_reviewed: number;
    correct_count: number;
    started_at: string;
    deck: { name: string }[] | { name: string } | null;
  }[];

  return rows.map((row) => {
    const deck = Array.isArray(row.deck) ? row.deck[0] : row.deck;
    return {
      id: row.id,
      deckName: deck?.name ?? "Unknown deck",
      mode: row.mode,
      cardsReviewed: row.cards_reviewed,
      accuracy:
        row.cards_reviewed > 0
          ? Math.round((row.correct_count / row.cards_reviewed) * 100)
          : 0,
      studiedAt: row.started_at,
    };
  });
}

/**
 * Per-day review counts over the last `days` days (default 14), for the
 * activity chart. Reads sessions in the window (RLS-scoped) and buckets them via
 * the pure `dailyReviewCounts`, so every day in the range is present (0 when
 * idle) and the x-axis stays continuous.
 */
export async function getDailyReviews(days = 14): Promise<DailyReview[]> {
  const supabase = await createClient();
  const windowStart = addDays(startOfToday(new Date()), -(days - 1)).toISOString();

  const { data } = await supabase
    .from("study_session")
    .select("started_at, cards_reviewed")
    .gte("started_at", windowStart)
    .order("started_at", { ascending: true });

  const rows = (data ?? []) as {
    started_at: string;
    cards_reviewed: number;
  }[];
  return dailyReviewCounts(rows, new Date(), days);
}
