# 🗣️ Fluent

> **Everything you need to become fluent — in one app.**
> Fluent is a modular language-learning platform. Learners pick the area they want to train, and each area is a self-contained **module** inside the same app.

*Status: 📝 Planning · Type: Web SaaS · Monetization: Free, no tiers*

> ### 📦 Scope of this document
> Fluent is built **module by module**. This overview covers the **first module — Vocabulary** 📚: building per-language decks and training them with active recall + spaced repetition until words stick.
>
> The platform is intentionally designed so **further modules can be added later** (each plugging into the same shell, auth, and account). Those future modules are **out of scope here** and deliberately left out — this document describes the Vocabulary module only.

---

## 📑 Table of Contents

1. [The Problem](#-the-problem)
2. [Who It's For](#-who-its-for)
3. [Feature Overview](#-feature-overview)
4. [Data Model](#-data-model)
5. [How Spaced Repetition Works (SM-2)](#-how-spaced-repetition-works-sm-2)
6. [Architecture](#-architecture)
7. [Key User Flows](#-key-user-flows)
8. [CSV Import Spec](#-csv-import-spec)
9. [Routes / Pages](#-routes--pages)
10. [Tech Stack](#-tech-stack)
11. [Security (RLS)](#-security-row-level-security)
12. [UI / UX Guidelines](#-ui--ux-guidelines)
13. [Open Questions & Decisions to Lock](#-open-questions--decisions-to-lock)
14. [Suggested Build Phases](#-suggested-build-phases)

---

## 🎯 The Problem

> *Scope: the **Vocabulary module**.*

Language learners collect vocabulary in scattered, **passive** places:

| Where words go | Why they're forgotten |
| --- | --- |
| 📝 Random notes apps | No review, no structure |
| 📊 Spreadsheets | Built once, never opened again |
| 🃏 Rigid flashcard apps | No personal context, fixed formats |
| 🔍 One-off lookups | Translated once, gone tomorrow |

The common thread: **no structured repetition**, so words never move into long-term memory.

**The Vocabulary module's answer:** one personalized hub where learners build their *own* decks — from words they actually encounter in a book, a show, or a trip — and drill them with active recall + spaced repetition.

---

## 👥 Who It's For

| Persona | Need | What Fluent gives them |
| --- | --- | --- |
| 🧭 **Self-directed Learner** | Study real words they meet, not generic lists | Personal decks, rich cards with context sentences |
| 🌍 **Multi-language Learner** | Keep several languages cleanly separate | Per-deck language pairs, parallel decks |
| 📅 **Structured Studier** | Consistent daily progress | "Due today", streaks, per-deck progress |
| 📥 **Importer** | Move an existing spreadsheet in fast | CSV bulk import with a template |

---

## ✨ Feature Overview

> *These features make up the **Vocabulary module**.*

```mermaid
mindmap
  root((Vocabulary Module))
    Decks
      One language pair each
      New / Learning / Mastered progress
    Cards
      Word + translation
      2 synonyms
      3 example sentences
      Tags
    CSV Import
      Template download
      Validation + dedupe
      Added / Skipped / Errors
    Learning Modes
      Flashcard
      Type
      Multiple choice
    Dashboard
      Streak
      Due today
      Per-deck progress
      Recent activity
    Account
      Email/password auth
      Profile
      Dark mode
```

### 🗂️ A. Decks
Each deck is scoped to **one language pair**, chosen at deck creation (not in the profile) so multiple languages run in parallel.

- `name` — e.g. "Spanish A1", "JLPT N5 Verbs"
- `sourceLanguage` (native) · `targetLanguage` (learning) · `description` (optional)
- Shows a progress breakdown: **new / learning / mastered**

### 🃏 B. Cards
One card belongs to exactly **one deck** and is rich by design:

| Field | Notes |
| --- | --- |
| `word` | target language |
| `translation` | native language |
| `synonym1`, `synonym2` | target language |
| `example1`–`example3` + their `*Translation` | three sentences, each with a translation |
| `tags` | optional, comma-separated, used for filtering |

Created manually **or** bulk-imported via CSV. Editable and deletable.

### 📥 C. CSV Import
See the full [CSV Import Spec](#-csv-import-spec) below.

### 🎓 D. Learning Modes
All three are backed by the **same SM-2 spaced-repetition queue**:

| Mode | Prompt | Action |
| --- | --- | --- |
| 🔄 **Flashcard** | Show word → flip to reveal translation + synonyms + all 3 examples | Self-rate: *again / hard / good / easy* |
| ⌨️ **Type** | Show word | User types translation → checked correct/incorrect |
| 🔢 **Multiple choice** | Show word | Pick correct translation from 4 options |

### 📊 E. Dashboard
- 🔥 Daily streak (consecutive days with ≥1 session)
- 📌 Cards due today (across all decks)
- 📈 Progress per deck (new / learning / mastered)
- 🕒 Recent activity

### 🔐 F. Authentication
Email/password via **Supabase Auth**.

### ⚙️ G. Other
Profile (first/last name, avatar) · tag filtering · edit/delete cards · edit/rename/delete decks · optional dark mode (light default).

---

## 🗃️ Data Model

```mermaid
erDiagram
    PROFILE ||--o{ DECK : owns
    PROFILE ||--o{ TAG : owns
    PROFILE ||--o{ STUDYSESSION : logs
    DECK    ||--o{ CARD : contains
    DECK    ||--o{ STUDYSESSION : "studied in"
    CARD    ||--o{ CARDTAG : tagged
    TAG     ||--o{ CARDTAG : applies

    PROFILE {
        uuid id PK "= auth.users.id"
        string firstName
        string lastName
        string avatarUrl
        datetime createdAt
    }
    DECK {
        uuid id PK
        uuid userId FK
        string name
        string sourceLanguage
        string targetLanguage
        string description "optional"
        datetime createdAt
        datetime updatedAt
    }
    CARD {
        uuid id PK
        uuid deckId FK
        string word
        string translation
        string synonym1
        string synonym2
        string example1
        string example1Translation
        string example2
        string example2Translation
        string example3
        string example3Translation
        float easeFactor "SR state"
        int interval "days until next review"
        int repetitions
        datetime dueDate
        datetime lastReviewedAt
        string status "new | learning | mastered"
        datetime createdAt
        datetime updatedAt
    }
    TAG {
        uuid id PK
        uuid userId FK
        string name "scoped per user"
    }
    CARDTAG {
        uuid cardId FK
        uuid tagId FK
    }
    STUDYSESSION {
        uuid id PK
        uuid userId FK
        uuid deckId FK
        string mode "flashcard | type | multiple_choice"
        datetime startedAt
        int cardsReviewed
        int correctCount
    }
```

**Model notes & conventions**

- 🔑 `PROFILE.id` is **1:1 with `auth.users.id`**. Email + password live in `auth.users`, never duplicated here.
- 🐍➡️🐫 CSV uses snake_case (`synonym_1`); DB columns are camelCase (`synonym1`). Map on import.
- 🏷️ **Tags are per-user**, so the same name never collides across accounts. Cards link to tags through the `CARDTAG` join table (many-to-many).
- 🧠 Spaced-repetition state (`easeFactor`, `interval`, `repetitions`, `dueDate`, `lastReviewedAt`, `status`) lives **on the card**.
- 🧾 `STUDYSESSION` powers streak, stats, and recent activity.

---

## 🧠 How Spaced Repetition Works (SM-2)

Cards rated **easy** come back later; cards rated **hard** or answered **wrong** come back sooner. This is the classic [SM-2 algorithm](https://en.wikipedia.org/wiki/SuperMemo#Description_of_SM-2_algorithm) from SuperMemo (the same family Anki uses).

```mermaid
stateDiagram-v2
    [*] --> New
    New --> Learning : first review
    Learning --> Learning : wrong / hard (returns sooner)
    Learning --> Mastered : interval grows past threshold
    Mastered --> Learning : lapse (answered wrong)
    Mastered --> [*]
```

**Per-review update (SM-2 sketch):**

1. User rates the card → quality `q` (`again=0/1`, `hard=3`, `good=4`, `easy=5`).
2. If `q < 3` → **lapse**: `repetitions = 0`, `interval = 1 day` (card returns soon).
3. If `q ≥ 3` → advance: `interval` grows (`1 → 6 → interval × easeFactor`), `repetitions++`.
4. `easeFactor` is nudged up/down based on `q` (floor ~1.3).
5. `dueDate = now + interval`, set `lastReviewedAt`, recompute `status`.

> 💡 **Status mapping** (suggested): `new` = never reviewed · `learning` = reviewed but `interval` below a "mastered" threshold (e.g. < 21 days) · `mastered` = `interval` ≥ threshold and a healthy ease. Lock the exact threshold during build.

---

## 🏛️ Architecture

```mermaid
flowchart TD
    subgraph Client["🖥️ Browser"]
        UI["Next.js App Router<br/>React + shadcn/ui + Tailwind"]
    end

    subgraph Next["▲ Next.js Server"]
        SSR["SSR Pages"]
        Actions["Server Actions / API Routes<br/>(decks · cards · CSV import · study state)"]
    end

    subgraph Supabase["🟩 Supabase (Cloud)"]
        Auth["Auth<br/>(email/password)"]
        DB[("PostgreSQL<br/>+ Row Level Security")]
        Storage["Storage<br/>(avatars)"]
    end

    UI -->|navigations| SSR
    UI -->|mutations| Actions
    SSR --> DB
    Actions --> DB
    Actions --> Auth
    UI --> Auth
    Actions --> Storage
    DB -. enforces .-> RLS["🔒 RLS: users see only their own rows"]
```

One codebase / one repo. TypeScript end-to-end. Data access via the **Supabase client** (`lib/supabase/*`) — **no ORM** (decision locked; see `coding-standards.md` → Database).

> ⚠️ **Migrations only.** Never push schema changes directly to the database. Author migrations, run in **dev**, then **prod**.

---

## 🔁 Key User Flows

**Onboarding → first study**

```mermaid
flowchart LR
    A["Sign up<br/>/login"] --> B["Profile setup<br/>/profile/setup"]
    B --> C["Dashboard<br/>/"]
    C --> D["Create deck<br/>/decks/new"]
    D --> E{Add cards?}
    E -->|Manually| F["Deck detail<br/>/decks/[id]"]
    E -->|CSV| G["Import<br/>/decks/[id]/import"]
    G --> F
    F --> H["Study<br/>/decks/[id]/study"]
    H --> C
```

**A single study review**

```mermaid
flowchart TD
    Q["Pull next due card<br/>from SR queue"] --> M{Mode}
    M -->|Flashcard| F["Show word → flip →<br/>self-rate again/hard/good/easy"]
    M -->|Type| T["Show word → type answer →<br/>auto-check correct/incorrect"]
    M -->|Multiple choice| C["Show word →<br/>pick from 4 options"]
    F --> U["Update SM-2 state<br/>(easeFactor, interval, dueDate, status)"]
    T --> U
    C --> U
    U --> N{More due?}
    N -->|Yes| Q
    N -->|No| E["Session complete →<br/>log StudySession, update streak"]
```

---

## 📥 CSV Import Spec

Users upload a UTF-8 CSV to populate a deck. **Exact column order required:**

```csv
word,translation,synonym_1,synonym_2,example_1,example_1_translation,example_2,example_2_translation,example_3,example_3_translation,tags
```

**Rules**

- ✅ Header row must match these column names exactly.
- ✅ All columns **except `tags`** are required → rows missing a required field are **rejected with a row-number error**.
- ♻️ Duplicate cards (same `word` within the same deck) are **skipped with a warning**.
- 🔤 Encoding: **UTF-8**.
- ⬇️ A downloadable **CSV template** is offered on the import screen.
- 📋 Result summary shows: **added / skipped / errors**.

```mermaid
flowchart LR
    U["Upload CSV"] --> P["Parse + validate header"]
    P -->|bad header| X1["Reject file"]
    P -->|ok| R["Per row checks"]
    R -->|missing required| E["❌ error (row #)"]
    R -->|duplicate word| S["⚠️ skipped"]
    R -->|valid| A["✅ added"]
    E --> SUM["Summary: added / skipped / errors"]
    S --> SUM
    A --> SUM
```

---

## 🧭 Routes / Pages

| Route | Purpose |
| --- | --- |
| `/login` | Login + signup (toggle) |
| `/profile/setup` | First name, last name, profile picture |
| `/` | Dashboard (streak, due today, per-deck progress, recent activity) |
| `/decks/new` | Create deck (name + language pair + description) |
| `/decks/[id]` | Deck detail (card list, tag filter, import button, start modes) |
| `/decks/[id]/import` | CSV import |
| `/decks/[id]/study` | Focused study session |

---

## 🧱 Tech Stack

| Layer | Choice | Docs |
| --- | --- | --- |
| Framework | **Next.js** (App Router) / React, SSR + client components | [nextjs.org/docs](https://nextjs.org/docs) |
| Language | **TypeScript** | [typescriptlang.org/docs](https://www.typescriptlang.org/docs/) |
| Backend | API routes / **server actions** (decks, cards, CSV, study state) | [Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations) |
| Database | **Supabase** (PostgreSQL, cloud) | [supabase.com/docs](https://supabase.com/docs) |
| Data access | **Supabase client** — no ORM (decision locked) | [supabase-js](https://supabase.com/docs/reference/javascript) |
| Auth | **Supabase Auth** (email/password) | [Auth docs](https://supabase.com/docs/guides/auth) |
| Styling | **Tailwind CSS** + **shadcn/ui** | [tailwindcss.com](https://tailwindcss.com/docs) · [ui.shadcn.com](https://ui.shadcn.com) |
| Testing | **Vitest** (node env) — unit tests for server actions + utilities, not components | [vitest.dev](https://vitest.dev) |

- 🗂️ One codebase / one repo.
- 🚫 **No AI features for now** — vocabulary is user-entered or CSV-imported.
- 💸 **No monetization** — completely free, no paid tiers, no usage limits, no payment integration.

---

## 🔒 Security (Row Level Security)

RLS is **enabled on every table** so users can only read/write their own data.

```mermaid
flowchart LR
    user(("auth.uid()")) --> profile["PROFILE.id = auth.uid()"]
    profile --> deck["DECK.userId = auth.uid()"]
    deck --> card["CARD via deck ownership"]
    card --> cardtag["CARDTAG via card → deck"]
    profile --> tag["TAG.userId = auth.uid()"]
    profile --> session["STUDYSESSION.userId = auth.uid()"]
```

- Direct owner checks on `PROFILE`, `DECK`, `TAG`, `STUDYSESSION` (`userId = auth.uid()`).
- `CARD` is owned **transitively** through its deck → policy joins `CARD → DECK`.
- `CARDTAG` is owned transitively through its card → deck. Don't forget a policy here — join tables are easy to leave open.

---

## 🎨 UI / UX Guidelines

**Use shadcn/ui out of the box — do not build a custom theme.**

- Keep shadcn's default **style, base color, and radius**; use components (Button, Card, Input, Dialog…) as-is.
- Clean typography, generous whitespace, default **neutral palette**.
- **Light mode default**, dark mode optional (shadcn's built-in dark mode).
- Restrict custom CSS to **layout only** (spacing, grid) — leave component appearance to shadcn.

**Screenshots**

Refer to the screenshots below as a base for the dashboard. It does not have to be exact. Use it as a reference:

- @context/screenshots/dashboard.png
- @context/screenshots/landing-page.png

**Layout**

| Screen | Shape |
| --- | --- |
| Auth | Centered single shadcn Card on neutral bg · stacked Label + Input · full-width Button · switch login/signup link |
| Dashboard | Stats row on top (streak, due today) · deck grid below |
| Deck detail | Card list + tag filter · CSV import button · start-mode buttons |
| Study | Focused single-card screen · progress indicator · exit |

**Responsive (Tailwind sm / md / lg)**

- 📱 Deck grid reflows: **1 col phone → 2 tablet → 3+ desktop**.
- 👆 Study is single-column and touch-friendly everywhere (large tap targets for rating + MC options).
- 🍔 Nav collapses into a drawer / hamburger on phone & tablet.
- 📐 Forms and the auth card stay readable on narrow screens (full-width inputs, no horizontal scroll).

**Micro-interactions**

- 🔄 Smooth card flip in flashcard mode.
- ✨ Hover states on deck and card elements.
- 🔔 Toast notifications (import done, card saved).
- ⏳ Loading skeletons.

---

## ❓ Open Questions & Decisions to Lock

Things worth nailing down before/early in the build — surfaced from a review of the notes:

| # | Decision | Why it matters |
| --- | --- | --- |
| 1 | ✅ **Locked: Supabase client, no ORM** (Supabase) | Resolved. Schema authoring, types, and migrations all go through Supabase — see `coding-standards.md` → Database. |
| 2 | **Type-mode answer matching** | Exact match is harsh. Define: trim whitespace, case-insensitive, accent-insensitive? Accept either synonym/translation? |
| 3 | **Multiple-choice distractors** | The 3 wrong options presumably come from other cards in the deck → needs ≥4 cards. Decide fallback when a deck is too small. |
| 4 | **"Mastered" threshold** | Exact `interval`/ease cutoff that flips `learning → mastered`. |
| 5 | **Streak timezone** | "Consecutive days" depends on the user's local day boundary. Store/compute against which timezone? |
| 6 | **Required CSV fields** | Spec requires 2 synonyms + 3 full example pairs on *every* row — quite strict for bulk import. Confirm this is intended vs. making examples/synonyms optional. |
| 7 | **Avatar storage** | Supabase Storage bucket + RLS for profile pictures. |
| 8 | **Profile-setup gating** | Is `/profile/setup` mandatory before reaching the dashboard, or skippable? |
| 9 | **Module-readiness (routes & schema)** | Fluent is module-based and more modules come later. Decide now whether to namespace this module's routes (e.g. `/vocab/...`) and tables, and how the dashboard/shell will host multiple modules — so adding the next module later doesn't require a refactor. *(Other modules are out of scope for this doc.)* |

---

## 🚦 Suggested Build Phases

```mermaid
flowchart LR
    P1["1 · Foundation<br/>Next.js + Supabase + Auth<br/>Schema + migrations + RLS"]
    P2["2 · Decks & Cards<br/>CRUD + tag filter<br/>manual card entry"]
    P3["3 · CSV Import<br/>template · validate · dedupe"]
    P4["4 · Study Engine<br/>SM-2 queue + 3 modes<br/>StudySession logging"]
    P5["5 · Dashboard<br/>streak · due today · progress"]
    P6["6 · Polish<br/>dark mode · skeletons · toasts<br/>responsive pass"]
    P1 --> P2 --> P3 --> P4 --> P5 --> P6
```

| Phase | Deliverable |
| --- | --- |
| **1 · Foundation** | Repo, Next.js App Router, Supabase project, email/password auth, schema via migrations, RLS on every table |
| **2 · Decks & Cards** | Deck CRUD, manual card CRUD, tag filtering, deck progress counts |
| **3 · CSV Import** | Template download, validation with row errors, duplicate skipping, result summary |
| **4 · Study Engine** | SM-2 queue, flashcard / type / multiple-choice modes, session logging |
| **5 · Dashboard** | Streak, due-today, per-deck progress, recent activity |
| **6 · Polish** | Dark mode, loading skeletons, toasts, full responsive pass |

---

<sub>📄 `project-overview.md` — living document. Update freely as decisions get locked.</sub>