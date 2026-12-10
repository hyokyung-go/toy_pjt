import type { Metadata } from "next";

import { ResumeView } from "@/components/resume-view";
import { resolveResumeTheme } from "@/lib/resume";
import { getPublicResume } from "@/lib/resume-source";

type SearchParams = { [key: string]: string | string[] | undefined };

const firstValue = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const resume = await getPublicResume(firstValue((await searchParams).v));
  return {
    title: `${resume.name} 이력서`,
    description: `${resume.name} · ${resume.role}`,
    robots: { index: false, follow: false },
  };
}

export default async function ResumePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { theme, v } = await searchParams;
  const resume = await getPublicResume(firstValue(v));
  return <ResumeView resume={resume} theme={resolveResumeTheme(theme)} />;
}
