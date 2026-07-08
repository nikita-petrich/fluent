import { createClient } from "@/lib/supabase/server";
import type { Profile, UserProfile } from "@/types/profile";

/**
 * Resolve the current authenticated user's profile for use in server
 * components. Identity (id + email) comes from the verified auth claims; the
 * editable names come from the `profile` row. Returns null when there is no
 * session. Missing names (no row yet, or blank) resolve to empty strings so the
 * UI can fall back to the email for a display name.
 */
export async function getUserProfile(): Promise<UserProfile | null> {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profile")
    .select("first_name, last_name")
    .eq("id", claims.sub)
    .maybeSingle<Pick<Profile, "first_name" | "last_name">>();

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    firstName: profile?.first_name ?? "",
    lastName: profile?.last_name ?? "",
  };
}
