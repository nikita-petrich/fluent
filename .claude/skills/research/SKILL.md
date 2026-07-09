---
name: research
description: Run a research task to generate documentation
argument-hint: <prompt-name>
---

## Task

Execute research task: $ARGUMENTS

---

### Instructions

1. If no argument provided, error: "Usage: /research <prompt-name>"
2. Look for the prompt file at `context/research/{$ARGUMENTS}.md`
3. If not found, error: "Prompt file not found at context/research/{$ARGUMENTS}.md"
4. Read the prompt file, which should contain:
   - **Output**: Where to write results (e.g., `docs/sm2-study-engine.md`)
   - **Research**: What to investigate
   - **Include**: Specific details to capture
   - **Sources**: What files/tools to use
5. Execute the research with the tools that fit this project:
   - Read Fluent's code and docs — Supabase migrations under `supabase/migrations/`,
     the Supabase client factories in `lib/supabase/*`, server actions in `actions/*`,
     `types/*`, `app/` routes/components, and the `context/*` docs. (No ORM, no Prisma;
     imports resolve from the repo root via `@/*` — there is no `src/` directory.)
   - Inspect the database with the **Supabase MCP** (`supabase` server, pinned to the
     `fluent` project) — `list_tables`, `execute_sql`, `get_advisors`. Development data
     only, read-only; never target production and never touch the shared
     `irregular_verbs` / `user_progress` tables (see CLAUDE.md).
   - Use the **Context7 MCP** for current library/framework/API docs (Next.js, Supabase,
     shadcn, etc.) instead of relying on memory.
   - Search the codebase for existing patterns; use subagents for thorough exploration.
6. Write findings to the **Output** path from the prompt file.
7. Summarize what was discovered.

---

### Rules

- This command produces DOCUMENTATION only.
- Do NOT modify source code files.
- Do NOT run migrations or any Supabase write/DDL — research is read-only.
- Do NOT create branches or commits.
- Output should go to `docs/` unless the prompt file's **Output** says otherwise.
- Use subagents for thorough exploration if needed.
