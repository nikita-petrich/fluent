"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ListFilter, Search, Tag, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  buildFilterQuery,
  CARD_STATUSES,
  type StatusFilter,
  type TagFacet,
} from "@/lib/vocabulary/card-browsing";

type CardFiltersProps = {
  /** Tags actually used in this deck, with counts (deck-wide). */
  facets: TagFacet[];
  /** Current filter state, decoded from the URL by the server page. */
  selectedTags: string[];
  q: string;
  status: StatusFilter;
};

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: "All statuses",
  new: "New",
  learning: "Learning",
  mastered: "Mastered",
};

/**
 * URL-driven filter bar for the deck-detail card list: debounced text search,
 * an AND-semantics tag multi-select, and a status dropdown. Every control
 * rewrites `searchParams` (resetting to page 1 via `buildFilterQuery`) so the
 * page stays a server component with no client-side data fetching.
 */
export function CardFilters({
  facets,
  selectedTags,
  q,
  status,
}: CardFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Navigate to the deck-detail URL for a new filter state (page resets to 1).
  const apply = (
    next: { tags?: string[]; q?: string; status?: StatusFilter },
    { replace = false }: { replace?: boolean } = {},
  ) => {
    const query = buildFilterQuery({
      tags: next.tags ?? selectedTags,
      q: next.q ?? q,
      status: next.status ?? status,
    });
    const url = query ? `${pathname}?${query}` : pathname;
    if (replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  };

  const toggleTag = (name: string) => {
    const has = selectedTags.some((t) => t.toLowerCase() === name.toLowerCase());
    const tags = has
      ? selectedTags.filter((t) => t.toLowerCase() !== name.toLowerCase())
      : [...selectedTags, name];
    apply({ tags });
  };

  const hasActiveFilters =
    selectedTags.length > 0 || q.length > 0 || status !== "all";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={q}
          onSearch={(value) => apply({ q: value }, { replace: true })}
        />
        <div className="flex items-center gap-2">
          {facets.length > 0 ? (
            <TagFilter
              facets={facets}
              selectedTags={selectedTags}
              onToggle={toggleTag}
            />
          ) : null}
          <Select
            value={status}
            onValueChange={(value) => apply({ status: value as StatusFilter })}
          >
            <SelectTrigger className="w-full sm:w-40">
              <ListFilter className="h-4 w-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{STATUS_LABEL.all}</SelectItem>
              {CARD_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex flex-wrap items-center gap-2">
          {selectedTags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              <Tag className="h-3 w-3" />
              {tag}
              <button
                type="button"
                onClick={() => toggleTag(tag)}
                aria-label={`Remove ${tag} filter`}
                className="rounded-sm opacity-70 transition-opacity hover:opacity-100"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-muted-foreground"
            onClick={() => router.push(pathname, { scroll: false })}
          >
            Clear filters
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Debounced search box: mirrors the URL value but only pushes after a pause. */
function SearchInput({
  value,
  onSearch,
}: {
  value: string;
  onSearch: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  // Track the last value we pushed so an external URL change (Clear filters,
  // back button) re-syncs the input without echoing back a redundant search.
  const lastPushed = useRef(value);

  useEffect(() => {
    if (value !== lastPushed.current) {
      lastPushed.current = value;
      setDraft(value);
    }
  }, [value]);

  useEffect(() => {
    if (draft === lastPushed.current) return;
    const id = setTimeout(() => {
      lastPushed.current = draft;
      onSearch(draft);
    }, 300);
    return () => clearTimeout(id);
  }, [draft, onSearch]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Search word or translation…"
        // A word/translation is at most TEXT_MAX (200); 100 is ample for search.
        maxLength={100}
        className="pl-8"
        aria-label="Search cards"
      />
    </div>
  );
}

/** Multi-select tag popover (Popover + Command) with per-tag counts. */
function TagFilter({
  facets,
  selectedTags,
  onToggle,
}: {
  facets: TagFacet[];
  selectedTags: string[];
  onToggle: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedSet = new Set(selectedTags.map((t) => t.toLowerCase()));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Tag className="h-4 w-4" />
          Tags
          {selectedTags.length > 0 ? (
            <Badge
              variant="secondary"
              className="ml-0.5 h-5 min-w-5 justify-center px-1"
            >
              {selectedTags.length}
            </Badge>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="end">
        <Command>
          <CommandInput placeholder="Filter tags…" />
          <CommandList>
            <CommandEmpty>No tags found.</CommandEmpty>
            <CommandGroup>
              {facets.map((facet) => {
                const checked = selectedSet.has(facet.name.toLowerCase());
                return (
                  <CommandItem
                    key={facet.id}
                    value={facet.name}
                    onSelect={() => onToggle(facet.name)}
                    className="justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-sm border",
                          checked
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input",
                        )}
                      >
                        {checked ? <Check className="h-3 w-3" /> : null}
                      </span>
                      {facet.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {facet.count}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
