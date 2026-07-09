# Coding Standards

## TypeScript

- Strict mode enabled
- No `any` types - use proper typing or `unknown`
- **Prefer `type` aliases over `interface`** for all props, API responses, and data
  models. Reserve `interface` for the rare cases that genuinely need declaration
  merging or `extends` against a third-party interface.
- Use type inference where obvious, explicit types where helpful

## React

- Functional components only (no class components)
- Use hooks for state and side effects
- Keep components focused - one job per component
- Extract reusable logic into custom hooks
- Don't build ui component from scratch. Use always Shadcn/ui components instead 

## Next.js

- Server components by default
- Only use `'use client'` when needed (interactivity, hooks, browser APIs)
- Use Server Actions for form submissions and simple mutations
- Use API routes when you need:
  - Webhooks (Stripe, GitHub, etc.)
  - File uploads with progress tracking
  - Long-running operations
  - Specific HTTP status codes or headers
  - Endpoints for future mobile/CLI clients
  - Third-party integrations
- Otherwise, fetch data directly in server components
- Dynamic routes for item/collection pages

## Tailwind CSS v4

**This project uses Tailwind CSS v4** (`tailwindcss@^4`) with **CSS-first configuration** —
there is **no `tailwind.config.ts`** (it was removed in the v3→v4 migration).

- All config lives in **`app/globals.css`**:
  - `@import "tailwindcss";` (single import — replaces the old `@tailwind base/components/utilities`).
  - `@plugin "tailwindcss-animate";` loads the animation plugin (no JS `plugins` array anymore).
  - `@custom-variant dark (&:is(.dark *));` drives class-based dark mode.
  - The `@theme { ... }` block maps design tokens to Tailwind colors
    (e.g. `--color-primary: hsl(var(--primary));`), and the **HSL CSS variables** themselves
    (the `--primary: 0 0% 9%` triplets) live under `@layer base` in `:root` / `.dark`
    (shadcn new-york preset).
- **Add colors/tokens** by adding the raw HSL variable under `@layer base` **and** the matching
  `--color-*` entry in the `@theme` block — both in `app/globals.css`. Do not recreate a JS config.
- PostCSS uses **`@tailwindcss/postcss`** (in `postcss.config.mjs`); `autoprefixer` is no longer needed.
- Mind the **v4 utility renames** when writing classes: `shadow` → `shadow-sm`, old `shadow-sm` →
  `shadow-xs`, `outline-none` → `outline-hidden`, `bg-gradient-*` → `bg-linear-*`, leading-bang
  important (`!leading-tight`) → trailing-bang (`leading-tight!`), and arbitrary CSS-var values
  `[--x]` → `(--x)`.

## File Organization

The import alias `@/*` maps to the **repo root** — there is **no `src/` directory**.

- Components: `components/[feature]/ComponentName.tsx` (shadcn primitives in `components/ui/`)
- Pages/routes: `app/[route]/page.tsx`
- Server Actions: `actions/[feature].ts` (or co-located with the route that uses them)
- Types: `types/[feature].ts`
- Lib/Utils: `lib/[utility].ts` (Supabase clients in `lib/supabase/`)

## Naming

- Components: PascalCase (`ItemCard.tsx`)
- Files: kebab-case
- Functions: camelCase
- Constants: SCREAMING_SNAKE_CASE
- Types/Interfaces: PascalCase (no prefix)

## Styling

- Tailwind CSS for all styling
- Use shadcn/ui components where applicable
- No inline styles
- Dark mode first, light mode as option

## Database

- **Supabase (PostgreSQL) only** — no ORM. Access via the `lib/supabase/*` client
  factories; generate types with `supabase gen types typescript`.
- **RLS on every table.** Restrict rows to their owner (`user_id = auth.uid()`, or via the
  owning deck for `card` / `card_tag`); `TO authenticated` is not authorization. UPDATE
  policies need both `USING` and `WITH CHECK`.
- **Schema via migrations only** — never change prod schema directly. Iterate with
  `execute_sql` (MCP) / `supabase db query`, generate the migration when ready, apply dev → prod.
- Consult the installed `supabase` and `supabase-postgres-best-practices` skills for any DB work.

## Data Fetching

- Server components fetch directly with the Supabase **server** client (`lib/supabase/server.ts`)
- Client components use Server Actions (or the browser client for reads inside `"use client"`)
- Validate all inputs with Zod

## Error Handling

- Use try/catch in Server Actions
- Return `{ success, data, error }` pattern from actions
- Display user-friendly error messages via toast

## Testing

- **Vitest**, **node** environment. Test **server actions and utilities only — never
  React components.** Commands: `npm test`, `npm run test:watch`, `npm run test:coverage`.
- Test files are kebab-case `*.test.ts`, **co-located** with the code they cover. They're
  excluded from `next build` and `eslint`, so they never gate the build/lint.
- **Pure logic belongs in `lib/`.** A `"use server"` file may only export async functions,
  so extract pure helpers, Zod schemas, and mapping functions into plain `lib/` modules
  (`lib/csv.ts`, `lib/schemas/*.ts`) and import them back — then unit-test them directly.
- Test **Zod schemas** via `.safeParse` (no mocking). Test **action flows** through their
  exported entry point with `next/cache` and the Supabase client mocked; shared mocks live
  in `tests/helpers/` (`supabase-mock.ts`).

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible

## Shadcn/ui

- Use only the shadcn CLI to generate new components, not hand-written