# Coding Standards

## TypeScript

- Strict mode enabled
- No `any` types - use proper typing or `unknown`
- Define interfaces for all props, API responses, and data models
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

## Tailwind CSS v3

**This project uses Tailwind CSS v3** (`tailwindcss@^3.4.1`) with JS-based configuration.

- Theme config lives in **`tailwind.config.ts`** — **do not delete it** (shadcn/ui depends on it).
- `app/globals.css` uses the v3 directives `@tailwind base; @tailwind components; @tailwind utilities;`
  and defines design tokens as **HSL CSS variables** under `@layer base` (shadcn new-york preset).
- Add colors/tokens by extending `theme.extend` in `tailwind.config.ts` **and** the CSS variables in
  `app/globals.css`.
- Do **not** use a v4 `@theme { ... }` block or `@import "tailwindcss";` — that is v4-only syntax and
  is not used here. (A move to v4 would be a deliberate migration task, not a default.)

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

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible

## Shadcn/ui

- Use only the shadcn CLI to generate new components, not hand-written