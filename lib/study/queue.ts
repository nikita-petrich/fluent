// Building the study queue: order a deck's due cards and cap the session length.
// Pure and I/O-free — the study action fetches the deck's due cards
// (`due_date <= now()`, RLS-scoped) and passes them through here — so it
// unit-tests directly with no mocking.

import type { QueueCard } from "@/types/study";

// Cap on cards per study session, to bound session length. Configurable here.
export const SESSION_LIMIT = 50;

// A card is "new" (never reviewed) when it has no last_reviewed_at. New cards go
// to the front of the queue; already-seen cards follow in due-date order.
function isNew(card: QueueCard): boolean {
  return card.last_reviewed_at === null;
}

/**
 * Order due cards for a study session: **new cards first, then by `due_date`
 * ascending**, capped at `limit`. Ties within each group fall back to a stable
 * `due_date` (then `id`) comparison so the order is deterministic across runs.
 *
 * `now` is accepted for symmetry with the rest of the study API (and so a future
 * refinement could filter here); ordering itself doesn't depend on it, since the
 * caller has already filtered to due cards.
 */
export function orderQueue(
  cards: QueueCard[],
  now: Date,
  limit: number = SESSION_LIMIT,
): QueueCard[] {
  void now;

  const ordered = [...cards].sort((a, b) => {
    const aNew = isNew(a);
    const bNew = isNew(b);
    // New cards ahead of reviewed ones.
    if (aNew !== bNew) return aNew ? -1 : 1;

    // Within a group, earliest due_date first.
    const byDue =
      new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    if (byDue !== 0) return byDue;

    // Final deterministic tiebreak so equal-due cards keep a stable order.
    return a.id.localeCompare(b.id);
  });

  return ordered.slice(0, Math.max(0, limit));
}
