// Profile types. Hand-written for now — there is no Supabase CLI in this
// environment to `gen types`. `Profile` mirrors the `public.profile` DB row
// (snake_case). `UserProfile` is the merged identity the UI consumes: the auth
// user's id + email joined with the profile row's names (camelCase).

export interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}
