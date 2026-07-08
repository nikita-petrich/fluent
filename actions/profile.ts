"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(50, "First name must be 50 characters or fewer."),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(50, "Last name must be 50 characters or fewer."),
});

export type UpdateProfileInput = z.infer<typeof profileSchema>;

export type UpdateProfileResult =
  | { success: true; data: UpdateProfileInput }
  | { success: false; error: string };

/**
 * Update the current user's first/last name. Upserts the profile row so a user
 * without one (created before the trigger, or if the trigger somehow missed)
 * still saves successfully. RLS guarantees a user can only write their own row;
 * we resolve the id from the verified session claims.
 */
export async function updateProfile(
  input: UpdateProfileInput,
): Promise<UpdateProfileResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    const supabase = await createClient();

    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) {
      return { success: false, error: "You must be signed in to update your profile." };
    }

    const { error } = await supabase.from("profile").upsert({
      id: claims.sub,
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
    });

    if (error) {
      // Surface the underlying Postgres/PostgREST error in the server log; the
      // user still sees a friendly message.
      console.error("updateProfile: failed to upsert profile row", error);
      return { success: false, error: "Could not save your profile. Please try again." };
    }

    // Refresh the profile page and the app layout (the sidebar shows the name).
    revalidatePath("/profile");
    revalidatePath("/", "layout");

    return { success: true, data: parsed.data };
  } catch {
    return { success: false, error: "Something went wrong. Please try again." };
  }
}
