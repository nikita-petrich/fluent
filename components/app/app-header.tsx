"use client";

import { Fragment, Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useBreadcrumbLabels } from "@/components/app/breadcrumb-context";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeSwitcher } from "@/components/theme-switcher";

// Friendly labels for known route segments; unknown segments fall back to a
// capitalized version so deeper routes still render a sensible crumb.
const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  vocabulary: "Vocabulary",
  profile: "Profile",
};

// Structural path segments that have no page of their own (e.g. `/vocabulary/
// decks/[id]` has no `/vocabulary/decks` index). They render as plain text so
// the crumb isn't a link to a 404.
const NON_LINK_SEGMENTS = new Set(["decks"]);

export function AppHeader() {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className="mr-2 data-[orientation=vertical]:h-4"
      />
      {/* The breadcrumb reads the pathname, which is dynamic on param routes
          (e.g. the deck detail page) — keep it behind Suspense so the rest of
          the header shell can still prerender under Cache Components. */}
      <Suspense fallback={null}>
        <HeaderBreadcrumb />
      </Suspense>
      <div className="ml-auto">
        <ThemeSwitcher />
      </div>
    </header>
  );
}

function HeaderBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  // Per-request overrides let a page name a dynamic segment (e.g. a deck's UUID
  // resolves to its name). Falls back to static labels, then a capitalization.
  const overrides = useBreadcrumbLabels()?.labels ?? {};

  const toLabel = (segment: string) =>
    overrides[segment] ??
    SEGMENT_LABELS[segment] ??
    segment.charAt(0).toUpperCase() + segment.slice(1);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {segments.map((segment, index) => {
          const href = `/${segments.slice(0, index + 1).join("/")}`;
          const isLast = index === segments.length - 1;
          return (
            <Fragment key={href}>
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{toLabel(segment)}</BreadcrumbPage>
                ) : NON_LINK_SEGMENTS.has(segment) ? (
                  <span className="text-muted-foreground">
                    {toLabel(segment)}
                  </span>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={href}>{toLabel(segment)}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
