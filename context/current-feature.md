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

- 2026-07-09 — **Unit Testing (Vitest)** completed on branch `chore/vitest-testing-setup` (merged to `main` via `--no-ff`). Set up **Vitest** (v4, node env) to unit-test **server actions and utilities only — not components**. Added `vitest` + `@vitest/coverage-v8` and `test` / `test:watch` / `test:coverage` scripts; `vitest.config.ts` uses an explicit `@`→root alias + v8 coverage over `actions/**` + `lib/**`. `*.test.ts` files are co-located and **excluded from `next build` + eslint** (plus `coverage/`), so tests never gate the build. **Key constraint:** a `"use server"` file may only export async functions, so pure logic was **extracted** (behavior-neutral) into plain modules and imported back — `lib/csv.ts`, `lib/schemas/card.ts`, `lib/schemas/deck.ts`. **39 tests / 6 files:** pure (`cn`+`hasEnvVars`, CSV helpers, card & deck Zod schemas via `.safeParse`) and action flows through a chainable Supabase stub (`tests/helpers/supabase-mock.ts`) + mocked `next/cache` — `importCards` (bad header, non-csv, unauth, added/skipped/errors with correct row numbers, tag linking) and `createCard` (happy path, duplicate `23505`→field error, unauth, invalid input). Docs: workflow step 4 + Testing sections (`ai-interaction.md`, `coding-standards.md`), `CLAUDE.md` commands, `project-overview.md` tech stack. `npm test` 39/39, `test:coverage`, `build`, `lint` all pass; runner confirmed red with a throwaway test then reverted. Committed only the 22 Vitest files; unrelated untracked work (specs `07`–`13`, a `SKILL.md` edit) left alone. No `origin` remote, so nothing pushed. Full entry in `context/feature-history.md`. **Status: Completed.**
