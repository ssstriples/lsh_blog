# 📓 개발 이력 로그 (Dev Log)

> 이 폴더는 `tasks.md`의 각 태스크(T001, T002 …)를 실제로 진행하면서
> **"무엇을, 왜, 어떻게"** 했는지 상세히 기록하는 개발 일지입니다.
>
> - 목적 1: 나중에 같은 환경을 다시 세팅하거나, 다른 프로젝트에 이식할 때 참고
> - 목적 2: `content/posts/`에 있는 블로그 게시글의 "원본 재료"로 사용
> - 작성 원칙: **왜 이 선택을 했는지 근거**를 반드시 남긴다 (버전, 이유, 대안 비교 등)

## 로그 목록

| 파일 | Phase | 내용 | 날짜 |
|------|-------|------|------|
| [2026-08-07_phase0-1_dev-environment.md](./2026-08-07_phase0-1_dev-environment.md) | Phase 0-1 | Node/pnpm 버전 확인, VS Code 확장, GitHub 레포, `.gitignore` | 2026-08-07 |
| [2026-08-07_phase0-2_nextjs-scaffolding.md](./2026-08-07_phase0-2_nextjs-scaffolding.md) | Phase 0-2 | Next.js 16 프로젝트 생성, 폴더 구조, ESLint/Prettier, shadcn/ui, 다크모드 | 2026-08-07 |
| [2026-08-07_phase0-3_backend-setup.md](./2026-08-07_phase0-3_backend-setup.md) | Phase 0-3 | Express+TypeScript 서버, Helmet/RateLimit/에러핸들러/Winston/CORS 보안 미들웨어 | 2026-08-07 |
| [2026-08-07_phase0-4_database-setup.md](./2026-08-07_phase0-4_database-setup.md) | Phase 0-4 / Phase 1 | Prisma Postgres 연결, Prisma 7 신규 설정(`prisma.config.ts`), 드라이버 어댑터, 전체 스키마 설계+마이그레이션 | 2026-08-07 |
| [2026-08-10_phase0-5_env-management-followup.md](./2026-08-10_phase0-5_env-management-followup.md) | Phase 0-5 | 프론트엔드 `.env.local`/`.env.example` 추가, `frontend/.gitignore`의 `.env.example` 오차단 문제 수정, JWT 시크릿/필수 환경변수 검증 재확인 | 2026-08-10 |
| [2026-08-07_phase2_auth-system.md](./2026-08-07_phase2_auth-system.md) | Phase 2 | 회원가입/로그인/토큰 재발급/로그아웃 API, JWT Access+Refresh, bcrypt, Rate Limiting, 인증/인가 미들웨어 | 2026-08-07 |
| [2026-08-10_phase3_post-crud-ownership.md](./2026-08-10_phase3_post-crud-ownership.md) | Phase 3 | 게시글 CRUD API, 소유권 검증 미들웨어(`requireOwnership`), slug 자동 생성, DOMPurify XSS 방지, 마이페이지/공개 프로필/관리자 모더레이션 라우트 | 2026-08-10 |
| [2026-08-10_phase2-3_frontend-auth-nextauth.md](./2026-08-10_phase2-3_frontend-auth-nextauth.md) | Phase 2-3 | NextAuth v5 Credentials Provider로 백엔드 JWT 로그인 연결, refreshToken JSON 응답 워크어라운드, accessToken 자동 갱신, `/login`·`/signup` 화면, 헤더 로그인 상태, `/my/*`·`/admin/*` 라우트 보호(`middleware.ts`→`proxy.ts` 리네임) | 2026-08-10 |
| [2026-08-14_phase3-3_categories-tags-api.md](./2026-08-14_phase3-3_categories-tags-api.md) | Phase 3-3 | 카테고리 CRUD API(관리자 전용)/조회 API(공개), 태그 조회 API, `slugify` strict 모드가 한글을 전부 제거해 빈 슬러그가 되는 버그 수정, 터미널 인코딩 문제 우회 테스트 | 2026-08-14 |
| [2026-08-10_phase3-2_image-upload-cloudinary.md](./2026-08-10_phase3-2_image-upload-cloudinary.md) | Phase 3-2 | Cloudinary 이미지 업로드 API, multer memoryStorage + 5MB/타입 제한, MulterError→AppError 변환, `CLOUDINARY_*` 필수 환경변수 검증 추가 | 2026-08-10 |
| [2026-09-04_phase3-4_post-list-detail-frontend.md](./2026-09-04_phase3-4_post-list-detail-frontend.md) | Phase 3-4 | TanStack Query 목록 페이지(홈/카테고리/태그/작성자), `PostGrid` 공통화, 상세 페이지는 ISR(Server Component)로 구현, DOMPurify 재sanitize + Shiki 듀얼테마 하이라이팅 + 한글 보존 TOC 자동생성 파이프라인 | 2026-09-04 |
| [2026-10-31_phase3-5_post-editor-frontend.md](./2026-10-31_phase3-5_post-editor-frontend.md) | Phase 3-5 | TipTap v3 에디터(lowlight 코드블록/표/이미지), `/posts/new`·`/posts/[id]/edit`(서버에서 소유권 403 처리, 신규 `GET /api/posts/:id/edit`), Zustand localStorage 30초 자동저장, 발행/임시저장/삭제 UI + ISR 즉시 재검증(Server Action), `/my/posts`·`/admin/posts` 필터 목록, Zod 4 `.partial()`+`.default()`로 발행글이 비공개로 바뀌던 버그 수정 | 2026-10-31 |
| [2026-10-31_phase4_comment-system.md](./2026-10-31_phase4_comment-system.md) | Phase 4 | 댓글 트리 조회(1회 쿼리 + Map 조립, 삭제 댓글 자리 유지/정리), 회원/게스트(닉네임+비밀번호, `guestPasswordHash` 마이그레이션) 작성, `requireOwnership` 재사용 삭제 + 게스트 비밀번호 삭제, 작성/비밀번호 Rate Limit, DOMPurify 평문 sanitize(`&lt;` 깨짐 회피), 댓글 UI·관리자 모더레이션, 살아남은 dev 서버 프로세스 트러블슈팅 | 2026-10-31 |
| [2026-10-31_phase5_search-likes-dashboard.md](./2026-10-31_phase5_search-likes-dashboard.md) | Phase 5 | 검색 API/화면(ILIKE + 검색어 주변 미리보기·하이라이트), 좋아요(계정/서버 발급 HttpOnly guestId 쿠키, NULL unique 함정 → `@@unique([postId, guestId])`), 관리자 대시보드(KST 14일 조회수 추이, 삭제 글 제외로 숫자 기준 통일, dataviz 절차 적용 Recharts 차트), 회원 정지/해제 + `requireActiveUser`로 정지 직후 남은 토큰의 쓰기 차단, `migrate diff` 수동 마이그레이션, puppeteer 브라우저 확인으로 Base UI `nativeButton` 기존 경고 수정 | 2026-10-31 |
| [2026-10-31_phase6_ai-writing-pipeline.md](./2026-10-31_phase6_ai-writing-pipeline.md) | Phase 6 | AI 명세서 파이프라인: 프로젝트 컨텍스트를 담은 1·2단계 프롬프트 확정, `@anthropic-ai/sdk`(claude-opus-5-5, 스트리밍·구조화 출력·캐싱·거절 폴백), 관리자 전용 "AI 초안 생성"(3단계, 비용 보호), `pnpm ai:pipeline` CLI(`docs/generated/`), API 키 없이 mock 서버로 검증 → 구조화 출력 거절/잘림 시 500 버그 수정, body-parser 100kb/깨진 JSON 500 기존 버그 수정 | 2026-10-31 |
| [2026-12-04_phase7_seo-and-polish.md](./2026-12-04_phase7_seo-and-polish.md) | Phase 7 | 페이지별 메타/OG 이미지(한글 폰트 서브셋), 내장 sitemap/robots/RSS, JSON-LD(`<` 이스케이프), 메타데이터 덮어쓰기 함정(canonical), 조회수 집계를 브라우저 `POST /view`로 이동(ISR에서 방문자 미집계 버그), 72회 반응형·axe 점검(헤더 오버플로·destructive 대비·`label-content-name-mismatch`), Lighthouse 97~100 | 2026-12-04 |
| [2026-12-04_phase8_deploy-prep-ci-security.md](./2026-12-04_phase8_deploy-prep-ci-security.md) | Phase 8 | 배포 준비: `pnpm start` 미동작(tsc-alias), trust proxy·X-Forwarded-For 위조 차단, Next.js 치명적 RCE 등 취약점 패치(`pnpm.overrides`, 메이저 고정 시행착오), 게스트 쿠키 SameSite, Rate Limit 상향, GitHub Actions CI/보안 감사/Dependabot, 스모크 테스트 스크립트, 사용자 가이드 8편 | 2026-12-04 |
| [2026-12-09_phase9_security-hardening.md](./2026-12-09_phase9_security-hardening.md) | Phase 9 | 보안 점검 후속: 로그인 Rate Limit 방문자별 분리(`INTERNAL_API_SECRET`), HTML sanitize 단일화(iframe/style 차단), 리프레시 토큰 DB 회전·재사용 감지, 오픈 리다이렉트·CSP·업로드/검색 제한, 68개 보안 점검 스크립트 + 시간 이동으로 토큰 회전 검증 |
| [2026-12-24_phase10_full-review-fixes.md](./2026-12-24_phase10_full-review-fixes.md) | Phase 10 (T121~T128) | 전체 비평 2회(로직·보안 / 디자인·편의성)와 후속 수정 — 토큰 미리 갱신·세션 복구, 원고 유실 방지, 한글 주소, 답글 깊이 상한, 모바일·404 화면, 회귀 테스트 78개 |
| [2026-12-24_phase10_review-findings.md](./2026-12-24_phase10_review-findings.md) | Phase 10 (비평 목록) | 1·2차 비평 지적 45건의 심각도·처리 결과·확인 방법, 남은 일과 아무도 보지 못한 영역 |
| [2027-01-01_phase12_account-withdrawal-legal.md](./2027-01-01_phase12_account-withdrawal-legal.md) | Phase 12 (T132~T134) | 회원 탈퇴(개인정보 삭제, 공개 글·댓글은 "탈퇴한 회원"으로 유지), 개인정보처리방침·이용약관, semver 취약점 패치, 보안 테스트 92개 |
| [2027-01-02_phase13_design-system-redesign.md](./2027-01-02_phase13_design-system-redesign.md) | Phase 13 (T135~T137) | 공식 디자인 시스템 문서를 근거로 한 디자인 개편: Pretendard·강조색·다크 모드 단계, 카드 그리드 → 목록, 스켈레톤, 터치 영역 44px |

## 작성 규칙

1. 파일명: `YYYY-MM-DD_phaseX-Y_주제.md`
2. 각 문서 상단에 관련 `tasks.md` 태스크 번호(T00X)를 명시
3. 명령어는 실제로 실행한 그대로 코드블록에 남긴다 (복붙 가능하게)
4. 에러가 발생했다면 "에러 → 원인 → 해결" 순서로 기록 (트러블슈팅 섹션)
5. 완료 후 `docs/00_index.md`와 `tasks.md`에도 체크 표시 반영
