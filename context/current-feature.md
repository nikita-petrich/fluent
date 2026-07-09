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

- 2026-07-09 — **Fix: deck server action 500 (`CreateDeckInput is not defined`)** — bug fix committed directly on `main` (`603a3c3`, no feature branch). A Playwright MCP CRUD click-through of decks surfaced an HTTP 500 on deck create/edit/delete: `actions/deck.ts` re-exported imported *types* (`export type { CreateDeckInput, UpdateDeckInput }`) from a `"use server"` file, which Next.js requires to export only async functions — the re-export left a runtime binding for a non-existent value, crashing module evaluation and taking down `/vocabulary`. Removed the unused re-export (2-line diff; the types live in `lib/schemas/deck.ts`). Verified: `npm run build` passes, `npm test` 61/61, and a full Playwright CRUD re-run (create → edit/rename → delete) succeeds with zero console errors; test deck cleaned up. Committed only `actions/deck.ts`; unrelated staged/untracked files left alone. No `origin` remote, so nothing pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
