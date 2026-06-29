import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { mockUser } from "@/lib/mock-data";

export default function ProfilePage() {
  const fullName = `${mockUser.firstName} ${mockUser.lastName}`;
  const initials = `${mockUser.firstName.charAt(0)}${mockUser.lastName.charAt(0)}`;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-muted-foreground">Your account details</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Profile editing is coming soon — this is a placeholder view.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={mockUser.avatarUrl} alt={fullName} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="grid gap-0.5">
            <span className="text-lg font-medium">{fullName}</span>
            <span className="text-sm text-muted-foreground">
              {mockUser.email}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
