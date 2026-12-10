# Noto Sans KR 글꼴 조각을 받지 못하면 모든 페이지가 500

- **Symptom**: `next dev`를 처음 띄운 직후 `/`와 `/resume`가 모두 500을 돌려줬다.
- **Evidence**: `/_next/mcp`의 `get_compilation_issues`에 `[next]/internal/font/google/noto_sans_kr_*.module.css`에서 `Module not found: Can't resolve '@vercel/turbopack-next/internal/font/google/font'` 오류가 여러 건 나왔다. 같은 시점에 `fonts.googleapis.com`과 `fonts.gstatic.com`은 200으로 응답했다. 개발 서버를 재시작하자 오류 없이 200이 됐다(2026-12-10, Next.js 16.4.5 Turbopack).
- **Suspected cause**: 루트 레이아웃의 `Noto_Sans_KR`은 unicode-range 조각을 100개 넘게 내려받는다. Turbopack은 그중 하나라도 받지 못하면 CSS 모듈 해석이 실패하고, 레이아웃을 쓰는 모든 페이지가 함께 깨진다.
- **Tried**: 개발 서버 재시작으로 회복했다. 프로덕션 빌드에서도 같은 일이 생기는지는 확인하지 못했다.
- **Next step**: 배포 위치를 정할 때(spec의 Deferred point) 프로덕션 빌드를 몇 번 반복해서 재현되는지 본다. 재현되면 `next/font/local`로 글꼴 파일을 저장소에 두는 방식을 검토한다.
