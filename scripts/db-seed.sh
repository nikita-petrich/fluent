#!/usr/bin/env bash
# Seed reference/default data into the database (see supabase/seed.sql).
# Non-destructive and idempotent — safe to run repeatedly and after every
# `npm run db:migrate`. Runs over psql so it works against the linked remote
# without Docker (unlike `supabase db reset`, which would wipe the whole DB).
#
# Requires SUPABASE_DB_URL — your Postgres connection string from the Supabase
# dashboard (Project Settings → Database → Connection string). Put it in
# .env.local (gitignored), e.g.:
#   SUPABASE_DB_URL="postgresql://postgres:<password>@<host>:5432/postgres"
set -euo pipefail

# Load env (.env first, then .env.local overrides) to pick up SUPABASE_DB_URL.
set -a
[ -f .env ] && . ./.env
[ -f .env.local ] && . ./.env.local
set +a

if [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "Error: SUPABASE_DB_URL is not set." >&2
  echo "Add your Postgres connection string (Supabase dashboard → Project" >&2
  echo "Settings → Database → Connection string) to .env.local as SUPABASE_DB_URL." >&2
  exit 1
fi

SEED_FILE="supabase/seed.sql"
if [ ! -f "$SEED_FILE" ]; then
  echo "Error: $SEED_FILE not found." >&2
  exit 1
fi

echo "Seeding database from $SEED_FILE …"
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$SEED_FILE"
echo "Seed complete."
