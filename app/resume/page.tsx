import type { Metadata } from "next";

import { ResumeView } from "@/components/resume-view";
import { resolveResumeTheme } from "@/lib/resume";
import { resume } from "@/lib/resume-data";

export const metadata: Metadata = {
  title: `${resume.name} 이력서`,
  description: `${resume.name} · ${resume.role}`,
  robots: { index: false, follow: false },
};

export default async function ResumePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { theme } = await searchParams;
  return <ResumeView resume={resume} theme={resolveResumeTheme(theme)} />;
}
