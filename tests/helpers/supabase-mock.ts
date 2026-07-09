import type { SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";

// A tiny stand-in for the Supabase server client used by the server actions. The
// real client exposes a chainable, thenable query builder
// (`from().select().eq().maybeSingle()`, `.insert().select().single()`,
// `.upsert()`, `.delete().eq().in()`, …). Here every chain method returns the
// same builder, and awaiting the builder pops the next scripted result from that
// table's FIFO queue — so a test scripts results in call order per table.

export interface MockError {
  code?: string;
  message?: string;
}

export interface QueryResult {
  data: unknown;
  error: MockError | null;
}

export interface MockConfig {
  // Verified session claims. Omit for a default signed-in user; pass `null` to
  // simulate an unauthenticated request (`getClaims` → `{ data: null }`).
  claims?: { sub: string; email?: string } | null;
  // Per-table queue of results, consumed FIFO each time a query on that table is
  // awaited. An empty/exhausted queue resolves to `{ data: null, error: null }`.
  tables?: Record<string, QueryResult[]>;
}

const DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001";

const EMPTY: QueryResult = { data: null, error: null };

class QueryBuilder implements PromiseLike<QueryResult> {
  constructor(private readonly consume: () => QueryResult) {}

  select() {
    return this;
  }
  insert() {
    return this;
  }
  update() {
    return this;
  }
  upsert() {
    return this;
  }
  delete() {
    return this;
  }
  eq() {
    return this;
  }
  in() {
    return this;
  }
  order() {
    return this;
  }
  limit() {
    return this;
  }
  maybeSingle() {
    return this;
  }
  single() {
    return this;
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?:
      | ((value: QueryResult) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.consume()).then(onfulfilled, onrejected);
  }
}

export interface MockSupabase {
  client: SupabaseClient;
  from: ReturnType<typeof vi.fn>;
  getClaims: ReturnType<typeof vi.fn>;
}

export function createMockSupabase(config: MockConfig = {}): MockSupabase {
  const queues = new Map<string, QueryResult[]>();
  for (const [table, results] of Object.entries(config.tables ?? {})) {
    queues.set(table, [...results]);
  }

  const claims =
    "claims" in config ? config.claims : { sub: DEFAULT_USER_ID };

  const getClaims = vi.fn(async () => ({
    data: claims ? { claims } : null,
  }));

  const from = vi.fn(
    (table: string) =>
      new QueryBuilder(() => {
        const queue = queues.get(table);
        return queue && queue.length ? queue.shift()! : EMPTY;
      }),
  );

  const client = { auth: { getClaims }, from } as unknown as SupabaseClient;

  return { client, from, getClaims };
}

export { DEFAULT_USER_ID };
