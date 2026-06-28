import { Languages } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="w-full border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-5 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
        <span className="flex items-center gap-2 font-semibold">
          <Languages className="size-4" aria-hidden />
          Fluent
        </span>
        <span className="text-xs text-muted-foreground">
          Everything you need to become fluent — in one app.
        </span>
      </div>
    </footer>
  );
}
