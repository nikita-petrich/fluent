// Pure helpers for the deck-detail card browser: parsing the URL filter state,
// pagination math, and the in-JS aggregation used to fold PostgREST join rows
// into tag facets / status counts / AND-tag matches. Kept free of Supabase and
// React so it can be unit-tested directly (the page and the client filter
// controls import from here).

import type { CardStatus } from "@/types/card";

export const PAGE_SIZE = 25;

export const CARD_STATUSES: readonly CardStatus[] = [
  "new",
  "learning",
  "mastered",
];

/** A status dropdown value: a concrete card status, or "all" (no filter). */
export type StatusFilter = CardStatus | "all";

/** The deck-detail card list filter state, as decoded from `searchParams`. */
export type CardFilters = {
  /** Selected tag names, de-duped (AND semantics — a card must carry all). */
  tags: string[];
  /** Trimmed free-text search over word/translation. */
  q: string;
  status: StatusFilter;
  /** 1-based page number (always >= 1). */
  page: number;
};

/** A used tag in the current deck plus how many of its cards carry it. */
export type TagFacet = {
  id: string;
  name: string;
  count: number;
};

// Next.js hands page components `searchParams` as string | string[] | undefined
// per key.
type SearchParamValue = string | string[] | undefined;
export type RawSearchParams = Record<string, SearchParamValue>;

function isStatusFilter(value: string): value is StatusFilter {
  return value === "all" || (CARD_STATUSES as readonly string[]).includes(value);
}

/** First value when Next.js gives an array for a repeated/duplicated key. */
function firstValue(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Decode the filter state from raw `searchParams`. Tags accept both the
 * repeated form (`?tags=a&tags=b`) and a comma-separated single value; they are
 * trimmed and de-duped case-insensitively (first spelling wins). Unknown status
 * values and non-positive/NaN pages fall back to their defaults.
 */
export function parseCardFilters(sp: RawSearchParams): CardFilters {
  const rawTags = sp.tags;
  const tagTokens = (Array.isArray(rawTags) ? rawTags : rawTags ? [rawTags] : [])
    .flatMap((value) => value.split(","))
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  const tags: string[] = [];
  const seen = new Set<string>();
  for (const tag of tagTokens) {
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(tag);
    }
  }

  const q = (firstValue(sp.q) ?? "").trim();

  const rawStatus = firstValue(sp.status);
  const status: StatusFilter =
    rawStatus && isStatusFilter(rawStatus) ? rawStatus : "all";

  const rawPage = Number.parseInt(firstValue(sp.page) ?? "", 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  return { tags, q, status, page };
}

/** Total pages for a result count (never below 1, so an empty list is page 1). */
export function totalPages(count: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(count / pageSize));
}

/** Clamp a requested page into `[1, totalPages]`. */
export function clampPage(
  page: number,
  count: number,
  pageSize = PAGE_SIZE,
): number {
  return Math.min(Math.max(1, page), totalPages(count, pageSize));
}

/** Inclusive `[from, to]` row bounds for Supabase `.range()` on a page. */
export function pageRange(
  page: number,
  pageSize = PAGE_SIZE,
): { from: number; to: number } {
  const from = (Math.max(1, page) - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
}

/**
 * Human "X–Y of Z cards" summary for the current page. Returns null bounds when
 * there are no results so callers can render a plain "0 cards" line.
 */
export function pageSummary(
  page: number,
  count: number,
  pageSize = PAGE_SIZE,
): { from: number; to: number; total: number } {
  if (count === 0) return { from: 0, to: 0, total: 0 };
  const from = (Math.max(1, page) - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, count);
  return { from, to, total: count };
}

/**
 * Fold `card_tag → tag` join rows (scoped to one deck) into the deck's used-tag
 * facets with per-tag card counts, sorted by name. Null tags (orphaned links)
 * are ignored.
 */
export function tagFacets(
  links: { tag: { id: string; name: string } | null }[],
): TagFacet[] {
  const byId = new Map<string, TagFacet>();
  for (const { tag } of links) {
    if (!tag) continue;
    const existing = byId.get(tag.id);
    if (existing) existing.count += 1;
    else byId.set(tag.id, { id: tag.id, name: tag.name, count: 1 });
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Given `card_tag` rows limited to the selected tag ids (and to one deck),
 * return the card ids that carry *all* of them — a card qualifies when it
 * appears `requiredCount` times (join uniqueness guarantees one row per tag).
 */
export function cardIdsWithAllTags(
  links: { card_id: string }[],
  requiredCount: number,
): string[] {
  if (requiredCount <= 0) return [];
  const counts = new Map<string, number>();
  for (const { card_id } of links) {
    counts.set(card_id, (counts.get(card_id) ?? 0) + 1);
  }
  const ids: string[] = [];
  for (const [id, n] of counts) {
    if (n >= requiredCount) ids.push(id);
  }
  return ids;
}

/** Fold card `status` rows into deck-wide progress counts. */
export function statusCounts(rows: { status: CardStatus }[]): {
  new: number;
  learning: number;
  mastered: number;
  total: number;
} {
  const counts = { new: 0, learning: 0, mastered: 0, total: 0 };
  for (const { status } of rows) {
    counts[status] += 1;
    counts.total += 1;
  }
  return counts;
}

/**
 * Sanitize a raw search term for use inside a PostgREST `ilike` pattern: trims
 * and strips the LIKE wildcards (`%`, `_`) and the chars that would break the
 * quoted filter grammar (`"`, `\`). The value is meant to be embedded as a
 * double-quoted `.or()` operand so remaining punctuation (`.`, `,`, `()`) is
 * treated literally.
 */
export function sanitizeSearch(q: string): string {
  return q.trim().replace(/["\\%_]/g, "");
}

/**
 * Build the `.or()` filter string matching a (sanitized, non-empty) term as a
 * case-insensitive substring of `word` or `translation`. The value is quoted so
 * literal `.`/`,`/`()` don't break PostgREST's filter parser.
 */
export function searchOrFilter(cleaned: string): string {
  const pattern = `"%${cleaned}%"`;
  return `word.ilike.${pattern},translation.ilike.${pattern}`;
}

/**
 * Serialize filter state back into a query string for links/navigation.
 * Defaults are omitted (status "all", page 1, empty q/tags) so a pristine view
 * has a clean URL, and page is dropped unless explicitly > 1 — every filter
 * change resets to page 1.
 */
export function buildFilterQuery(filters: {
  tags: string[];
  q: string;
  status: StatusFilter;
  page?: number;
}): string {
  const params = new URLSearchParams();
  for (const tag of filters.tags) params.append("tags", tag);
  if (filters.q) params.set("q", filters.q);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/**
 * Compute the sequence of pagination items to render: first/last page always
 * shown, a window around the current page, and "ellipsis" gaps. Returns page
 * numbers interleaved with the literal string "ellipsis".
 */
export function paginationItems(
  current: number,
  total: number,
  siblings = 1,
): (number | "ellipsis")[] {
  if (total <= 1) return [1];

  const page = Math.min(Math.max(1, current), total);
  const first = 1;
  const last = total;
  const start = Math.max(first, page - siblings);
  const end = Math.min(last, page + siblings);

  const pages = new Set<number>([first, last]);
  for (let p = start; p <= end; p++) pages.add(p);

  const sorted = [...pages].sort((a, b) => a - b);
  const items: (number | "ellipsis")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) items.push("ellipsis");
    items.push(p);
    prev = p;
  }
  return items;
}
