"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type UpdateDisplayNameState = { status: "idle" | "saved" | "error"; message?: string };

const MAX_DISPLAY_NAME_LENGTH = 50;

export async function updateDisplayName(
  _prev: UpdateDisplayNameState,
  formData: FormData,
): Promise<UpdateDisplayNameState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const raw = formData.get("display_name");
  const displayName = typeof raw === "string" ? raw.trim() : "";
  if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    return { status: "error", message: `이름은 ${MAX_DISPLAY_NAME_LENGTH}자까지 쓸 수 있습니다.` };
  }

  // RLS limits this to the caller's own row; the id filter only picks it.
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName || null })
    .eq("id", userId);

  if (error) return { status: "error", message: "저장하지 못했습니다. 다시 시도하세요." };

  revalidatePath("/settings");
  return { status: "saved", message: "저장했습니다." };
}
