interface Step {
  title: string;
  description: string;
}

const STEPS: Step[] = [
  {
    title: "Create a deck",
    description:
      "Pick your language pair and name your deck — Spanish A1, JLPT N5 Verbs, whatever you're working on.",
  },
  {
    title: "Add or import cards",
    description:
      "Add cards by hand with translations, synonyms, and example sentences — or bulk-import a CSV.",
  },
  {
    title: "Study with spaced repetition",
    description:
      "Review what's due across your decks each day, and watch words move from new to mastered.",
  },
];

export function HowItWorksSection() {
  return (
    <section className="flex flex-col gap-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          How it works
        </h2>
        <p className="max-w-2xl text-muted-foreground">
          From an empty deck to daily review in three steps.
        </p>
      </div>

      <ol className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex flex-col items-start gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground">
              {i + 1}
            </span>
            <h3 className="text-lg font-semibold">{step.title}</h3>
            <p className="text-muted-foreground">{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
