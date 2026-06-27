# Section 5 Prompts

## Fluent Prototype Prompt
```text
I want to prototype a dashboard UI for my SaaS. I am going to give you the entire project overview. From that, I want you to create ONLY a mockup of the dashboard. It should not function other than visual elements. This is only to create the basic UI.
I will paste the project overview below to use as a reference for the design. Again, you are NOT creating the project as a whole but only the dashboard UI. Things like the collapsible sidebar, the stats row (daily streak and cards due today), the main grid of decks with their new/learning/mastered progress, and the card drawer, etc. Add dummy data for decks and cards. Use shadcn/ui (new-york style, neutral base, Lucide icons) to match the repo. Also, make it responsive.
## Project Overview
<!--PASTE PROJECT-OVERVIEW.md-->
```

## Iterating The Prototype
```text
In the top bar. Remove the user avatar and settings icon and put them in the bottom left in the sidebar. Remove the notification icon. Move the new card button to the right of the top bar.
```
```text
Let's move the settings gear icon to the right of the user data and remove the text "settings". Move the new deck button next to the new card button. There is also a white bar above the user area and new deck button. Remove that.
```
```text
The color codes for card status are important. We need the card items to have a border in their status color (new / learning / mastered). The deck cards should have the border color of whichever status is most common among that deck's cards.
```
```text
Remove the large icon from the deck cards and add small status icons for each card status present in that deck (new / learning / mastered). Put them on the bottom left.
```
```text
In the card drawer there are two close icons. Fix that. Also, in each example sentence, highlight the target word and show its translation clearly beneath in muted text.
```

## Mock Data Prompt
```text
We need a single source of truth for mock data to use for the dashboard UI until we implement the database. Read @context/project-overview.md and look at @context/screenshots/dashboard.png to see the data structure.
Create a new file at lib/mock-data.ts and create a simple data structure for the dashboard UI. It should include decks (each with a name, language pair, and new/learning/mastered counts), cards (each belonging to a deck, with word, translation, two synonyms, three example sentences with translations, and a status), and a user for the current logged in user, plus the dashboard stats (current streak and cards due today). Do not make this too complex. It is only for displaying data in the dashboard like the screenshot. Do not create helper methods, just a simple data file to import.
```

## First Feature (Dashboard Layout) Prompt
```text
Update the @context/current-feature.md to add the feature from @context/features/dashboard-phase-1-spec.md and set the status to "In Progress".
```
```text
Open a new feature branch and implement the feature in the @context/current-feature.md file.
```
```text
Set the current feature in @context/current-feature.md to completed, remove the info and add it to the history.
```

## Commit, Merge & Push Branch
```text
Commit to the feature branch, merge to main, delete the feature branch and push to remote.
```
```text
Create a new branch and implement the feature in the @context/current-feature.md file
```
```text
Mark this feature as completed then commit, merge and push
```