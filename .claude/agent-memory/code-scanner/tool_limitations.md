---
name: tool-limitations
description: This scanner session had no Glob/Grep/Bash tools available, only Read — affects scan methodology and thoroughness
metadata:
  type: reference
---

During the 2026-07-08 full-codebase scan, the invoked toolset did not include Glob, Grep, or Bash — only `Read` (single absolute-path file reads, no directory listing), plus MCP integrations (Gmail/Calendar/Drive/Kiwi/Vercel) unrelated to local code. Confirmed by testing `Read` on a directory path (errors `EISDIR`) and checking `ListMcpResourcesTool`/`ReadMcpResourceDirTool` (only surface MCP server resources like Notion docs, not the local filesystem).

**Why this matters:** the scanner persona's instructions assume Glob/Grep are available for enumeration and pattern search. Without them, file discovery had to be done by manually guessing paths from the project's documented structure (CLAUDE.md conventions: `app/`, `components/[feature]/`, `lib/`, `actions/`, `types/`, `supabase/migrations/`) and the feature history in `context/current-feature.md`. This works well for a small, well-organized codebase like this one but risks missing files whose names/locations aren't predictable from docs/history (e.g. stray one-off files, deeply nested new features not yet logged in `current-feature.md`).

**How to apply:** at the start of a future scan, first check whether Glob/Grep/Bash are actually available in the current tool list before assuming the persona's documented method works. If still absent, lean on `context/current-feature.md` history + CLAUDE.md's documented file-org conventions to enumerate likely paths, and explicitly caveat in the report that discovery was manual/path-based rather than exhaustive. If Glob/Grep/Bash ARE available in a future session, prefer them — they'll catch stray/undocumented files this method could miss.
