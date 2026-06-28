"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";

/**
 * Logged-out header actions. Hides the action that points at the page the user
 * is already on (Sign in on /auth/login, Get started on /auth/sign-up).
 */
export function LandingAuthLinks() {
  const pathname = usePathname();
  const onLogin = pathname === "/auth/login";
  const onSignUp = pathname === "/auth/sign-up";

  return (
    <div className="flex gap-2">
      {!onLogin && (
        <Button asChild size="sm" variant="outline">
          <Link href="/auth/login">Sign in</Link>
        </Button>
      )}
      {!onSignUp && (
        <Button asChild size="sm">
          <Link href="/auth/sign-up">Get started</Link>
        </Button>
      )}
    </div>
  );
}
