# Card Browsing & Tag Filter

> **Vocabulary build — step 4 of 4.** Depends on
> `05-deck-detail-manual-cards.md` (cards + tags stored and listed) and pairs
> naturally with data volume from `06-csv-import.md`.

## Goal

Make the deck detail card list usable once decks hold hundreds of imported
cards: **tag filtering** (the overview's deck-detail requirement), **text
search**, an optional **status filter**, and **pagination** — all
URL-driven so the list stays server-rendered and filter states are
shareable/refreshable. Finish with the vocabulary pages' loading-skeleton
and responsive polish.

## Decisions locked in this spec

- **Filters live in the URL** (`searchParams`): `?tags=…&q=…&status=…&page=…`.
  The page stays a server component; filter controls are small client
  components that update the URL (no client-side data fetching).
- **Tag filter is multi-select** with **AND semantics** (a card must carry
  *all* selected tags) — matches the "narrow down" mental model; the tag
  list shows only the user's tags that are actually used in this deck.
- **Pagination is simple numbered pages, 25 cards per page** — no infinite
  scroll.
- **Search matches `word` OR `translation`**, case-insensitive substring
  (`ilike`); synonyms/examples are not searched in v1.

## Requirements

### Filtering & search (deck detail)

- **Tag filter**: multi-select control (shadcn — e.g. Popover + Command or
  DropdownMenu checkboxes; add primitives via the CLI) listing the deck's
  used tags with counts; selected tags render as removable badges; a clear
  ("×") resets. Filtering happens in the **server query** via `card_tag`
  joins, not in memory.
- **Search input** filtering on `word`/`translation` (`ilike`), debounced
  URL update.
- **Status filter**: all / new / learning / mastered.
- Filters **combine** (AND across the three dimensions) and **reset
  pagination to page 1** when changed.
- **Filtered empty state** ("No cards match — clear filters?") distinct from
  the deck-has-no-cards empty state from step 2.

### Pagination

- Server-side `range()` pagination, 25/page, with a total count so the UI can
  render page controls (shadcn `pagination` primitive via CLI) and a
  "X–Y of Z cards" line. Out-of-range page numbers clamp gracefully.

### Polish (overview → UI/UX guidelines)

- **Loading skeletons**: `loading.tsx` for `/vocabulary`,
  `/vocabulary/decks/[deckId]`, and the import page, using the installed
  Skeleton primitive and mirroring each page's layout shape.
- **Responsive pass** over the four vocabulary screens: grid reflow already
  in place; verify the card table degrades on phone (horizontal scroll
  within the table container or a condensed column set), Sheet forms and
  filter controls stay touch-friendly, no page-level horizontal scroll.
- Hover states on rows/cards; toasts already cover mutations.

### Conventions / acceptance

- Strict TS, server components + URL state, shadcn via CLI only,
  `npm run build` passes, lint clean.
- Verified in the browser on a deck with 60+ cards (CSV-import a big file):
  tag/search/status filters combine correctly, pagination works and clamps,
  URLs are shareable, skeletons render on slow navigation, phone-width
  layout has no horizontal scroll.

## Out of scope

- Global (cross-deck) search and a tag-management page (rename/delete
  unused tags) — future features.
- Sorting controls (fixed order is fine for v1).
- Study modes / SM-2 / dashboard — separate feature series after the
  vocabulary page is complete.
