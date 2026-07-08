---
name: starter-template-dead-code
description: Orphaned Next.js+Supabase starter-template files never cleaned up after the Landing Page feature replaced app/page.tsx — check if still present in future scans
metadata:
  type: project
---

As of the 2026-07-08 scan, these files from the original `create-next-app` Supabase starter template are still present but appear to have zero references anywhere in the active app (`app/`, `components/landing/`, `components/app/`, auth forms):

- `components/hero.tsx` (starter homepage hero, uses `NextLogo`/`SupabaseLogo`)
- `components/deploy-button.tsx`
- `components/next-logo.tsx`
- `components/supabase-logo.tsx`
- `components/tutorial/` (whole dir: `fetch-data-steps.tsx`, `code-block.tsx`, `connect-supabase-steps.tsx`, `sign-up-user-steps.tsx`, `tutorial-step.tsx`)

**Why:** these were almost certainly wired into the original starter's `app/page.tsx` before the 2026-06-28 "Landing Page" feature (see `context/current-feature.md` history) fully replaced the homepage with `components/landing/*`. Nobody went back to delete the now-orphaned files.

Note: `components/env-var-warning.tsx` is NOT dead — it's actively imported by `components/landing/landing-header.tsx` when `hasEnvVars` is false. Don't flag that one.

**How to apply:** in future scans, check whether these files are still present. If gone, remove this memory (issue resolved). If still present, it's safe to re-flag as a Medium code-quality/dead-code finding — re-verify via Grep (if available in that session) that nothing imports `Hero`, `DeployButton`, `NextLogo`, `SupabaseLogo`, `TutorialStep`, `CodeBlock`, `FetchDataSteps`, `ConnectSupabaseSteps`, or `SignUpUserSteps` before recommending deletion.
