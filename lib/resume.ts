export const RESUME_THEMES = ["red", "blue", "black", "beige"] as const;

export type ResumeTheme = (typeof RESUME_THEMES)[number];

export const DEFAULT_RESUME_THEME: ResumeTheme = "black";

export type ResumeLink = { label: string; url: string };

export type ResumeExperience = {
  period: string;
  organization: string;
  title: string;
  highlights: string[];
};

export type ResumeProject = {
  period: string;
  name: string;
  role: string;
  highlights: string[];
  url?: string;
};

export type ResumeSkillGroup = { group: string; items: string[] };

export type ResumeEducation = { period: string; school: string; degree: string };

export type ResumeCertification = { date: string; name: string; detail?: string };

export type Resume = {
  name: string;
  role: string;
  summary: string;
  email: string;
  links: ResumeLink[];
  experience: ResumeExperience[];
  projects: ResumeProject[];
  skills: ResumeSkillGroup[];
  education: ResumeEducation[];
  certifications: ResumeCertification[];
  updatedAt: string;
};

export function resolveResumeTheme(
  value: string | string[] | undefined,
): ResumeTheme {
  const first = (Array.isArray(value) ? value[0] : value)?.toLowerCase();
  return RESUME_THEMES.find((theme) => theme === first) ?? DEFAULT_RESUME_THEME;
}
