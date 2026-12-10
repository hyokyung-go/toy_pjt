import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  saveItem: vi.fn(),
  deleteItem: vi.fn(),
  moveItem: vi.fn(),
  setItemHidden: vi.fn(),
  saveBasics: vi.fn(),
}));
vi.mock("@/app/(app)/my-resume/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { ResumeEditor } = await import("@/components/resume-editor");

const initial = {
  basics: { name: "테스트", email: "t@example.com", updatedOn: "2026-12-01" },
  versions: [
    { id: "v1", slot: 1 as const, code: null, name: "기본", role: "직무1", summary: "", hiddenItemIds: [] },
    { id: "v2", slot: 2 as const, code: "abc234", name: "데이터", role: "직무2", summary: "", hiddenItemIds: ["e2"] },
    { id: "v3", slot: 3 as const, code: "xyz789", name: "OTA", role: "직무3", summary: "", hiddenItemIds: [] },
  ],
  items: [
    { id: "e1", section: "experience" as const, private: { role: "r", result: "", detail: "d" },
      data: { from: "2021-03", to: "", current: true, organization: "첫 회사", title: "개발자", highlights: "" } },
    { id: "e2", section: "experience" as const, private: { role: "", result: "", detail: "" },
      data: { from: "2018-01", to: "2021-02", current: false, organization: "둘째 회사", title: "개발자", highlights: "" } },
  ],
};

beforeEach(() => vi.clearAllMocks());

describe("이력서 편집 화면", () => {
  it("섹션이 정해진 순서로 보이고 비어 있는 섹션은 안내와 추가 버튼을 보인다", () => {
    render(<ResumeEditor initial={initial} />);
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles.map((t) => t?.replace(/\d+$/, ""))).toEqual(["기본 정보", "외부 링크", "경력", "프로젝트", "기술", "학력", "자격 · 수상"]);
    expect(screen.getAllByText(/비어 있는 섹션은 공개 이력서에 나오지 않습니다/)).toHaveLength(5);
  });

  it("항목 줄에 상세 항목 채움 정도가 보이고, 위·아래 버튼은 끝에서 막힌다", () => {
    render(<ResumeEditor initial={initial} />);
    expect(screen.getByText("상세 항목 2/3")).toBeInTheDocument();
    expect(screen.getByText("상세 항목 비어 있음")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "위로" })[0]).toBeDisabled();
    expect(screen.getAllByRole("button", { name: "아래로" })[1]).toBeDisabled();
  });

  it("버전을 바꾸면 보이는 항목 수와 숨김 표시가 그 버전 값으로 바뀐다", async () => {
    render(<ResumeEditor initial={initial} />);
    expect(screen.getByText(/2개 중 2개가 보입니다/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "버전 2 · 데이터" }));
    expect(screen.getByText(/2개 중 1개가 보입니다/)).toBeInTheDocument();
    expect(screen.getByText("버전 2에서 숨김")).toBeInTheDocument();
  });

  it("테마를 고르면 주소가 바뀌고, 버전 2·3은 코드가 붙는다", async () => {
    render(<ResumeEditor initial={initial} />);
    const url = () => screen.getByTestId("application-url").textContent;
    expect(url()).toMatch(/\/resume\?theme=black$/);
    await userEvent.click(screen.getByRole("radio", { name: "빨강" }));
    expect(url()).toMatch(/\/resume\?theme=red$/);
    await userEvent.click(screen.getByRole("tab", { name: "버전 3 · OTA" }));
    expect(url()).toMatch(/\/resume\?v=xyz789&theme=red$/);
  });

  it("필수 칸이 비어 있으면 칸마다 오류가 보이고 저장 요청을 보내지 않는다", async () => {
    render(<ResumeEditor initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: "경력 추가" }));
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(screen.getByText("필수 칸을 채워야 저장할 수 있습니다")).toBeInTheDocument();
    expect(screen.getByText("회사 · 팀 칸을 채워 주세요.")).toBeInTheDocument();
    expect(screen.getByText("시작 연월을 입력해 주세요.")).toBeInTheDocument();
    expect(actions.saveItem).not.toHaveBeenCalled();
  });

  it("저장 실패 시 실패 안내와 다시 저장이 보이고 쓴 내용이 남는다", async () => {
    actions.saveItem.mockResolvedValue({ ok: false, message: "저장하지 못했습니다." });
    render(<ResumeEditor initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: "학력 추가" }));
    await userEvent.type(screen.getByLabelText(/학교/), "가람대");
    await userEvent.type(screen.getByLabelText("시작 연월"), "2012-03");
    await userEvent.type(screen.getByLabelText("끝 연월"), "2018-02");
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(await screen.findByText("저장하지 못했습니다")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다시 저장" })).toBeEnabled();
    expect(screen.getByLabelText(/학교/)).toHaveValue("가람대");
  });

  it("저장하지 않은 변경이 있으면 다른 항목을 열 때 묻고, 계속 쓰기를 고르면 그대로다", async () => {
    render(<ResumeEditor initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: /첫 회사/ }));
    await userEvent.type(screen.getByLabelText(/직함/), "!");
    await userEvent.click(screen.getByRole("button", { name: /둘째 회사/ }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "계속 쓰기" }));
    expect(screen.getByLabelText(/직함/)).toHaveValue("개발자!");
  });

  it("삭제 확인 창이 세 버전과 상세 항목 삭제를 알린다", async () => {
    render(<ResumeEditor initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: /첫 회사/ }));
    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("세 버전의 공개 이력서에서 모두 바로 사라집니다");
    expect(dialog).toHaveTextContent("비공개 상세 항목도 함께 지워집니다");
    expect(dialog).toHaveTextContent("되돌릴 수 없습니다");
  });
});
