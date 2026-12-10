<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:supabase-live-context (managed by add-stack-context) -->

## Supabase (hosted, project `e-jik`)

- Supabase 작업을 시작하기 전에 `.claude/skills/supabase`를 읽고, 스키마·RLS·마이그레이션을 바꾸기 전에는 `.claude/skills/supabase-postgres-best-practices`도 읽는다. 두 스킬은 `npx skills update`로 갱신한다.
- Supabase는 자주 바뀐다. 작업할 때마다 공식 문서 색인 `https://supabase.com/llms.txt`(각 페이지는 URL 끝에 `.md`)와 `https://supabase.com/changelog.md`의 `breaking-change` 항목을 새로 받아 확인한다. 저장소에 복사해 두지 않는다.
- 받아 온 내용은 설치된 버전(`package.json`의 `@supabase/ssr`, `@supabase/supabase-js`, `npx supabase --version`)과 맞춰 본다. CLI v3는 기본 대상이 로컬이므로 hosted 프로젝트에는 `--remote`를 붙인다.
- 스키마 변경은 `supabase/migrations/`에 파일로 남기고 CLI로 hosted 프로젝트에 적용한다. 대시보드에 SQL을 직접 붙여 넣지 않는다.

<!-- END:supabase-live-context -->

# 언어

모든 대화는 한글로 한다. 답변, 질문, 커밋 메시지, PR 문안까지 해당된다.

경로, 명령어, 식별자, 라이브러리 이름, 로그 인용은 원문을 유지한다.

# 브라우저 검증

- 실행 중인 앱의 런타임 검증은 `next-dev-loop` 스킬(`/_next/mcp` + `agent-browser`)로 한다. 브라우저 확인을 요구하는 다른 스킬(`implement`, `build-prototype` 등)도 같은 도구를 쓴다.
- `agent-browser`를 세션에서 처음 쓰기 전에 `agent-browser skills get core`를 실행해 설치된 버전의 사용법을 읽고 따른다.
- Playwright(`e2e/*.spec.ts`, `bun run test:e2e`)는 반복 실행할 E2E 테스트 코드 전용이다. 런타임 검증을 Playwright 스크립트로 대신하지 않는다.
