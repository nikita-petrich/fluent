import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function FinalCtaSection() {
  return (
    <section className="rounded-2xl border bg-secondary/40 px-6 py-14 sm:px-12 sm:py-16">
      <div className="flex flex-col items-center gap-5 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Ready to make words stick?
        </h2>
        <p className="max-w-xl text-muted-foreground">
          Start building your first deck today — Fluent is completely free, with no
          tiers and no limits.
        </p>
        <Button asChild size="lg">
          <Link href="/auth/sign-up">
            Get started free
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
