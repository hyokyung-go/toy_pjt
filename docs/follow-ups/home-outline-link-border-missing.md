# 홈 화면 outline 링크 버튼의 테두리가 보이지 않음

- **Symptom**: `/`의 "Documentation" 링크 버튼(outline variant)에 테두리가 그려지지 않는다.
- **Evidence**: 같은 방식으로 만든 `/resume`의 외부 링크 버튼에서 계산된 `border-top-color`가 `rgba(0, 0, 0, 0)`이었다. 클래스 목록에 `border-transparent`와 `border-border`가 함께 남아 있었다. `app/page.tsx`는 `buttonVariants({ variant: "outline" })`를 `cn()` 없이 `<a className>`에 넣는다.
- **Suspected cause**: `buttonVariants()`는 cva 문자열만 이어 붙이고 Tailwind 클래스 충돌은 정리하지 않는다. CSS 순서상 기본 클래스의 `border-transparent`가 이긴다. `Button` 컴포넌트는 `cn()`으로 감싸서 이 문제가 없다.
- **Tried**: `/resume`에서는 `cn(buttonVariants(...))`로 감싸 해결했고, 테두리가 보이는 것을 확인했다.
- **Next step**: `app/page.tsx`의 두 링크도 `cn(buttonVariants(...))`로 감싼다. 루트 `/`를 작업 화면으로 바꾸는 작업이 먼저 오면, 그 작업에서 이 파일을 지운다.
