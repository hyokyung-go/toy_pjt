import type { Resume, ResumeTheme } from "@/lib/resume";

// Shared by the editor (client), its server actions, and the public resume.

export const SECTION_IDS = [
  "links",
  "experience",
  "projects",
  "skills",
  "education",
  "certifications",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export type ItemData = Record<string, string | boolean>;

export type PrivateNotes = { role: string; result: string; detail: string };

export const EMPTY_NOTES: PrivateNotes = { role: "", result: "", detail: "" };

export const NOTE_FIELDS = [
  { key: "role", label: "역할", placeholder: "이 일에서 맡은 몫, 결정한 것" },
  { key: "result", label: "성과", placeholder: "공개 이력서에 쓰지 않은 수치, 전후 비교" },
  { key: "detail", label: "상세 내용", placeholder: "배경, 어려웠던 점, 함께한 사람" },
] as const satisfies readonly { key: keyof PrivateNotes; label: string; placeholder: string }[];

export type EditorItem = {
  id: string;
  section: SectionId;
  data: ItemData;
  private: PrivateNotes | null;
};

export type EditorVersion = {
  id: string;
  slot: 1 | 2 | 3;
  code: string | null;
  name: string;
  role: string;
  summary: string;
  hiddenItemIds: string[];
};

export type EditorBasics = { name: string; email: string; updatedOn: string };

export type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "email" | "url" | "month" | "textarea" | "period";
  required?: boolean;
  wide?: boolean;
  placeholder?: string;
  hint?: string;
};

export type SectionDef = {
  id: SectionId;
  title: string;
  noun: string;
  addLabel: string;
  hasPrivate: boolean;
  fields: FieldDef[];
  itemTitle: (data: ItemData) => string;
  itemSub: (data: ItemData) => string;
  blank: () => ItemData;
};

const str = (data: ItemData, key: string) => {
  const value = data[key];
  return typeof value === "string" ? value : "";
};

export const ym = (value: string) => (value ? value.replace("-", ".") : "");

export function formatPeriod(data: ItemData): string {
  const from = str(data, "from");
  if (!from) return "기간 없음";
  return `${ym(from)} – ${data.current === true ? "현재" : ym(str(data, "to"))}`;
}

const periodField: FieldDef = { key: "period", label: "기간", type: "period", required: true };
const blankPeriod = { from: "", to: "", current: false };

export const SECTIONS: SectionDef[] = [
  {
    id: "links",
    title: "외부 링크",
    noun: "링크",
    addLabel: "링크 추가",
    hasPrivate: false,
    fields: [
      { key: "label", label: "이름", required: true, placeholder: "예: GitHub" },
      { key: "url", label: "주소", required: true, type: "url", placeholder: "https://" },
    ],
    itemTitle: (d) => str(d, "label") || "새 링크",
    itemSub: (d) => str(d, "url"),
    blank: () => ({ label: "", url: "" }),
  },
  {
    id: "experience",
    title: "경력",
    noun: "경력",
    addLabel: "경력 추가",
    hasPrivate: true,
    fields: [
      periodField,
      { key: "organization", label: "회사 · 팀", required: true },
      { key: "title", label: "직함", required: true },
      {
        key: "highlights",
        label: "주요 성과",
        type: "textarea",
        wide: true,
        hint: "한 줄에 하나씩 쓰면 공개 이력서에 목록으로 보입니다.",
      },
    ],
    itemTitle: (d) => str(d, "organization") || "새 경력",
    itemSub: (d) => `${formatPeriod(d)} · ${str(d, "title")}`,
    blank: () => ({ ...blankPeriod, organization: "", title: "", highlights: "" }),
  },
  {
    id: "projects",
    title: "프로젝트",
    noun: "프로젝트",
    addLabel: "프로젝트 추가",
    hasPrivate: true,
    fields: [
      periodField,
      { key: "name", label: "프로젝트 이름", required: true },
      { key: "role", label: "역할 · 규모", required: true, placeholder: "예: 설계 리드 · 3인 팀" },
      { key: "url", label: "링크", type: "url", placeholder: "https:// (선택)" },
      {
        key: "highlights",
        label: "설명",
        type: "textarea",
        wide: true,
        hint: "한 줄에 하나씩 쓰면 목록으로 보입니다.",
      },
    ],
    itemTitle: (d) => str(d, "name") || "새 프로젝트",
    itemSub: (d) => `${formatPeriod(d)} · ${str(d, "role")}`,
    blank: () => ({ ...blankPeriod, name: "", role: "", url: "", highlights: "" }),
  },
  {
    id: "skills",
    title: "기술",
    noun: "기술 묶음",
    addLabel: "묶음 추가",
    hasPrivate: false,
    fields: [
      { key: "group", label: "묶음 이름", required: true, placeholder: "예: 데이터·인프라" },
      { key: "items", label: "기술", required: true, wide: true, hint: "쉼표로 구분합니다." },
    ],
    itemTitle: (d) => str(d, "group") || "새 묶음",
    itemSub: (d) => str(d, "items"),
    blank: () => ({ group: "", items: "" }),
  },
  {
    id: "education",
    title: "학력",
    noun: "학력",
    addLabel: "학력 추가",
    hasPrivate: false,
    fields: [
      periodField,
      { key: "school", label: "학교 · 전공", required: true },
      { key: "degree", label: "학위", placeholder: "예: 학사" },
    ],
    itemTitle: (d) => str(d, "school") || "새 학력",
    itemSub: (d) => `${formatPeriod(d)} · ${str(d, "degree")}`,
    blank: () => ({ ...blankPeriod, school: "", degree: "" }),
  },
  {
    id: "certifications",
    title: "자격 · 수상",
    noun: "자격 · 수상",
    addLabel: "자격 · 수상 추가",
    hasPrivate: false,
    fields: [
      { key: "date", label: "취득 연월", required: true, type: "month" },
      { key: "name", label: "이름", required: true },
      { key: "detail", label: "설명", wide: true, placeholder: "선택" },
    ],
    itemTitle: (d) => str(d, "name") || "새 자격 · 수상",
    itemSub: (d) => [ym(str(d, "date")), str(d, "detail")].filter(Boolean).join(" · "),
    blank: () => ({ date: "", name: "", detail: "" }),
  },
];

