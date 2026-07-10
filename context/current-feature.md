# Current Feature

<!--- Feature name goes in the H1 above when active. --->

## Status

Not Started

## Goals

<!--- Bullet points of what success looks like. --->

## Notes

<!--- Additional context, constraints, or details from the spec. --->

## History

<!--- Latest entry only. Full archive lives in context/feature-history.md
(not auto-loaded). On completion: append the full entry there, keep only the
newest one here. --->

- 2026-07-10 — **Fix: card server action runtime error (`CreateCardInput is not defined`)** — bug fix completed on branch `fix/card-action-type-reexport` (merged to `main` via `--no-ff`, `c57ad1b`; fix commit `4264a07`). A **Runtime ReferenceError** (`CreateCardInput is not defined` at `actions/card.ts @ module evaluation`) took down every card mutation flow. **Root cause:** `actions/card.ts` is a `"use server"` file (SWC transform requires **async-function exports only**); line 20 was `export type { CreateCardInput, UpdateCardInput }` — a **type re-export specifier** of imported names, which (unlike an inline `export type Name =` declaration) left a runtime binding for a non-existent value and crashed module eval. Same class of bug as the earlier `actions/deck.ts` `CreateDeckInput` fix (`603a3c3`). **Fix:** deleted the one unused re-export line (2-line diff) — no file imports those types from `@/actions/card` (canonical source is `@/lib/schemas/card`, still imported into the action as param annotations). **Verification:** `npm test` **135/135**, `npm run build` (typecheck gate) and `npm run lint` pass, plus an end-to-end `next dev` run — `/vocabulary`, deck-detail, and import routes all returned `307` (not `500`) with zero `ReferenceError`/compile errors in the dev log. No `origin` remote, so nothing was pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
