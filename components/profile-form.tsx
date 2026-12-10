"use client";

import { useActionState } from "react";

import { updateDisplayName, type UpdateDisplayNameState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: UpdateDisplayNameState = { status: "idle" };

export function ProfileForm({ email, displayName }: { email: string; displayName: string }) {
  const [state, formAction, pending] = useActionState(updateDisplayName, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" type="email" value={email} readOnly disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display_name">표시 이름</Label>
        <Input
          id="display_name"
          name="display_name"
          defaultValue={displayName}
          maxLength={50}
          autoComplete="name"
        />
      </div>
      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={state.status === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}
        >
          {state.message}
        </p>
      )}
      <Button type="submit" className="self-start" disabled={pending}>
        {pending ? "저장하는 중..." : "저장"}
      </Button>
    </form>
  );
}
