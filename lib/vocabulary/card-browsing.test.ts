import { describe, expect, it } from "vitest";

import {
  buildFilterQuery,
  cardIdsWithAllTags,
  clampPage,
  pageRange,
  pageSummary,
  paginationItems,
  parseCardFilters,
  sanitizeSearch,
  searchOrFilter,
  statusCounts,
  tagFacets,
  totalPages,
} from "@/lib/vocabulary/card-browsing";

describe("parseCardFilters", () => {
  it("defaults an empty query to a pristine page-1 view", () => {
    expect(parseCardFilters({})).toEqual({
      tags: [],
      q: "",
      status: "all",
      page: 1,
    });
  });

  it("reads repeated tag params and comma-separated values, de-duped", () => {
    expect(parseCardFilters({ tags: ["verb", "Verb", "noun,adj"] }).tags).toEqual(
      ["verb", "noun", "adj"],
    );
    expect(parseCardFilters({ tags: "a, b ,a" }).tags).toEqual(["a", "b"]);
  });

  it("trims the search term and takes the first value of an array", () => {
    expect(parseCardFilters({ q: "  hola  " }).q).toBe("hola");
    expect(parseCardFilters({ q: ["one", "two"] }).q).toBe("one");
  });

  it("accepts valid statuses and rejects unknown ones", () => {
    expect(parseCardFilters({ status: "learning" }).status).toBe("learning");
    expect(parseCardFilters({ status: "bogus" }).status).toBe("all");
  });

  it("clamps invalid pages up to 1", () => {
    expect(parseCardFilters({ page: "3" }).page).toBe(3);
    expect(parseCardFilters({ page: "0" }).page).toBe(1);
    expect(parseCardFilters({ page: "-5" }).page).toBe(1);
    expect(parseCardFilters({ page: "abc" }).page).toBe(1);
  });
});

describe("pagination math", () => {
  it("totalPages never drops below 1", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(25)).toBe(1);
    expect(totalPages(26)).toBe(2);
    expect(totalPages(60)).toBe(3);
  });

  it("clampPage keeps the page within bounds", () => {
    expect(clampPage(1, 0)).toBe(1);
    expect(clampPage(999, 60)).toBe(3);
    expect(clampPage(2, 60)).toBe(2);
    expect(clampPage(-1, 60)).toBe(1);
  });

  it("pageRange returns inclusive 25-row bounds", () => {
    expect(pageRange(1)).toEqual({ from: 0, to: 24 });
    expect(pageRange(3)).toEqual({ from: 50, to: 74 });
  });

  it("pageSummary describes the visible slice", () => {
    expect(pageSummary(1, 60)).toEqual({ from: 1, to: 25, total: 60 });
    expect(pageSummary(3, 60)).toEqual({ from: 51, to: 60, total: 60 });
    expect(pageSummary(1, 0)).toEqual({ from: 0, to: 0, total: 0 });
  });
});

describe("paginationItems", () => {
  it("returns a single page when there is at most one", () => {
    expect(paginationItems(1, 1)).toEqual([1]);
    expect(paginationItems(1, 0)).toEqual([1]);
  });

  it("lists every page with no gaps when they fit", () => {
    expect(paginationItems(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it("inserts ellipses around a windowed current page", () => {
    expect(paginationItems(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
    expect(paginationItems(1, 10)).toEqual([1, 2, "ellipsis", 10]);
    expect(paginationItems(10, 10)).toEqual([1, "ellipsis", 9, 10]);
  });
});

describe("tagFacets", () => {
  it("counts links per tag, sorts by name, and ignores null tags", () => {
    const facets = tagFacets([
      { tag: { id: "2", name: "verb" } },
      { tag: { id: "1", name: "adj" } },
      { tag: { id: "2", name: "verb" } },
      { tag: null },
    ]);
    expect(facets).toEqual([
      { id: "1", name: "adj", count: 1 },
      { id: "2", name: "verb", count: 2 },
    ]);
  });
});

describe("cardIdsWithAllTags", () => {
  it("keeps only cards appearing for every required tag (AND)", () => {
    const links = [
      { card_id: "a" },
      { card_id: "a" },
      { card_id: "b" },
    ];
    expect(cardIdsWithAllTags(links, 2).sort()).toEqual(["a"]);
    expect(cardIdsWithAllTags(links, 1).sort()).toEqual(["a", "b"]);
  });

  it("returns nothing when no tags are required", () => {
    expect(cardIdsWithAllTags([{ card_id: "a" }], 0)).toEqual([]);
  });
});

describe("statusCounts", () => {
  it("tallies each status and the total", () => {
    expect(
      statusCounts([
        { status: "new" },
        { status: "new" },
        { status: "learning" },
        { status: "mastered" },
      ]),
    ).toEqual({ new: 2, learning: 1, mastered: 1, total: 4 });
  });
});

describe("search sanitization", () => {
  it("strips wildcards and grammar-breaking chars", () => {
    expect(sanitizeSearch('  50%_off "x" \\ ')).toBe("50off x ");
    expect(sanitizeSearch("café")).toBe("café");
  });

  it("collapses a wildcard-only term to empty (page skips the filter)", () => {
    expect(sanitizeSearch("  %%__  ")).toBe("");
  });

  it("builds a quoted OR filter over word and translation", () => {
    expect(searchOrFilter("e.g")).toBe(
      'word.ilike."%e.g%",translation.ilike."%e.g%"',
    );
  });
});

describe("buildFilterQuery", () => {
  it("omits defaults for a pristine view", () => {
    expect(buildFilterQuery({ tags: [], q: "", status: "all" })).toBe("");
  });

  it("serializes tags, search, status and page > 1", () => {
    expect(
      buildFilterQuery({
        tags: ["verb", "noun"],
        q: "ir",
        status: "learning",
        page: 2,
      }),
    ).toBe("tags=verb&tags=noun&q=ir&status=learning&page=2");
  });

  it("drops page 1", () => {
    expect(buildFilterQuery({ tags: [], q: "", status: "all", page: 1 })).toBe("");
  });
});