export const sectionDef = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;

export type FieldErrors = Record<string, string>;

const URL_RE = /^https?:\/\/\S+\.\S+$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;

/** Validates one form against its field definitions. Shared by client and server. */
export function validateFields(fields: FieldDef[], data: ItemData): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of fields) {
    const value = str(data, field.key);
    if (field.type === "period") {
      if (!str(data, "from")) errors.period = "시작 연월을 입력해 주세요.";
      else if (data.current !== true && !str(data, "to"))
        errors.period = '끝 연월을 입력하거나 "현재"를 선택해 주세요.';
      continue;
    }
    if (field.required && !value.trim()) {
      errors[field.key] = `${field.label} 칸을 채워 주세요.`;
      continue;
    }
    if (field.type === "url" && value && !URL_RE.test(value.trim()))
      errors[field.key] = "https://로 시작하는 주소를 입력해 주세요.";
    if (field.type === "email" && value && !EMAIL_RE.test(value.trim()))
      errors[field.key] = "이메일 형식이 아닙니다.";
  }
  return errors;
}

export const BASICS_FIELDS: FieldDef[] = [
  { key: "name", label: "이름", required: true },
  { key: "email", label: "이메일", required: true, type: "email" },
  { key: "versionName", label: "버전 이름", required: true, wide: true },
  {
    key: "role",
    label: "희망 직무 · 경력 연차",
    required: true,
    wide: true,
    placeholder: "예: 백엔드 엔지니어 · 경력 7년",
  },
  { key: "summary", label: "한 줄 소개", type: "textarea", wide: true },
];

export const countNotes = (notes: PrivateNotes | null) =>
  notes ? Object.values(notes).filter((v) => v.trim()).length : 0;

/** Public fields differ? Used to decide whether the public "updated" date moves. */
export const sameData = (a: ItemData, b: ItemData) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
const sortKeys = (o: ItemData) => Object.fromEntries(Object.entries(o).sort(([x], [y]) => x.localeCompare(y)));

// ---- public resume ----

export type PublicResumePayload = {
  name: string;
  email: string;
  role: string;
  summary: string;
  updated_on: string;
  items: { section: SectionId; data: ItemData }[];
};

const lines = (text: string) =>
  text.split("\n").map((l) => l.trim()).filter(Boolean);

export function toResume(payload: PublicResumePayload): Resume {
  const of = (section: SectionId) =>
    payload.items.filter((i) => i.section === section).map((i) => i.data);
  return {
    name: payload.name,
    role: payload.role,
    summary: payload.summary,
    email: payload.email,
    links: of("links").map((d) => ({ label: str(d, "label"), url: str(d, "url") })),
    experience: of("experience").map((d) => ({
      period: formatPeriod(d),
      organization: str(d, "organization"),
      title: str(d, "title"),
      highlights: lines(str(d, "highlights")),
    })),
    projects: of("projects").map((d) => ({
      period: formatPeriod(d),
      name: str(d, "name"),
      role: str(d, "role"),
      highlights: lines(str(d, "highlights")),
      url: str(d, "url") || undefined,
    })),
    skills: of("skills").map((d) => ({
      group: str(d, "group"),
      items: str(d, "items").split(",").map((s) => s.trim()).filter(Boolean),
    })),
    education: of("education").map((d) => ({
      period: formatPeriod(d),
      school: str(d, "school"),
      degree: str(d, "degree"),
    })),
    certifications: of("certifications").map((d) => ({
      date: ym(str(d, "date")),
      name: str(d, "name"),
      detail: str(d, "detail") || undefined,
    })),
    updatedAt: payload.updated_on.replaceAll("-", "."),
  };
}

/** Address to put on an application: version 1 has no code. */
export function applicationUrl(origin: string, code: string | null, theme: ResumeTheme) {
  const query = `${code ? `v=${code}&` : ""}theme=${theme}`;
  return `${origin}/resume?${query}`;
}

export function newVersionCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export const todayInSeoul = () =>
  new Date().toLocaleDateString("sv", { timeZone: "Asia/Seoul" });
