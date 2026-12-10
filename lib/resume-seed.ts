import type { Resume } from "@/lib/resume";
import type { ItemData, PrivateNotes, SectionId } from "@/lib/resume-model";

// Turns the initial content (lib/resume-data.ts) into editor items, once.

export type SeedItem = { section: SectionId; data: ItemData; private: PrivateNotes | null };

const toMonth = (value: string) => value.trim().replace(".", "-");

function parsePeriod(period: string): ItemData {
  const [from = "", to = ""] = period.split("–").map((s) => s.trim());
  const current = to === "현재";
  return { from: toMonth(from), to: current ? "" : toMonth(to), current };
}

const notes = (): PrivateNotes => ({ role: "", result: "", detail: "" });

export function seedItems(resume: Resume): SeedItem[] {
  return [
    ...resume.links.map((l) => ({ section: "links" as const, data: { label: l.label, url: l.url }, private: null })),
    ...resume.experience.map((e) => ({
      section: "experience" as const,
      data: {
        ...parsePeriod(e.period),
        organization: e.organization,
        title: e.title,
        highlights: e.highlights.join("\n"),
      },
      private: notes(),
    })),
    ...resume.projects.map((p) => ({
      section: "projects" as const,
      data: {
        ...parsePeriod(p.period),
        name: p.name,
        role: p.role,
        url: p.url ?? "",
        highlights: p.highlights.join("\n"),
      },
      private: notes(),
    })),
    ...resume.skills.map((s) => ({
      section: "skills" as const,
      data: { group: s.group, items: s.items.join(", ") },
      private: null,
    })),
    ...resume.education.map((e) => ({
      section: "education" as const,
      data: { ...parsePeriod(e.period), school: e.school, degree: e.degree },
      private: null,
    })),
    ...resume.certifications.map((c) => ({
      section: "certifications" as const,
      data: { date: toMonth(c.date), name: c.name, detail: c.detail ?? "" },
      private: null,
    })),
  ];
}
