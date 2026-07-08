---
name: upcoming-vocab-schema
description: context/features/04-vocabulary-schema.md plans renaming profile→profiles and adding vocab_* tables — don't flag current singular `profile` naming as a bug until this lands
metadata:
  type: project
---

Found `context/features/04-vocabulary-schema.md` (untracked in git as of 2026-07-08) documenting the next planned feature: standing up `vocab_decks`, `vocab_cards`, `vocab_tags`, `vocab_card_tags`, `vocab_study_sessions` tables (snake_case, `vocab_` prefix to namespace this module for future Fluent modules), generating `lib/database.types.ts`, and — notably — **renaming the existing `profile` table to plural `profiles`** to match the new tables' owner-anchor convention.

**Why this matters for scanning:** the current schema (`supabase/migrations/20260706120326_create_profile_table.sql`) uses the singular `public.profile`. That's intentional and current, not a bug — don't flag naming inconsistency against the plural convention this doc describes until a migration actually performs the rename.

**How to apply:** when this feature lands (check `context/current-feature.md` history for a "Vocabulary Schema" entry), re-scan the new migration against the RLS patterns it specifies (transitively-owned tables via `EXISTS` joins for `vocab_cards`/`vocab_card_tags`, wrapped `(select auth.uid())`, hardened `vocab_card_tags` INSERT `WITH CHECK` on both card and tag ownership) — these are exactly the join-table RLS gaps the scanner persona is told to watch for, and this doc shows the project is already aware of them.
