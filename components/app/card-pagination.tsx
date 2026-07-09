import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import {
  buildFilterQuery,
  paginationItems,
  type StatusFilter,
} from "@/lib/vocabulary/card-browsing";

type CardPaginationProps = {
  basePath: string;
  page: number;
  totalPages: number;
  filters: { tags: string[]; q: string; status: StatusFilter };
};

/**
 * Numbered page controls for the deck-detail card list. Renders Next `<Link>`s
 * (soft navigation → the route's loading skeleton shows) whose URLs carry the
 * current filters, so paging is shareable and refreshable. Server component —
 * no client state; the active page comes from the URL.
 */
export function CardPagination({
  basePath,
  page,
  totalPages,
  filters,
}: CardPaginationProps) {
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => {
    const query = buildFilterQuery({ ...filters, page: target });
    return query ? `${basePath}?${query}` : basePath;
  };

  const items = paginationItems(page, totalPages);
  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <Pagination>
      <PaginationContent className="flex-wrap">
        <PaginationItem>
          <PageLink
            href={hrefFor(page - 1)}
            disabled={prevDisabled}
            ariaLabel="Go to previous page"
            className="gap-1 px-2.5"
          >
            <span aria-hidden>‹</span>
            <span className="hidden sm:inline">Previous</span>
          </PageLink>
        </PaginationItem>

        {items.map((item, index) =>
          item === "ellipsis" ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PageLink
                href={hrefFor(item)}
                isActive={item === page}
                ariaLabel={`Go to page ${item}`}
                size="icon"
              >
                {item}
              </PageLink>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          <PageLink
            href={hrefFor(page + 1)}
            disabled={nextDisabled}
            ariaLabel="Go to next page"
            className="gap-1 px-2.5"
          >
            <span className="hidden sm:inline">Next</span>
            <span aria-hidden>›</span>
          </PageLink>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function PageLink({
  href,
  isActive = false,
  disabled = false,
  ariaLabel,
  size = "default",
  className,
  children,
}: {
  href: string;
  isActive?: boolean;
  disabled?: boolean;
  ariaLabel: string;
  size?: "default" | "icon";
  className?: string;
  children: React.ReactNode;
}) {
  const classes = cn(
    buttonVariants({ variant: isActive ? "outline" : "ghost", size }),
    disabled && "pointer-events-none opacity-50",
    className,
  );

  if (disabled) {
    return (
      <span aria-disabled className={classes}>
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      aria-current={isActive ? "page" : undefined}
      className={classes}
    >
      {children}
    </Link>
  );
}
