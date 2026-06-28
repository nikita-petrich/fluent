import {
  GraduationCap,
  Layers,
  type LucideIcon,
  Repeat,
  Upload,
} from "lucide-react";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: Layers,
    title: "Personal decks",
    description:
      "Build decks from the words you actually meet — each scoped to a single language pair so your languages stay cleanly separate.",
  },
  {
    icon: Repeat,
    title: "Spaced repetition",
    description:
      "An SM-2 queue schedules every card so it comes back right before you'd forget — the same algorithm family Anki uses.",
  },
  {
    icon: GraduationCap,
    title: "Three study modes",
    description:
      "Flashcard, type, and multiple choice — all backed by the same review queue, so you can drill the way that works for you.",
  },
  {
    icon: Upload,
    title: "CSV import",
    description:
      "Bring an existing word list in fast with a strict-format CSV and a downloadable template. See added, skipped, and errors at a glance.",
  },
];

export function FeaturesSection() {
  return (
    <section className="flex flex-col gap-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Everything you need to build vocabulary
        </h2>
        <p className="max-w-2xl text-muted-foreground">
          Rich cards, a proven review algorithm, and flexible study modes — in one
          focused app.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <Card key={title} className="h-full">
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden />
              </div>
              <CardTitle>{title}</CardTitle>
              <CardDescription className="leading-relaxed">
                {description}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}
