# Landing Page

## Goal

Replace the default Next.js + Supabase starter page at `/` with Fluent's own
public landing page. It should explain that Fluent is a personalized
vocabulary-learning app — build your own decks and drill them with active recall
and spaced repetition until words stick — and drive visitors to sign up.

Presentational only: no schema, auth, proxy, or system-design changes, and no new
dependencies.

## Requirements

- Public route at `/`, replacing the starter template (logos, "Next steps"
  tutorial, Deploy button).
- Auth-aware nav: "Fluent" wordmark plus actions that read the session with the
  server Supabase client; logged-out shows Sign in / Get started, logged-in shows
  "Go to dashboard". Wrap in `<Suspense>` so `cacheComponents` doesn't statically
  cache a per-user value; fall back to `EnvVarWarning` when env vars are missing.
- Hero section: pill tagline, headline, subcopy, two CTAs, and a decorative icon row.
- Feature highlights: 4-card grid — Personal decks, Spaced repetition (SM-2),
  Three study modes, CSV import.
- How it works: 3 numbered steps — create a deck → add/import cards → study with
  spaced repetition.
- Coming soon modules: Vocabulary marked "Live"; Grammar / Listening / Speaking
  marked "Coming soon" (display-only, non-interactive).
- Final CTA band: closing line plus sign-up button.
- Footer: "Fluent" wordmark, tagline, and theme switcher.
- Links: primary CTA → `/auth/sign-up`; secondary CTA → `/auth/login`; logged-in
  nav → `/protected`.
- shadcn/ui (new-york, neutral) out of the box — compose existing primitives, no
  custom theme. Light mode default, dark mode via the existing `ThemeSwitcher`.
- Responsive grids: feature cards 1 → 2 → 4 cols; steps 1 → 3 cols; modules 2 → 4
  cols. Custom CSS limited to layout only.
- Content is static — no DB queries beyond the nav's auth check.
- `npm run build` passes; all sections render and reflow with no horizontal scroll
  on mobile.
