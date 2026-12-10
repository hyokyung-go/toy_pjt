import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResumeView } from "@/components/resume-view";
import type { Resume } from "@/lib/resume";

const fullResume: Resume = {
  name: "박지후",
  role: "데이터 엔지니어 · 경력 5년",
  summary: "물류 수요 예측 파이프라인을 만들었습니다.",
  email: "jihoo.park@example.com",
  links: [
    { label: "GitHub", url: "https://github.com/jihoo-park" },
    { label: "포트폴리오", url: "https://jihoo.example.com" },
  ],
  experience: [
    {
      period: "2020.04 – 현재",
      organization: "바다물류 · 데이터팀",
      title: "데이터 엔지니어",
      highlights: ["일일 배치 처리 시간 3시간 단축"],
    },
  ],
  projects: [
    {
      period: "2023.01 – 2023.06",
      name: "수요 예측 대시보드",
      role: "개인 프로젝트",
      highlights: ["창고별 예측 오차 시각화"],
      url: "https://github.com/jihoo-park/demand-board",
    },
  ],
  skills: [{ group: "언어", items: ["Python", "SQL"] }],
  education: [
    { period: "2012.03 – 2018.02", school: "가람대학교 산업공학과", degree: "학사" },
  ],
  certifications: [{ date: "2021.05", name: "정보처리기사" }],
  updatedAt: "2026.11.30",
};

function sectionHeadings() {
  return screen
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
}

describe("공개 이력서 화면", () => {
  it("이력서 전체 내용을 보여 준다", () => {
    render(<ResumeView resume={fullResume} theme="black" />);

    expect(screen.getByRole("heading", { level: 1, name: "박지후" })).toBeInTheDocument();
    expect(screen.getByText("데이터 엔지니어 · 경력 5년")).toBeInTheDocument();
    expect(screen.getByText("물류 수요 예측 파이프라인을 만들었습니다.")).toBeInTheDocument();
    expect(screen.getByText("바다물류 · 데이터팀")).toBeInTheDocument();
    expect(screen.getByText("일일 배치 처리 시간 3시간 단축")).toBeInTheDocument();
    expect(screen.getByText("수요 예측 대시보드")).toBeInTheDocument();
    expect(screen.getByText("Python")).toBeInTheDocument();
    expect(screen.getByText("가람대학교 산업공학과")).toBeInTheDocument();
    expect(screen.getByText("정보처리기사")).toBeInTheDocument();
  });

  it("최종 업데이트 날짜를 보여 준다", () => {
    render(<ResumeView resume={fullResume} theme="black" />);

    expect(screen.getByText(/최종 업데이트 2026\.11\.30/)).toBeInTheDocument();
  });

  it("편집, 로그인, 테마 전환 컨트롤이 없다", () => {
    render(<ResumeView resume={fullResume} theme="black" />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
    expect(screen.queryByText(/로그인|편집|테마/)).not.toBeInTheDocument();
  });

  it("섹션은 경력, 프로젝트, 기술, 학력, 자격·수상 순서로 보인다", () => {
    render(<ResumeView resume={fullResume} theme="black" />);

    expect(sectionHeadings()).toEqual(["경력", "프로젝트", "기술", "학력", "자격·수상"]);
  });

  it("항목이 없는 섹션은 제목까지 보이지 않는다", () => {
    render(
      <ResumeView
        resume={{ ...fullResume, projects: [], certifications: [] }}
        theme="black"
      />,
    );

    expect(sectionHeadings()).toEqual(["경력", "기술", "학력"]);
  });

  it("이메일을 누르면 메일 작성이 열린다", () => {
    render(<ResumeView resume={fullResume} theme="black" />);

    expect(screen.getByRole("link", { name: /jihoo\.park@example\.com/ })).toHaveAttribute(
      "href",
      "mailto:jihoo.park@example.com",
    );
  });

  it("외부 링크는 새 탭에서 열린다", () => {
    render(<ResumeView resume={fullResume} theme="black" />);

    for (const [name, href] of [
      [/GitHub/, "https://github.com/jihoo-park"],
      [/포트폴리오/, "https://jihoo.example.com"],
      [/github\.com\/jihoo-park\/demand-board/, "https://github.com/jihoo-park/demand-board"],
    ] as const) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    }
  });

  it("고른 색 테마를 이력서에 입힌다", () => {
    render(<ResumeView resume={fullResume} theme="beige" />);

    const article = screen.getByRole("article");
    expect(article).toHaveAttribute("data-resume-theme", "beige");
    expect(within(article).getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
});
