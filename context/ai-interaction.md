# AI Interaction Guidelines

## Communication

- Be concise and direct
- Please explain every step you do briefly
- Ask before large refactors or architectural changes
- Don't add features not in the project spec
- Never delete files without clarification

## Workflow

This is the common workflow that we will use for every single feature/fix:

1. **Document** - Document the feature in @context/current-feature.md.
2. **Branch** - Create new branch for feature, fix, etc
3. **Implement** - Implement the feature/fix that I create in @context/current-feature.md
4. **Test** - Write/run **unit tests** for any new or changed **server action or utility** (`npm test`; see Testing below), then verify it works in the browser, then run `npm run build` and fix any errors
5. **Iterate** - Iterate and change things if needed
6. **Commit** - Only after build passes and everything works
7. **Merge** - Merge to main
8. **Delete Branch** - Delete branch after merge
9. **Review** - Review AI-generated code periodically and on demand.
10. Mark as completed in @context/current-feature.md and add the full history entry to `context/feature-history.md` (the archive; not auto-loaded). Keep only the newest entry in current-feature.md → History.

Do NOT commit without permission and until the build passes. If build fails, fix the issues first.

## Testing

Unit tests run on **Vitest** in the **node** environment. Scope is deliberately
narrow: **server actions (`actions/*.ts`) and utilities (`lib/*.ts`) only — not
React components** (no DOM/component tests).

- Commands: `npm test` (run once), `npm run test:watch`, `npm run test:coverage`.
- Test files are `*.test.ts`, **co-located** next to the code they cover. They are
  excluded from `next build` and `eslint` (see `tsconfig.json` / `eslint.config.mjs`),
  so a work-in-progress test never blocks the build.
- **Pure logic lives in `lib/`.** A `"use server"` file may only export async
  functions, so extract pure helpers, Zod schemas, and mapping functions into
  plain `lib/` modules (e.g. `lib/csv.ts`, `lib/schemas/*.ts`) and import them back
  into the action — then unit-test them directly (Zod via `.safeParse`), no mocking.
- **Action flows** are tested through their exported entry point with Supabase and
  `next/cache` mocked: `vi.mock("next/cache", ...)` for `revalidatePath`, and the
  chainable client stub in `tests/helpers/supabase-mock.ts` for `@/lib/supabase/server`.

## Branching

We will create a new branch for every feature/fix. Name branch **feature/[feature]** or **fix[fix]**, etc. Ask to delete the branch once merged.

## Commits

- Ask before committing (don't auto-commit)
- Use conventional commit messages (feat:, fix:, chore:, etc.)
- Keep commits focused (one feature/fix per commit)
- Never put "Generated With Claude" in the commit messages

## When Stuck

- If something isn't working after 2-3 attempts, stop and explain the issue
- Don't keep trying random fixes
- Ask for clarification if requirements are unclear

## Code Changes

- Make minimal changes to accomplish the task
- Don't refactor unrelated code unless asked
- Don't add "nice to have" features
- Preserve existing patterns in the codebase

## Code Review

Review AI-generated code periodically, especially for:

- Security (auth checks, input validation)
- Performance (unnecessary re-renders, N+1 queries)
- Logic errors (edge cases)
- Patterns (matches existing codebase?)