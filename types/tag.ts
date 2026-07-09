// Tag types. Hand-written (no Supabase CLI `gen types` in this environment).
// `Tag` mirrors a `public.tag` row: a per-user label (scoped by `user_id`) that
// cards link to through the `card_tag` join table. The tag *filter UI* arrives
// in step 4; here tags are only stored and displayed.

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}
