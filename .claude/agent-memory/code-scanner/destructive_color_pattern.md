---
name: destructive-color-pattern
description: Auth form error text uses hardcoded text-red-500 instead of the theme's text-destructive token — recurring minor inconsistency in starter-template-derived files
metadata:
  type: project
---

`components/login-form.tsx`, `components/sign-up-form.tsx`, `components/forgot-password-form.tsx`, and `components/update-password-form.tsx` (all inherited near-unmodified from the Supabase/Next.js starter template) render form errors with `<p className="text-sm text-red-500">`. Elsewhere in the codebase (`components/app/profile-form.tsx`), error text correctly uses the semantic `text-destructive` token from `app/globals.css`'s `@theme` block, which adapts between light/dark mode.

**Why:** `text-red-500` is a raw Tailwind color, not one of the project's shadcn design tokens — it bypasses the theme system coding-standards.md mandates ("Tailwind CSS for all styling... dark mode first").

**How to apply:** flag as Low/Medium when scanning these four files if unchanged. If a future feature touches these auth forms, suggest swapping to `text-destructive` in the same pass. Low priority to fix proactively since it's cosmetic and these are rarely-touched starter files — but worth a one-line note if the user does auth-form work for another reason.
