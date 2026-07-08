import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/app/profile-form";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { getUserProfile } from "@/lib/profile";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const user = await getUserProfile();

  // The route is proxy-gated, so a session should exist — resolve defensively.
  if (!user) {
    redirect("/auth/login");
  }

  const fullName = `${user.firstName} ${user.lastName}`.trim();
  const displayName = fullName || user.email;
  const initials =
    `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() ||
    user.email.charAt(0).toUpperCase() ||
    "?";

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-muted-foreground">Manage your account details</p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="grid gap-0.5">
              <CardTitle className="text-lg">{displayName}</CardTitle>
              <span className="text-sm text-muted-foreground">{user.email}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={user.email} disabled readOnly />
            <p className="text-xs text-muted-foreground">
              Your email is managed through your login and can&apos;t be changed
              here.
            </p>
          </div>
          <Separator />
          <ProfileForm
            initialFirstName={user.firstName}
            initialLastName={user.lastName}
          />
        </CardContent>
      </Card>
    </div>
  );
}
