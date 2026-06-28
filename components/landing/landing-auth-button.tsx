import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { LandingAuthLinks } from "@/components/landing/landing-auth-links";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

/**
 * Auth-aware actions for the landing nav. Reads the session with the server
 * Supabase client, so it must render inside a <Suspense> boundary (see app/page.tsx)
 * to keep `cacheComponents` from statically caching a per-user value.
 */
export async function LandingAuthButton() {
  const supabase = await createClient();

  // getClaims() also refreshes the session; faster than getUser().
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (user) {
    return (
      <Button asChild size="sm">
        <Link href="/protected">
          Go to dashboard
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    );
  }

  return <LandingAuthLinks />;
}
