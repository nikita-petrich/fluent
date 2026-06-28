import Link from "next/link";
import {
  ArrowRight,
  Flame,
  GraduationCap,
  type LucideIcon,
  Layers,
  Repeat,
  Sparkles,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DECORATIVE_ICONS: LucideIcon[] = [Layers, Repeat, GraduationCap, Upload, Flame];

export function HeroSection() {
  return (
    <section className="flex flex-col items-center gap-7 text-center">
      <Badge
        variant="secondary"
        className="gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium"
      >
        <Sparkles className="size-3.5" aria-hidden />
        Personalized vocabulary learning
      </Badge>

      <h1 className="max-w-3xl text-4xl font-bold tracking-tight !leading-[1.1] sm:text-5xl lg:text-6xl">
        Learn vocabulary that actually sticks
      </h1>

      <p className="max-w-2xl text-lg text-muted-foreground">
        Fluent is a personalized vocabulary app. Build your own decks from the words
        you actually meet, then drill them with active recall and spaced repetition
        until they move into long-term memory.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/auth/sign-up">
            Get started free
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/auth/login">Sign in</Link>
        </Button>
      </div>

      <div
        className="flex items-center gap-6 pt-4 text-muted-foreground/50"
        aria-hidden
      >
        {DECORATIVE_ICONS.map((Icon, i) => (
          <Icon key={i} className="size-6 sm:size-7" />
        ))}
      </div>
    </section>
  );
}
