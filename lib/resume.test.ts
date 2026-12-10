import { describe, expect, it } from "vitest";

import { resolveResumeTheme } from "@/lib/resume";

describe("색 테마 해석", () => {
  it.each(["red", "blue", "black", "beige"])(
    "theme=%s는 그 테마가 된다",
    (value) => {
      expect(resolveResumeTheme(value)).toBe(value);
    },
  );

  it("theme 값이 없으면 검정이 된다", () => {
    expect(resolveResumeTheme(undefined)).toBe("black");
  });

  it("네 가지 외의 값이면 검정이 된다", () => {
    expect(resolveResumeTheme("purple")).toBe("black");
    expect(resolveResumeTheme("")).toBe("black");
  });

  it("대소문자만 다른 값은 해당 테마로 본다", () => {
    expect(resolveResumeTheme("RED")).toBe("red");
    expect(resolveResumeTheme("Beige")).toBe("beige");
  });

  it("theme가 여러 번 붙으면 첫 값을 쓴다", () => {
    expect(resolveResumeTheme(["blue", "red"])).toBe("blue");
  });
});
