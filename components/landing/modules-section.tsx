import {
  BookOpen,
  Headphones,
  type LucideIcon,
  Mic,
  PencilRuler,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Module {
  icon: LucideIcon;
  name: string;
  live: boolean;
}

const MODULES: Module[] = [
  { icon: BookOpen, name: "Vocabulary", live: true },
  { icon: PencilRuler, name: "Grammar", live: false },
  { icon: Headphones, name: "Listening", live: false },
  { icon: Mic, name: "Speaking", live: false },
];

export function ModulesSection() {
  return (
    <section className="flex flex-col gap-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          One app, more modules to come
        </h2>
        <p className="max-w-2xl text-muted-foreground">
          Fluent is built module by module. Vocabulary is live today — more areas of
          language learning are on the way.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {MODULES.map(({ icon: Icon, name, live }) => (
          <Card
            key={name}
            className={cn("h-full", !live && "opacity-60")}
            aria-disabled={!live}
          >
            <CardHeader className="items-center gap-3 text-center">
              <div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden />
              </div>
              <CardTitle className="text-base">{name}</CardTitle>
              <Badge variant={live ? "default" : "outline"}>
                {live ? "Live" : "Coming soon"}
              </Badge>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}
