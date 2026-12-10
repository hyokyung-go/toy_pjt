import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "설정",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const supabase = await createClient();
  // Authorize from the server-verified token, not from client state.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", userId)
    .maybeSingle();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-6 py-12">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">설정</h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">프로필</CardTitle>
          <CardDescription>앱 안에서 보일 이름을 정합니다.</CardDescription>
        </CardHeader>
        <CardContent>
          {profile ? (
            <ProfileForm email={profile.email} displayName={profile.display_name ?? ""} />
          ) : (
            <p role="alert" className="text-sm text-destructive">
              프로필을 불러오지 못했습니다.
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
