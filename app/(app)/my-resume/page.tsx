import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ResumeEditor } from "@/components/resume-editor";
import { loadEditorData } from "@/lib/resume-store";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "이력서 편집",
  robots: { index: false, follow: false },
};

export default async function MyResumePage() {
  const supabase = await createClient();
  // Authorize from the server-verified token, not from client state.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/my-resume");

  const initial = await loadEditorData(supabase, userId);
  return <ResumeEditor initial={initial} />;
}
