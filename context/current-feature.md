# Current Feature

<!--- Feature name and short description --->

## Status

<!--- Not started | In Progress | Completed --->

## Goals

<!--- Goals and requirements--->

## Notes

<!--- Any extra notes --->

## History

<!--- Latest entry only. Full archive lives in context/feature-history.md
(not auto-loaded). On completion: append the full entry there, keep only the
newest one here. --->

- 2026-07-09 — **Deck Detail & Manual Cards** completed on branch `feature/deck-detail-manual-cards` (merged to `main` via `--no-ff`). Spec: `context/features/05-deck-detail-manual-cards.md` (vocabulary build, step 2 of 4). Added the deck detail page (`/vocabulary/decks/[deckId]`) and full manual card CRUD. **Schema** (one migration, `20260709053905_create_card_tag_tables.sql`): `card` (inert SM-2 defaults; unique `(deck_id, lower(trim(word)))`), `tag` (per-user), `card_tag` (join) — RLS on all three (`card`/`card_tag` transitive via deck, `tag` direct owner). **Required-fields decision (supersedes the spec's "all content fields required", at the user's request):** only `word` + `translation` required; synonyms and the three example pairs are optional/nullable (blanks → NULL); tags optional. Add/edit Sheet with a **chip tags input** composed from shadcn `Badge` + `Input` (per the user's request over an external registry); server actions (`actions/card.ts`) with tag upsert + `card_tag` sync, inline duplicate-word error, and `router.refresh()` (revalidatePath alone did not refresh the view under `cacheComponents`). Deck-name breadcrumb via a per-request label context; vocabulary grid now shows real progress counts from one aggregated query and links to the detail page. Hand-written `types/card.ts`/`types/tag.ts`; no new dependencies. Fixed two bugs found in verification (infinite breadcrumb render loop; list not auto-refreshing). `npm run build` passes, new source lints clean; verified in a headless browser (bundled Chromium via `playwright-core` — the Playwright MCP had no browser) 21/21 full + 12/12 optional-fields, with the SQL-seeded test user cleaned up. No `origin` remote, so nothing pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
