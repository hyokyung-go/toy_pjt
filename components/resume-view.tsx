import type { ReactNode } from "react";
import { ArrowUpRightIcon, MailIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { Resume, ResumeTheme } from "@/lib/resume";
import { cn } from "@/lib/utils";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b pb-2 text-xs font-bold tracking-widest text-primary">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Entry({ when, children }: { when: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-4 sm:gap-x-5">
      <div className="pt-0.5 text-sm text-muted-foreground tabular-nums">{when}</div>
      <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-3">{children}</div>
    </div>
  );
}

function Highlights({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 leading-relaxed">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function ResumeView({
  resume,
  theme,
}: {
  resume: Resume;
  theme: ResumeTheme;
}) {
  return (
    <article
      data-resume-theme={theme}
      className="flex-1 bg-background px-4 py-6 break-keep text-foreground sm:px-10 sm:py-14"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header className="flex flex-col gap-3 border-t-4 border-primary pt-6">
          <p className="text-sm font-semibold tracking-wide text-primary">{resume.role}</p>
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {resume.name}
          </h1>
          <p className="max-w-prose text-lg leading-relaxed text-pretty">{resume.summary}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <a className={cn(buttonVariants())} href={`mailto:${resume.email}`}>
              <MailIcon data-icon="inline-start" />
              {resume.email}
            </a>
            {resume.links.map((link) => (
              <a
                key={link.url}
                className={cn(buttonVariants({ variant: "outline" }))}
                href={link.url}
                {...external}
              >
                {link.label}
                <ArrowUpRightIcon data-icon="inline-end" />
              </a>
            ))}
          </div>
        </header>

        {resume.experience.length > 0 && (
          <Section title="경력">
            {resume.experience.map((job) => (
              <Entry key={`${job.organization}-${job.period}`} when={job.period}>
                <p className="font-semibold">{job.organization}</p>
                <p className="text-sm text-muted-foreground">{job.title}</p>
                <Highlights items={job.highlights} />
              </Entry>
            ))}
          </Section>
        )}

        {resume.projects.length > 0 && (
          <Section title="프로젝트">
            {resume.projects.map((project) => (
              <Entry key={`${project.name}-${project.period}`} when={project.period}>
                <p className="font-semibold">{project.name}</p>
                <p className="text-sm text-muted-foreground">{project.role}</p>
                <Highlights items={project.highlights} />
                {project.url && (
                  <a
                    className="text-sm break-all text-primary underline-offset-4 hover:underline"
                    href={project.url}
                    {...external}
                  >
                    {project.url.replace(/^https?:\/\//, "")}
                  </a>
                )}
              </Entry>
            ))}
          </Section>
        )}

        {resume.skills.length > 0 && (
          <Section title="기술">
            {resume.skills.map((skill) => (
              <Entry key={skill.group} when={skill.group}>
                <div className="flex flex-wrap gap-1.5">
                  {skill.items.map((item) => (
                    <Badge key={item} variant="secondary">
                      {item}
                    </Badge>
                  ))}
                </div>
              </Entry>
            ))}
          </Section>
        )}

        {resume.education.length > 0 && (
          <Section title="학력">
            {resume.education.map((school) => (
              <Entry key={`${school.school}-${school.period}`} when={school.period}>
                <p className="font-semibold">{school.school}</p>
                <p className="text-sm text-muted-foreground">{school.degree}</p>
              </Entry>
            ))}
          </Section>
        )}

        {resume.certifications.length > 0 && (
          <Section title="자격·수상">
            {resume.certifications.map((item) => (
              <Entry key={`${item.name}-${item.date}`} when={item.date}>
                <p className="font-semibold">{item.name}</p>
                {item.detail && (
                  <p className="text-sm text-muted-foreground">{item.detail}</p>
                )}
              </Entry>
            ))}
          </Section>
        )}

        <footer className="border-t pt-4 text-sm text-muted-foreground">
          최종 업데이트 {resume.updatedAt}
        </footer>
      </div>
    </article>
  );
}
