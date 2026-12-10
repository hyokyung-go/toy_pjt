import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/resume-data", () => ({
  resume: {
    name: "오하늘",
    role: "프론트엔드 엔지니어 · 경력 4년",
    summary: "결제 화면을 만들었습니다.",
    email: "haneul.oh@example.com",
    links: [],
    experience: [
      {
        period: "2022.01 – 현재",
        organization: "구름커머스",
        title: "프론트엔드 엔지니어",
        highlights: ["결제 전환율 2.1%p 개선"],
      },
    ],
    projects: [],
    skills: [],
    education: [],
    certifications: [],
    updatedAt: "2026.12.01",
  },
}));

const { default: ResumePage, metadata } = await import("@/app/resume/page");

async function renderPage(params: Record<string, string | string[]>) {
  render(await ResumePage({ searchParams: Promise.resolve(params) }));
  return screen.getByRole("article");
}

describe("/resume 페이지", () => {
  it("저장소의 이력서 내용을 보여 준다", async () => {
    await renderPage({});

    expect(screen.getByRole("heading", { level: 1, name: "오하늘" })).toBeInTheDocument();
    expect(screen.getByText("결제 전환율 2.1%p 개선")).toBeInTheDocument();
    expect(screen.getByText(/최종 업데이트 2026\.12\.01/)).toBeInTheDocument();
  });

  it("theme 값이 없으면 검정 테마로 보인다", async () => {
    expect(await renderPage({})).toHaveAttribute("data-resume-theme", "black");
  });

  it("theme=red로 열면 빨강 테마로 보인다", async () => {
    expect(await renderPage({ theme: "red" })).toHaveAttribute("data-resume-theme", "red");
  });

  it("알 수 없는 theme 값이면 오류 없이 검정 테마로 보인다", async () => {
    expect(await renderPage({ theme: "purple" })).toHaveAttribute(
      "data-resume-theme",
      "black",
    );
  });

  it("대소문자만 다른 theme 값은 해당 테마로 보인다", async () => {
    expect(await renderPage({ theme: "BLUE" })).toHaveAttribute("data-resume-theme", "blue");
  });

  it("탭 제목에 이력서 주인의 이름이 들어간다", () => {
    expect(String(metadata.title)).toContain("오하늘");
  });

  it("검색 엔진에는 노출하지 않는다", () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});
