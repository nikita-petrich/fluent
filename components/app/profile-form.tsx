"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updateProfile } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ProfileFormProps {
  initialFirstName: string;
  initialLastName: string;
}

interface FieldErrors {
  firstName?: string;
  lastName?: string;
}

const MAX_LENGTH = 50;

function validate(firstName: string, lastName: string): FieldErrors {
  const errors: FieldErrors = {};

  if (!firstName.trim()) {
    errors.firstName = "First name is required.";
  } else if (firstName.trim().length > MAX_LENGTH) {
    errors.firstName = `First name must be ${MAX_LENGTH} characters or fewer.`;
  }

  if (!lastName.trim()) {
    errors.lastName = "Last name is required.";
  } else if (lastName.trim().length > MAX_LENGTH) {
    errors.lastName = `Last name must be ${MAX_LENGTH} characters or fewer.`;
  }

  return errors;
}

export function ProfileForm({
  initialFirstName,
  initialLastName,
}: ProfileFormProps) {
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(firstName, lastName);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    startTransition(async () => {
      const result = await updateProfile({ firstName, lastName });
      if (result.success) {
        toast.success("Profile updated");
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="firstName">First name</Label>
          <Input
            id="firstName"
            value={firstName}
            onChange={(event) => {
              setFirstName(event.target.value);
              if (errors.firstName) {
                setErrors((prev) => ({ ...prev, firstName: undefined }));
              }
            }}
            placeholder="Jane"
            autoComplete="given-name"
            maxLength={MAX_LENGTH}
            required
            aria-invalid={errors.firstName ? true : undefined}
            aria-describedby={errors.firstName ? "firstName-error" : undefined}
            className={cn(errors.firstName && "border-destructive")}
          />
          {errors.firstName ? (
            <p id="firstName-error" className="text-xs text-destructive">
              {errors.firstName}
            </p>
          ) : null}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="lastName">Last name</Label>
          <Input
            id="lastName"
            value={lastName}
            onChange={(event) => {
              setLastName(event.target.value);
              if (errors.lastName) {
                setErrors((prev) => ({ ...prev, lastName: undefined }));
              }
            }}
            placeholder="Doe"
            autoComplete="family-name"
            maxLength={MAX_LENGTH}
            required
            aria-invalid={errors.lastName ? true : undefined}
            aria-describedby={errors.lastName ? "lastName-error" : undefined}
            className={cn(errors.lastName && "border-destructive")}
          />
          {errors.lastName ? (
            <p id="lastName-error" className="text-xs text-destructive">
              {errors.lastName}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
