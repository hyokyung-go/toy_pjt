import { cache } from "react";

import type { Resume } from "@/lib/resume";
import { resume as seedResume } from "@/lib/resume-data";
import { toResume, type PublicResumePayload } from "@/lib/resume-model";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * The resume /resume shows for a version code. A missing or unknown code gives
 * version 1. Until the owner first opens the editor there is no stored resume,
 * so the initial content in lib/resume-data.ts is shown instead. A failed
 * read throws.
 */
export const getPublicResume = cache(async (code?: string): Promise<Resume> => {
  const { data, error } = await createPublicClient().rpc("get_public_resume", {
    p_code: code ?? null,
  });
  // An outage must not show the placeholder resume as if it were real.
  if (error) throw error;
  return data ? toResume(data as PublicResumePayload) : seedResume;
});
