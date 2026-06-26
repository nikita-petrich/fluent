I want to build a personalized vocabulary learning app with Next.js and TypeScript.

FEATURES:
- Authentication: email/password login and signup (use localStorage for persistence in this prototype, no real backend yet — structured so it can be swapped for Supabase Auth later)
- Profile setup: first name, last name, profile picture
- Dashboard: learning statistics (daily streak, cards due today, progress per deck, recent activity) and an overview of all decks
- Vocabulary module with deck management and CSV import
- Three working learning modes per deck: flashcard, type mode, multiple choice

DECK STRUCTURE:
- Each deck has: name, native language (source), target language, optional description
- Language selection happens during deck creation (NOT in profile setup)
- Cards are scoped to one deck

CARD STRUCTURE:
Each card has these fields:
- word (target language)
- translation (direct translation, native language)
- synonym_1, synonym_2 (target language)
- example_1 + example_1_translation
- example_2 + example_2_translation
- example_3 + example_3_translation
- tags (optional, comma-separated)

CSV IMPORT:
- Users upload a CSV to populate a deck
- Required column order:
  word,translation,synonym_1,synonym_2,example_1,example_1_translation,example_2,example_2_translation,example_3,example_3_translation,tags
- All columns except `tags` are required; reject rows missing required fields (show row number)
- Skip duplicate words within the same deck (show warning)
- UTF-8, downloadable CSV template available on the import screen

LEARNING MODES (must actually work):
- Flashcard: show word, flip to reveal translation + synonyms + all three example sentences, self-rate (again / hard / good / easy)
- Type mode: show word, user types translation, check answer and mark correct/incorrect
- Multiple choice: show word, pick correct translation from 4 options
- Cards feed a simple spaced-repetition queue (harder/wrong cards return sooner)

PAGES (Next.js App Router routes):
- /login — login + signup forms, toggle between the two
- /profile/setup — first name, last name, profile picture (shown once after signup, editable later)
- / (dashboard) — stats (streak, cards due today, progress per deck, recent activity) + deck overview grid, entry point to each deck
- /decks/new — create deck: name, native language, target language, optional description
- /decks/[id] — deck detail: list of cards, CSV import button, buttons to start each learning mode
- /decks/[id]/import — CSV import: upload field, format hint, downloadable template, import result (added / skipped / errors)
- /decks/[id]/study — study session: active learning screen (flashcard / type / multiple choice), progress indicator, exit

TECHNICAL:
- Next.js (App Router) with TypeScript
- Tailwind CSS + shadcn/ui components
- All persistence via browser localStorage for now (wrap data access in a small service/hook layer so it can later be swapped for Supabase without touching the UI)
- Seed the app with mocked demo data: 2-3 example decks fully populated with cards, plus realistic dashboard statistics, so the UI looks alive on first load

UI:
- Use shadcn/ui defaults and the standard Supabase look — neutral palette, subtle borders, ~8px rounded corners, muted secondary text
- Login / signup as the standard Supabase auth boilerplate: a single centered Card on a neutral background, stacked label + input, full-width primary button, small "switch to signup/login" link below
- Clean and minimal overall, similar to Linear
- Responsive, works on mobile

BUILD ORDER:
Start with the dashboard (stats + deck overview) using the mocked data, then we'll build the vocabulary module (deck view, CSV import, and the three learning modes).