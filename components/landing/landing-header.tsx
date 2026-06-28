import Link from "next/link";
import { Suspense } from "react";
import { Languages } from "lucide-react";

import { EnvVarWarning } from "@/components/env-var-warning";
import { LandingAuthButton } from "@/components/landing/landing-auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { hasEnvVars } from "@/lib/utils";

/**
 * Public site header for the landing and auth pages. Sticks to the top while
 * scrolling. The auth-aware action reads the session, so it renders inside a
 * <Suspense> boundary to stay compatible with `cacheComponents`.
 */
export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-b-foreground/10 bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 text-sm">
        <Link
          href="/"
          className="flex items-center gap-2 text-base font-semibold"
        >
          <Languages className="size-5" aria-hidden />
          Fluent
        </Link>
        <div className="flex items-center gap-2">
          {!hasEnvVars ? (
            <EnvVarWarning />
          ) : (
            <Suspense
              fallback={
                <div
                  className="h-8 w-36 animate-pulse rounded-md bg-muted"
                  aria-hidden
                />
              }
            >
              <LandingAuthButton />
            </Suspense>
          )}
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
