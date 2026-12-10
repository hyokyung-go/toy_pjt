import { describe, expect, it } from "vitest";

import {
  BASICS_FIELDS,
  applicationUrl,
  countNotes,
  newVersionCode,
  sectionDef,
  toResume,
  validateFields,
  type PublicResumePayload,
} from "@/lib/resume-model";
import { resume as seed } from "@/lib/resume-data";
import { seedItems } from "@/lib/resume-seed";

describe("validateFields", () => {
  const experience = sectionDef("experience").fields;

  it("필수 칸이 비면 칸마다 오류를 돌려준다", () => {
    const errors = validateFields(experience, sectionDef("experience").blank());
    expect(Object.keys(errors).sort()).toEqual(["organization", "period", "title"]);
  });

  it("기간은 시작 연월과, 끝 연월 또는 현재가 있어야 한다", () => {
    const base = { ...sectionDef("experience").blank(), organization: "a", title: "b" };
    expect(validateFields(experience, { ...base, from: "2020-01" }).period).toBeDefined();
    expect(validateFields(experience, { ...base, from: "2020-01", to: "2021-01" })).toEqual({});
    expect(validateFields(experience, { ...base, from: "2020-01", current: true })).toEqual({});
    expect(validateFields(experience, { ...base, to: "2021-01" }).period).toBeDefined();
  });

  it("주소는 http:// 또는 https://로 시작해야 하고, 이메일은 형식이 맞아야 한다", () => {
    const links = sectionDef("links").fields;
    expect(validateFields(links, { label: "a", url: "ftp://x.com" }).url).toBeDefined();
    expect(validateFields(links, { label: "a", url: "github.com/x" }).url).toBeDefined();
    expect(validateFields(links, { label: "a", url: "https://github.com/x" })).toEqual({});
    const basics = { name: "a", email: "nope", versionName: "v", role: "r", summary: "" };
    expect(validateFields(BASICS_FIELDS, basics).email).toBeDefined();
    expect(validateFields(BASICS_FIELDS, { ...basics, email: "a@b.co" })).toEqual({});
  });

  it("프로젝트의 링크는 선택이지만 쓰면 형식을 본다", () => {
    const f = sectionDef("projects").fields;
    const base = { ...sectionDef("projects").blank(), from: "2020-01", to: "2020-02", name: "n", role: "r" };
    expect(validateFields(f, base)).toEqual({});
    expect(validateFields(f, { ...base, url: "x" }).url).toBeDefined();
  });
});

describe("toResume", () => {
  const payload: PublicResumePayload = {
    name: "가나다",
    email: "a@example.com",
    role: "역할",
    summary: "소개",
    updated_on: "2026-12-10",
    items: [
      { section: "experience", data: { from: "2021-03", to: "", current: true, organization: "회사", title: "직함", highlights: "하나\n\n 둘 " } },
      { section: "skills", data: { group: "언어", items: "A, B ,, C" } },
      { section: "certifications", data: { date: "2022-11", name: "자격", detail: "" } },
    ],
  };

  it("기간·성과·기술을 공개 이력서 형태로 바꾼다", () => {
    const r = toResume(payload);
    expect(r.experience[0]).toMatchObject({ period: "2021.03 – 현재", highlights: ["하나", "둘"] });
    expect(r.skills[0].items).toEqual(["A", "B", "C"]);
    expect(r.certifications[0]).toMatchObject({ date: "2022.11", detail: undefined });
    expect(r.updatedAt).toBe("2026.12.10");
    expect(r.projects).toEqual([]);
  });
});

describe("seedItems", () => {
  it("처음 내용을 옮겨도 공개 이력서에 보이는 내용이 같다", () => {
    const items = seedItems(seed);
    const r = toResume({
      name: seed.name,
      email: seed.email,
      role: seed.role,
      summary: seed.summary,
      updated_on: seed.updatedAt.replaceAll(".", "-"),
      items,
    });
    expect(r).toEqual(seed);
  });

  it("상세 항목은 비어 있게 시작한다", () => {
    const withNotes = seedItems(seed).filter((i) => i.private);
    expect(withNotes.length).toBeGreaterThan(0);
    expect(withNotes.every((i) => countNotes(i.private) === 0)).toBe(true);
  });
});

describe("applicationUrl", () => {
  it("버전 1은 코드 없이, 버전 2·3은 v 코드와 함께 만든다", () => {
    expect(applicationUrl("https://x.test", null, "red")).toBe("https://x.test/resume?theme=red");
    expect(applicationUrl("https://x.test", "k7q2m4", "blue")).toBe("https://x.test/resume?v=k7q2m4&theme=blue");
  });
});

describe("newVersionCode", () => {
  it("6자 이상의 무작위 문자열이다", () => {
    const a = newVersionCode();
    expect(a.length).toBeGreaterThanOrEqual(6);
    expect(a).not.toBe(newVersionCode());
  });
});
