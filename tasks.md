# 🗂️ lsh_blog 구현 태스크 목록 (세분화)

> 각 태스크는 **1~4시간 이내**에 완료 가능한 단위로 분리했습니다.  
> onggi-shop `tasks.md` 형식을 그대로 참고하여 작성했습니다.

---

## 진행 상태 범례
- `[ ]` 미시작
- `[~]` 진행 중
- `[x]` 완료

---

## 📦 PHASE 0 — 프로젝트 초기 세팅

### 0-1. 개발 환경 구성
- [x] **T001** Node.js / pnpm 버전 확인 (Node v22.20.0 / npm 10.9.3 / pnpm 10.33.0)
- [x] **T002** VS Code 익스텐션 확인 (ESLint, Prettier, Prisma, Tailwind CSS IntelliSense) — 모두 설치됨, `.vscode/extensions.json`에 권장 확장 등록
- [x] **T003** GitHub 레포지토리 생성 (`lsh_blog`) — `origin: ssstriples/lsh_blog` 연결 확인
- [x] **T004** `.gitignore` 작성 (node_modules, .env, .next)

### 0-2. 프론트엔드 스캐폴딩
- [x] **T005** `pnpm create next-app` — Next.js (TypeScript + App Router + Tailwind) — `frontend/` 생성, Next.js 16 / React 19
- [x] **T006** `src/` 디렉토리 구조 생성 (app / components / lib / hooks / types / store)
- [x] **T007** ESLint + Prettier 설정 — `eslint-config-prettier`, `prettier-plugin-tailwindcss` 적용
- [x] **T008** `shadcn/ui` 초기화
- [x] **T009** 공통 컴포넌트 설치 (Button, Input, Card, Dialog, Badge, Toast→sonner)
- [x] **T009-S** `next-themes` 설치 및 다크모드 ThemeToggle 컴포넌트 구현
- [x] **T009-D** 📄 개발 이력 문서화 — `docs/dev-log/`에 Phase 0-1/0-2 상세 로그 작성 + `content/posts/`에 초보자용 블로그 게시글 초안 작성

> 📝 **문서화 규칙**: 이후 모든 Phase/기능 구현 완료 시, `docs/dev-log/YYYY-MM-DD_phaseX-Y_주제.md`에 상세 개발 로그를,
> 기능 단위(로그인, 게시글 CRUD 등) 완료 시 `content/posts/`에 초보자 친화적 블로그 원고를 함께 작성한다.

### 0-3. 백엔드 초기 세팅
- [x] **T010** `backend/` Express 프로젝트 생성
- [x] **T011** Express 기본 서버 구성 (`app.ts`, `server.ts`, cors, json 미들웨어)
- [x] **T012** 폴더 구조 생성 (routes / controllers / services / middlewares / schemas / lib)
- [x] **T013** `nodemon` + `ts-node` 개발 서버 실행 설정
- [x] **T013-S** 🔐 `helmet` 보안 헤더 설정
- [x] **T013-S2** 🔐 전역 Rate Limiting 설정 (`express-rate-limit`)
- [x] **T013-S3** 🔐 전역 에러 핸들러 (스택 트레이스 미노출)
- [x] **T013-S4** 🔐 `winston` 로거 설정
- [x] **T013-S5** 🔐 CORS 허용 출처 명시적 제한
- [x] **T013-D** 📄 개발 이력 문서화 — `docs/dev-log/2026-08-07_phase0-3_backend-setup.md` + 블로그 게시글 #2 작성

### 0-4. 데이터베이스 세팅
- [x] **T014** Prisma Postgres(클라우드) 프로젝트 생성 및 연결 URL 확보 (`lsh_blog`, ap-northeast-1)
- [x] **T015** 백엔드에 Prisma 설치 (`prisma` v7.9.1, `@prisma/client`, `@prisma/adapter-pg`, `pg`)
- [x] **T016** `prisma.config.ts` 작성 및 `DATABASE_URL` 설정 (Prisma 7 신규 설정 방식 — datasource url이 schema.prisma에서 분리됨)
- [x] **T017** `schema.prisma`에 [`03_db_schema_erd.md`](./docs/03_db_schema_erd.md) 전체 모델 작성 후 `prisma generate` 확인 — 드라이버 어댑터(`PrismaPg`) 적용, `/health` 엔드포인트에서 DB 연결 확인 완료
- [x] **T017-D** 📄 개발 이력 문서화 — `docs/dev-log/2026-08-07_phase0-4_database-setup.md` + 블로그 게시글 #3 작성

### 0-5. 환경변수 관리
- [x] **T018** `.env.local` (Next.js) — `NEXT_PUBLIC_API_URL` 등록 (NEXTAUTH_SECRET/URL은 Phase 2-3 NextAuth 도입 시 `.env.example`에 주석으로 안내, 실사용 시점에 추가)
- [x] **T019** `.env` (Backend) — DATABASE_URL, JWT_ACCESS/REFRESH_SECRET, PORT(4100), CORS_ORIGIN, LOG_LEVEL 등 모두 설정 완료
- [x] **T020** `.env.example` 작성 — `frontend/.env.example`, `backend/.env.example` 모두 작성
- [x] **T020-S** 🔐 `.gitignore`에 `.env*`, `*.pem` 추가 확인 — `frontend/.gitignore`가 `.env*`를 전부 무시해 `.env.example`까지 가려지던 문제 발견, `!.env.example` 예외 규칙 추가로 수정
- [x] **T020-S2** 🔐 JWT_ACCESS_SECRET / JWT_REFRESH_SECRET 랜덤 생성 (서로 다른 값, 각 96자리 hex)
- [x] **T020-S3** 🔐 서버 시작 시 필수 환경변수 런타임 검증 (`validateEnv.ts`, `DATABASE_URL` 포함 5개 항목 확인)

---

## 🗄️ PHASE 1 — DB 스키마 설계

- [x] **T021** `User` 모델 작성 (id, email, password, name, role, status, provider, providerId)
- [x] **T022** `Category` 모델 작성 (flat 구조)
- [x] **T023** `Tag`, `PostTag` 모델 작성 (N:M)
- [x] **T024** `Post` 모델 작성 (title, slug, content, status, viewCount, thumbnailUrl, authorId)
- [x] **T025** `Comment` 모델 작성 (parentId self-ref, guestName, userId)
- [x] **T026** `PostView`, `PostLike` 모델 작성 (조회수/좋아요 어뷰징 방지)
- [x] **T027** `prisma migrate dev --name init` 실행 및 테이블 생성 확인
- [x] **T028** ERD 관계 최종 검토 및 `prisma generate`

---

## 👤 PHASE 2 — 회원 인증 시스템 (회원가입 + 로그인)

> ⚠️ **2차 개정 (2026-08-07)**: "관리자 전용 로그인"에서 **"누구나 회원가입 후 로그인 가능"**으로 변경.
> 관리자(ADMIN)는 회원가입으로 생성된 계정 중 `role`을 수동으로 승격하는 방식(시드/DB 직접 수정)으로 운영.

### 2-0. 회원가입 API (Backend) 🆕
- [x] **T028-S** `POST /api/auth/signup` 라우트 생성 (이메일/비밀번호/닉네임)
- [x] **T028-S2** Zod 회원가입 입력 검증 (이메일 형식, 비밀번호 강도)
- [x] **T028-S3** 이메일 중복 체크 → 409 응답
- [x] **T028-S4** `bcrypt.hash()` 비밀번호 해싱 후 저장 (role: USER 기본값)
- [x] **T028-S5** 🔐 회원가입 Rate Limit (5회/1시간, 대량 가입 방지)

### 2-1. 로그인 API (Backend)
- [x] **T029** `POST /api/auth/login` 라우트 생성
- [x] **T030** Zod 입력 검증 스키마 작성
- [x] **T031** 이메일 조회 → `bcrypt.compare()` 비밀번호 검증
- [x] **T031-S** 🔐 `status === 'SUSPENDED'` 계정 로그인 차단 (403 + 안내 메시지)
- [x] **T032** Access Token(15분) 발급
- [x] **T033** Refresh Token(7일) → HttpOnly Cookie 설정
- [x] **T034** `POST /api/auth/refresh` — 재발급
- [x] **T035** `POST /api/auth/logout` — 쿠키 만료 처리
- [x] **T035-S** 🔐 로그인 Rate Limit (5회/15분)
- [x] **T035-S2** 🔐 이메일 열거/타이밍 어택 방지 로직 적용
- [x] **T035-S3** 🔐 로그인 성공/실패 보안 로그 기록

### 2-2. 인증/인가 미들웨어 (Backend)
- [x] **T036** `authMiddleware.ts` — JWT 검증 (로그인 여부만 확인)
- [x] **T037** `requireAdmin` — role === 'ADMIN' 체크 (모더레이션 라우트 전용, `authMiddleware.ts`에 포함)
- [x] **T037-S** 🆕 `ownershipMiddleware.ts` — 리소스의 `authorId`/`userId` === `req.user.id` 검증, ADMIN은 예외 통과 (팩토리 함수 `requireOwnership(getOwnerId)`로 구현, 게시글 CRUD에 적용)
- [x] **T038** 미들웨어 적용 테스트 — curl로 회원가입/로그인/리프레시/로그아웃/중복이메일(409) 케이스 검증 완료
- [x] **T038-D** 📄 개발 이력 문서화 — `docs/dev-log/2026-08-07_phase2_auth-system.md` + 블로그 게시글 #4 작성

### 2-3. 로그인/회원가입 화면 + NextAuth (Frontend)
- [x] **T039** NextAuth v5 설치 및 Credentials Provider 설정 (`frontend/src/lib/auth.ts` — authorize()가 백엔드 `/api/auth/login` 호출, jwt/session 콜백에서 accessToken 자동 갱신)
- [x] **T040** `/login` 페이지 생성 (모든 유저 대상) (`frontend/src/app/login/page.tsx`)
- [x] **T040-S** 🆕 `/signup` 페이지 생성 (이메일/비밀번호/닉네임 입력 폼) (`frontend/src/app/signup/page.tsx` — 가입 후 자동 로그인)
- [x] **T041** 로그인 성공 시 이전 페이지(또는 홈)로 리다이렉트, 실패 시 에러 표시 (callbackUrl 지원, 백엔드 에러 메시지 그대로 노출)
- [x] **T042** 헤더에 로그인 상태에 따른 "글쓰기 ✏️" 버튼 및 "마이페이지/로그아웃" 메뉴 노출 (`frontend/src/components/layout/header.tsx`)
- [x] **T043** 로그아웃 처리 (헤더 드롭다운에서 `signOut({ callbackUrl: "/" })`)
- [x] **T044** `/my/*` 경로 미들웨어 접근 제어 (비로그인 → `/login` 리다이렉트), `/admin/*`는 비관리자 → 403 (`frontend/src/proxy.ts` — Next.js 16 미들웨어 파일 컨벤션이 `proxy.ts`로 변경됨에 따라 리네임)
  - curl 기반 기능 테스트 완료: 회원가입 → NextAuth 로그인(세션 쿠키 발급) → `/api/auth/session` 확인 → `/my/*` 비로그인 시 `/login?callbackUrl=` 리다이렉트 → `/admin` 비관리자 접근 시 `/403` 리다이렉트 → 로그아웃 후 세션 클리어, 모두 정상 동작 확인

---

## 📝 PHASE 3 — 게시글 시스템 (전 유저 CRUD + 소유권 검증)

> ⚠️ **2차 개정 (2026-08-07)**: `/api/admin/posts` 관리자 전용 경로 → `/api/posts` 일반 경로 + Ownership 검증으로 변경.
> `/api/admin/posts`는 이제 "모더레이션(강제 삭제/비공개)" 전용 별도 라우트로 유지.

### 3-1. 게시글 CRUD API (Backend)
- [x] **T045** `POST /api/posts` — 생성 (slug 자동 생성 로직 포함, `authorId`는 `req.user.id`로 서버에서 강제 설정)
- [x] **T046** `PATCH /api/posts/:id` — 수정 (🔑 `ownershipMiddleware` 적용: 본인 글만, ADMIN 예외)
- [x] **T047** `DELETE /api/posts/:id` — 소프트 삭제 (🔑 소유권 검증, ADMIN 예외)
- [x] **T048** `PATCH /api/posts/:id/status` — DRAFT/PUBLISHED 전환 (🔑 소유권 검증)
- [x] **T049** `GET /api/posts` — 목록 (페이지네이션, 카테고리/태그/**작성자(authorId)** 필터, 정렬)
- [x] **T050** `GET /api/posts/:slug` — 상세 + 조회수 증가 (IP 해시 기반 중복 방지, `PostView` 활용)
- [x] **T050-S** 🔐 게시글 생성/수정 API에 XSS 방지용 서버사이드 DOMPurify sanitize 적용 (`isomorphic-dompurify`)
- [x] **T050-S2** 🆕 `GET /api/users/me/posts` — 내가 쓴 글 목록 (마이페이지, DRAFT 포함)
- [x] **T050-S3** 🆕 `GET /api/users/:id/posts` — 특정 작성자의 공개(PUBLISHED) 글 목록
- [x] **T050-S4** 🆕 `GET /api/admin/posts` — 전체 게시글 목록 (모더레이션용, 🛡️)
- [x] **T050-S5** 🆕 `DELETE /api/admin/posts/:id` — 관리자 강제 삭제/비공개 전환 (🛡️, 소유권 무관)
- [x] **T050-D** 📄 개발 이력 문서화 — `docs/dev-log/2026-08-10_phase3_post-crud-ownership.md` + 블로그 게시글 #5 작성

### 3-2. 이미지 업로드 (Backend)
- [x] **T051** Cloudinary 설정 및 `POST /api/posts/upload-image` 구현 (🔒 로그인 유저 누구나) — `lib/cloudinary.ts`, `services/uploadService.ts`(upload_stream으로 디스크에 파일 남기지 않음), 서버 시작 시 `CLOUDINARY_*` 환경변수 검증 추가
- [x] **T052** multer 미들웨어 연동 (파일 크기/타입 제한) — `middlewares/uploadMiddleware.ts`: 메모리 스토리지, 5MB 제한, jpeg/png/webp/gif만 허용, MulterError를 AppError로 변환하여 전역 에러 핸들러와 통합

### 3-3. 카테고리/태그 API (Backend)
- [x] **T053** `GET /api/categories`, `POST/PATCH/DELETE /api/admin/categories` (카테고리는 계속 관리자 전용) — `categorySchema.ts`/`categoryService.ts`/`categoryController.ts`/`categoryRoutes.ts` 신규 작성, `adminRoutes.ts`에 관리자 CRUD 등록. 한글 카테고리명 slug 생성 시 `slugify` strict 모드가 비-라틴 문자를 전부 제거해 빈 슬러그가 되는 버그를 발견해 fallback 로직 추가로 수정
- [x] **T054** `GET /api/tags`, 태그 생성은 게시글 저장 시 자동 upsert (모든 유저 가능) — upsert 로직은 `postService.ts`에 이미 구현되어 있었고, 이번에 `GET /api/tags` 목록 라우트(게시글 수 많은 순 정렬) 추가 완료
  - 기능 테스트 완료(Node fetch 기반, 터미널 한글 인코딩 문제 우회): 카테고리 생성(한글명 slug 정상 생성 확인)/수정/삭제, 비로그인 생성 시도 401 차단, `GET /api/categories`·`GET /api/tags` 공개 조회 모두 정상 동작 확인

### 3-4. 게시글 목록/상세 (Frontend)
- [x] **T055** TanStack Query 설정 및 `usePosts`, `usePost`, **`useMyPosts`** 훅 작성 — `@tanstack/react-query` 설치, `components/layout/providers.tsx`에 `QueryClientProvider` 추가, `hooks/usePosts.ts`(`GET /api/posts`)·`hooks/usePost.ts`(`GET /api/posts/:slug`)·`hooks/useMyPosts.ts`(`GET /api/users/me/posts`, `useSession` accessToken 사용) 구현
- [x] **T056** 홈(`/`) 페이지 — PostCard 그리드(작성자 닉네임 표시) + 페이지네이션 — `app/page.tsx`(서버 컴포넌트, `PageProps<"/">`로 `searchParams.page` 파싱) → `components/post/PostGrid.tsx`(클라이언트, `usePosts` 훅으로 조회) → `components/post/PostCard.tsx`, `components/common/Pagination.tsx` 구현. Cloudinary 썸네일 표시를 위해 `next.config.ts`에 `images.remotePatterns` 추가
- [x] **T057** `/category/[slug]`, `/tag/[slug]` 목록 페이지 — `PostGrid`를 `category`/`tag` 필터 + `basePath`를 받도록 확장, `CategoryPostList`/`TagPostList`(각각 `useCategories`/`useTags`로 이름 표시) + `app/category/[slug]/page.tsx`, `app/tag/[slug]/page.tsx` 구현
- [x] **T057-S** 🆕 `/users/[id]` 작성자 공개 프로필 페이지 (해당 유저의 PUBLISHED 글 목록) — 별도 회원 정보 API가 없어 `GET /api/posts?authorId=`(=`GET /api/users/:id/posts`와 동일 로직)로 목록의 첫 글에서 닉네임을 추출해 헤딩에 표시, `UserPostList` + `app/users/[id]/page.tsx` 구현
- [x] **T058** `/posts/[slug]` 상세 페이지 (ISR 적용) — 본인 글일 경우 수정/삭제 버튼 노출 — `app/posts/[slug]/page.tsx`를 서버 컴포넌트로 구현, `export const revalidate = 60`으로 ISR 적용(`apiFetch`에 `next: { revalidate }` 전달), 존재하지 않는 slug는 `notFound()`. `PostOwnerActions`(클라이언트, `useSession`으로 본인/ADMIN 여부 판단)로 수정/삭제 버튼 노출, 삭제는 `useMutation` + `window.confirm`
- [x] **T059** TipTap 콘텐츠 렌더러 컴포넌트 (`PostContent`) + DOMPurify sanitize — `lib/renderPostContent.ts`에서 백엔드와 동일한 DOMPurify 허용목록으로 재sanitize(2중 방어) 후 `PostContent.tsx`가 `dangerouslySetInnerHTML`로 렌더링. Tailwind Typography(`@tailwindcss/typography`) 플러그인으로 `prose` 스타일 적용
- [x] **T060** Shiki 코드 하이라이팅 적용 — `renderPostContent.ts`가 `<pre><code class="language-x">` 블록을 정규식으로 찾아 Shiki `codeToHtml`(라이트/다크 듀얼 테마, `defaultColor: false`)로 치환, `globals.css`에 `--shiki-light`/`--shiki-dark` CSS 변수 기반 다크모드 스타일 추가
- [x] **T061** 목차(TOC) 자동 생성 (heading 파싱) — `renderPostContent.ts`가 정규식으로 h1~h6을 찾아 한글 보존 slug id를 부여하고 `TocItem[]`을 함께 추출, `PostToc.tsx`가 sticky 사이드바로 렌더링
- [x] **3-4 문서화** 📄 `docs/dev-log/2026-09-04_phase3-4_post-list-detail-frontend.md` + `content/posts/2026-09-04-build-my-blog-08-post-list-detail-frontend.md` 작성 (아래 참고)

### 3-5. 게시글 작성/수정 (Frontend) — 🔒 로그인 유저 누구나
- [x] **T062** TipTap `RichTextEditor` 컴포넌트 이식 (onggi-shop 기반 + 코드블록 확장), `components/write/`로 위치 — onggi-shop 소스가 로컬에 없어 TipTap v3로 새로 작성: `components/write/RichTextEditor.tsx`(StarterKit + CodeBlockLowlight + Image + TextAlign + TableKit + Placeholder, `immediatelyRender: false`) + `EditorToolbar.tsx`(`useEditorState`로 활성 상태만 구독, 코드블록 언어 선택·표 편집 보조 툴바, 본문 이미지 업로드), 에디터 스타일은 `globals.css`
- [x] **T063** `/my/posts` 마이페이지 목록 (검색/필터/상태 배지, 본인 글만 조회) — `app/my/posts/page.tsx` + `components/post/MyPostList.tsx`(발행/비공개 토글·수정·삭제), 검색/상태 필터는 URL 쿼리로 관리(`common/PostFilterBar.tsx`, `Pagination`에 `query` 유지 옵션 추가). 백엔드 `GET /api/users/me/posts`에 `q`(제목)·`status` 필터 추가(`managePostsQuerySchema`)
- [x] **T064** `/posts/new` 작성 페이지 (제목/슬러그/카테고리/태그/썸네일/본문) — 로그인 필요 — `app/posts/new/page.tsx` + 공용 폼 `components/write/PostEditor.tsx`(`TagInput`·`ThumbnailUploader` 포함, `lib/uploadImage.ts`로 Cloudinary 업로드), `proxy.ts` matcher에 `/posts/new`, `/posts/:id/edit` 추가
- [x] **T065** `/posts/[id]/edit` 수정 페이지 — 작성자 본인 아니면 403 페이지로 리다이렉트 — Next.js가 같은 위치의 동적 세그먼트 이름 불일치를 허용하지 않아 `app/posts/[slug]/edit/page.tsx`에 위치(값은 게시글 id). 서버 컴포넌트에서 `auth()` 토큰으로 신규 `GET /api/posts/:id/edit`(🔑 `requireOwnership`, DRAFT 포함) 호출 → 401 로그인 / 403 `/403` / 404 `notFound()`
- [x] **T066** 임시저장 로직 (Zustand + localStorage, 30초 간격 자동저장) — `store/draftStore.ts`(`persist` + `skipHydration`, 키 `userId:postId|new`), `PostEditor`가 30초마다 변경분만 저장하고 재진입 시 "불러오기/버리기" 배너 표시, 서버 저장 성공 시 로컬 원고 삭제
- [x] **T067** 발행/임시저장/삭제 버튼 및 상태 전환 UI (본인 글에만 노출) — `PostEditor` 하단 고정 바(임시저장/발행하기, 발행글은 비공개로 저장/수정 내용 발행 + 삭제), `PostStatusBadge`, `hooks/usePostMutations.ts`(저장·상태전환·삭제 후 TanStack Query 무효화 + Server Action `lib/actions/revalidatePost.ts`로 ISR 상세 페이지 즉시 재검증). 🐛 Zod 4에서 `.partial()`이 `.default("DRAFT")`를 유지해 제목만 수정해도 발행글이 비공개로 바뀌던 백엔드 버그 수정(`updatePostSchema`)
- [x] **T067-S** 🆕 `/admin/posts` 전체 게시글 모더레이션 페이지 (작성자 표시, 강제 삭제/비공개 액션) — `app/admin/posts/page.tsx` + `components/admin/AdminPostList.tsx`(작성자 이름/이메일, 비공개 전환은 `PATCH /api/posts/:id/status` 재사용, 강제삭제는 `DELETE /api/admin/posts/:id`). 백엔드 `GET /api/admin/posts` 쿼리를 Zod 검증 + `q`(제목/작성자명)·`status` 필터로 개선하고 로직을 `postService.listAllPostsForAdmin`으로 이동
  - 기능 테스트 완료(Node fetch 스크립트): API 17건(제목만 PATCH 시 PUBLISHED 유지, `/:id/edit` 본인 200·타인 403·비로그인 401·없는 id 404, DRAFT 공개 상세 404, 마이페이지 q/status 필터, 잘못된 status 400, 일반 유저 admin 목록 403 등) + NextAuth 세션 쿠키 기반 화면 9건(비로그인 `/posts/new`·`/posts/:id/edit` → `/login`, 타인 수정 화면 → `/403`, 일반 유저 `/admin/posts` → `/403` 등) 모두 통과, `next build` 성공. ⚠️ 브라우저 상호작용(에디터 입력·30초 자동저장·이미지 업로드·Server Action 재검증)은 브라우저 테스트 도구가 없어 수동 확인 필요
- [x] **3-5 문서화** 📄 `docs/dev-log/2026-10-31_phase3-5_post-editor-frontend.md` + `content/posts/2026-10-31-build-my-blog-09-tiptap-editor-autosave.md` 작성

---

## 💬 PHASE 4 — 댓글 시스템

### 4-1. 댓글 API (Backend)
- [x] **T068** `GET /api/posts/:postId/comments` — 트리 구조 조회 (parentId 재귀) — `commentService.listComments`: 게시글의 댓글을 한 번에 조회해 Map으로 트리 조립, 답글이 남은 삭제 댓글은 "삭제된 댓글" 자리만 유지(내용/작성자 숨김)하고 답글 없는 삭제 댓글은 재귀적으로 제거(`pruneDeleted`), `totalCount`는 삭제 제외. 비공개/삭제 게시글은 404
- [x] **T069** `POST /api/posts/:postId/comments` — 작성 (로그인 또는 게스트+간단 비밀번호) — `optionalAuth`로 분기, 회원은 `userId`를 `req.user.id`로 강제 설정 + DB에서 정지(SUSPENDED)/탈퇴 여부 재확인, 게스트는 닉네임 + 비밀번호(bcrypt 해시). 스키마에 `Comment.guestPasswordHash` 컬럼 추가(마이그레이션 `add_comment_guest_password`). `commentSchema.ts`/`commentService.ts`/`commentController.ts`/`commentRoutes.ts` 신규
- [x] **T070** `DELETE /api/comments/:id` — 🔑 본인 댓글만 삭제 가능 (ownershipMiddleware 적용, ADMIN 예외) — 기존 `requireOwnership` 재사용(`getCommentOwnerId`가 게스트 댓글엔 어떤 유저와도 일치하지 않는 값을 돌려줘 일반 유저 403 / ADMIN 통과). 게스트 댓글은 `POST /api/comments/:id/guest-delete`(비밀번호 확인)로 삭제, 소프트 삭제
- [x] **T070-S** 🔐 댓글 작성 Rate Limit (스팸 방지, 10회/1분) — `middlewares/commentRateLimiter.ts`(IP 기준). 게스트 비밀번호 무차별 대입 방지용 `guestCommentDeleteRateLimiter`(실패 10회/15분)도 추가
- [x] **T070-S2** 🔐 댓글 내용 XSS sanitize — 댓글은 평문만 저장: DOMPurify `ALLOWED_TAGS: []` + `RETURN_DOM_FRAGMENT`의 `textContent`로 태그만 제거(문자열 결과를 쓰면 `a < b`가 `a &lt; b`로 깨지는 문제 회피), 태그만 있던 댓글은 400. 프론트는 React 텍스트 렌더링(이스케이프)으로 2중 방어
  - 기능 테스트 완료(Node fetch): 23건 — 회원/게스트 작성, 게스트 필수값 400, 응답에 비밀번호 해시 미포함, `<script>`/`<img onerror>` 제거 + `<` 문자 보존, 존재하지 않는 부모 400, DRAFT 글 404, 트리 중첩, 비로그인 401·타인 403·게스트 댓글 회원경로 403, 게스트 비밀번호 오답 403·정답 200·재삭제 404, 답글 있는 삭제 댓글 자리 유지 → 마지막 답글 삭제 시 제거, Rate Limit 429

### 4-2. 댓글 UI (Frontend)
- [x] **T071** `CommentList`, `CommentItem`(대댓글 포함) 컴포넌트 — 본인 댓글에만 삭제 버튼 노출 — `components/comment/`: `CommentItem`이 재귀로 답글 렌더링(3단계까지 들여쓰기), 작성자/비회원 배지, 인라인 답글 폼. 삭제 버튼은 본인 회원 댓글·ADMIN에게만, 게스트 댓글은 비밀번호 입력 후 삭제. `hooks/useComments.ts`(조회/작성/삭제 + 관리자용)
- [x] **T072** `CommentForm` (로그인/게스트 분기) — 로그인 시 내용만, 비로그인 시 닉네임 + 삭제용 비밀번호 + 로그인 유도 링크. 세션 확인 중에는 게스트 입력칸을 띄우지 않음
- [x] **T073** 게시글 상세 페이지에 댓글 영역 통합 — `app/posts/[slug]/page.tsx`에 `CommentSection` 추가 (본문은 ISR, 댓글은 클라이언트에서 실시간 조회)

### 4-3. 관리자 댓글 모더레이션
- [x] **T074** `GET /api/admin/comments` — 전체 댓글 목록 API (🛡️, 소유권 무관 전체 조회) — `listAllCommentsForAdmin`(Zod 검증 page/limit/q, q = 내용·게스트명·회원명 검색, 게시글 제목/slug·작성자 이메일 포함, 최신순 — `comments.createdAt` 인덱스 추가) + `DELETE /api/admin/comments/:id` 강제 삭제
- [x] **T075** `/admin/comments` 페이지 — 스팸/악성 댓글 강제 삭제 UI — `app/admin/comments/page.tsx` + `components/admin/AdminCommentList.tsx` (`PostFilterBar`에 `showStatusFilter` 옵션 추가해 검색창 재사용)
  - 관리자 기능 테스트 완료: 테스트용 계정을 SQL로 임시 ADMIN 승격 후 16건(관리자 댓글 목록/검색/강제삭제, ADMIN이 게스트 댓글 삭제, Phase 3-5 미검증이던 관리자 게시글 검색·비공개 전환·강제삭제·`/admin/posts` 화면 포함, 일반 유저 `/admin/comments` → `/403`) 통과 후 USER로 원복 확인. `next build` 성공
- [x] **4 문서화** 📄 `docs/dev-log/2026-10-31_phase4_comment-system.md` + `content/posts/2026-10-31-build-my-blog-10-comment-system.md` 작성

---

## 🔍 PHASE 5 — 검색 & 좋아요 & 통계

### 5-1. 검색
- [x] **T076** `GET /api/search?q=` — 제목+본문 `ILIKE` 검색 API — `routes/searchRoutes.ts` + `postService.searchPosts`(Prisma `contains` + `mode: "insensitive"` = ILIKE, PUBLISHED만), `searchPostsQuerySchema`(q 1~100자 필수, 없으면 한글 메시지). 본문 전체 대신 태그를 걷어낸 검색어 주변 미리보기(`excerpt`)만 응답
- [x] **T077** `/search` 페이지 — 검색창 + 결과 목록 — `app/search/page.tsx` + `components/search/SearchResults.tsx`(일치 부분 `<mark>` 하이라이트를 문자열 분할 + React 텍스트로 렌더링해 HTML 주입 없음, `keepPreviousData`로 페이지 이동 시 이전 결과 유지), 헤더에 검색 아이콘 추가

### 5-2. 좋아요
- [x] **T078** `POST /api/posts/:postId/like` — 토글 API (쿠키 기반 guestId) — `likeService.ts`/`likeController.ts`: 로그인 유저는 계정(userId), 비로그인은 서버가 발급한 HttpOnly `guestId` 쿠키(UUID 형식만 신뢰, `path=/api/posts`, SameSite=Lax) 기준. `GET /api/posts/:postId/like`(내 여부 + 수)도 추가. 동시 클릭은 unique 제약(P2002)으로 흡수. 🐛 기존 `@@unique([postId, userId])`는 userId가 NULL인 게스트 좋아요를 못 막아(Postgres NULL ≠ NULL) `@@unique([postId, guestId])` 추가(마이그레이션 `add_like_guest_unique_view_index`). 토글 Rate Limit 30회/1분
- [x] **T079** 게시글 상세에 좋아요 버튼 UI — `components/post/LikeButton.tsx` + `hooks/useLike.ts`(`credentials: "include"`로 쿠키 전송, 낙관적 업데이트 후 서버 값으로 보정, 로그인 상태가 바뀌면 다시 조회). 상세 페이지 태그 아래 배치 (ISR 본문과 분리해 클라이언트 조회)

### 5-3. 관리자 대시보드 & 회원 관리
- [x] **T080** `GET /api/admin/dashboard` — 통계 집계 API (총 유저/게시글/조회수/댓글, 인기글 Top5) — `services/dashboardService.ts`: 총계 + 인기글 Top5(좋아요/댓글 수 포함) + 최근 댓글 5 + **최근 14일(KST) 일별 조회수**(`post_views`를 `$queryRaw`로 날짜별 집계, 빈 날은 0으로 채움, `post_views.viewedAt` 인덱스 추가). 삭제된 글의 조회/댓글은 총계·추이·최근 댓글에서 모두 제외해 숫자 기준 통일
- [x] **T081** `/admin` 대시보드 페이지 — Recharts 조회수 추이 차트 — `components/admin/ViewTrendChart.tsx`(dataviz 스킬 절차 적용: 단일 시리즈라 범례 없이 제목으로 설명, 2px 선 + 10% 면, 실선 hairline 그리드, 크로스헤어 툴팁(값 우선), 끝점 직접 라벨(본문 잉크), 일별 이산 값이라 linear, "표로 보기" 테이블 제공). 색은 `globals.css` `.viz-root` 토큰 — Card 표면(라이트 #fff / 다크 #171717) 기준 `validate_palette.js` 통과. `app/admin/layout.tsx` + `AdminNav`로 관리자 탭 공통화
- [x] **T082** 인기글 Top5 / 최근 댓글 위젯 — `components/admin/DashboardView.tsx`(KPI 타일 4개 + 위젯 2개)
- [x] **T082-S** 🆕 `GET /api/admin/users` — 전체 회원 목록 API (🛡️) — `services/userAdminService.ts`(q = 닉네임/이메일, status 필터, 글/댓글 수, password 미포함), `schemas/adminSchema.ts`, `controllers/adminController.ts`
- [x] **T082-S2** 🆕 `PATCH /api/admin/users/:id/status` — 회원 정지/정지 해제 API (🛡️) — 본인 계정 400 / 다른 ADMIN 403 / 바디의 `role`은 스키마에 없어 무시, 보안 로그 기록. 🔐 신규 `requireActiveUser` 미들웨어로 정지 계정이 **남은 Access Token(최대 15분)으로 글쓰기·수정·삭제·업로드하는 것도 차단** (로그인/재발급/댓글은 기존에 차단됨)
- [x] **T082-S3** 🆕 `/admin/users` 페이지 — 회원 목록 + 정지/해제 액션 UI — `components/admin/AdminUserList.tsx`(상태 배지는 아이콘+글자, 본인/관리자 계정은 버튼 대신 사유 표시, 정지 시 효과 안내 confirm). `PostFilterBar`에 `statusOptions` 추가해 재사용
  - 기능 테스트 완료: Phase 5 API 34건(검색 대소문자/한글/DRAFT 제외/미리보기, 게스트 쿠키 발급·토글·위조 쿠키 무시·회원 계정 기준, 대시보드 14일 연속·KST·추이 합 ≤ 총 조회수·삭제 글 댓글 제외, 회원 검색/정지/정지 후 기존 토큰 글쓰기·댓글 403/로그인 403/본인 400/관리자 403/role 주입 무시/해제) + Phase 3-5·4 회귀 테스트(17건·23건) 통과. puppeteer-core + 로컬 Chrome으로 `/admin`(라이트·다크·호버·모바일)·`/admin/users`·상세·`/search` 스크린샷 확인, 브라우저 콘솔 에러 0건. `next build` 성공
  - 🐛 기존 버그 수정: Base UI `Button`에 `render={<Link>}`를 쓰면 `nativeButton` 경고가 콘솔에 찍히던 문제(헤더 글쓰기·로그인·회원가입 등, Phase 2-3부터 존재) — 7곳에 `nativeButton={false}` 추가
- [x] **5 문서화** 📄 `docs/dev-log/2026-10-31_phase5_search-likes-dashboard.md` + `content/posts/2026-10-31-build-my-blog-11-search-likes-dashboard.md` 작성

---

## 🤖 PHASE 6 — AI 명세서 작성 파이프라인

- [x] **T083** 요구조건 명세서 생성 프롬프트 템플릿 확정 (`05_ai_writing_pipeline.md` 기반) — `backend/src/prompts/projectContext.ts`(스택·컨벤션 공통 블록) + `specPrompts.ts`의 `REQUIREMENTS_SYSTEM`(목적 → 사용자 스토리 → MoSCoW → 비기능 → 권한 매트릭스 → 가정/질문), 입력은 `<idea>` 태그로 분리. `05` 문서 §3를 확정본 구조로 갱신
- [x] **T084** 상세 기술 명세서 생성 프롬프트 템플릿 확정 — `TECH_SPEC_SYSTEM`(API 표+JSON 예시, Prisma 변경, 백엔드/프론트 파일 구성, 에러 표, 보안 체크리스트, 테스트 케이스, tasks.md 형식 태스크 분해), 답 없는 질문은 "결정(검토 필요):"로 표시
- [x] **T085** (선택) 관리자 글쓰기 화면에 "AI 초안 생성" 버튼 추가 → 프롬프트 체인 호출 — 백엔드 `lib/anthropic.ts`(`@anthropic-ai/sdk` 1.3.0, `claude-opus-5-5`, 키 없으면 기능만 비활성화) + `services/aiService.ts`(스트리밍 + `finalMessage()`, `betaZodOutputFormat` 구조화 출력, 시스템 프롬프트 캐싱, `fallbacks: "default"` 거절 폴백, SDK 에러 → AppError 매핑) + `GET /api/admin/ai/status`·`POST /api/admin/ai/draft`(🛡️, 성공 기준 1시간 10회). 프론트 `components/write/AiDraftDialog.tsx`(미리보기 후 "에디터에 넣기", 작성 중 내용 있으면 확인) — 관리자에게만 노출. 버튼은 3단계(초안)만 실행하고 1·2단계는 사람 검수가 필요해 CLI로 분리
- [x] **T086** 생성된 문서를 `docs/generated/`에 저장하는 스크립트 작성 — `backend/src/scripts/aiPipeline.ts` + `pnpm ai:pipeline requirements|tech-spec`(frontmatter에 status/모델/토큰 기록, `--dry-run`·`--force`·`--from`·`--idea-file`, 덮어쓰기 방지, CRLF frontmatter 처리), `docs/generated/README.md`
  - 기능 테스트 완료(실제 API 키가 없어 **로컬 mock Anthropic 서버**(`ANTHROPIC_BASE_URL`)로 검증, 비용 0): 33건 — 권한(비로그인 401/USER 403), 키 없음 503 안내, 입력 검증 400, 본문 1MB 초과 413·깨진 JSON 400, 성공 시 제목 정리/태그 정규화/HTML sanitize, **실제 전송 요청 확인**(모델·스트리밍·폴백 베타 헤더·`fallbacks`·effort·json_schema·`cache_control`·입력 태그 분리), 거절 422/잘림 502/429/401 매핑, Rate Limit 10회, CLI 저장·덮어쓰기 방지·2단계 입력·거절 시 파일 미생성. puppeteer로 다이얼로그 → 미리보기 → 에디터 반영 화면 6건 확인, Phase 5(34)·4(23) 회귀 통과, `next build` 성공
  - 🐛 작업 중 발견·수정: ① 구조화 출력이 거절(빈 본문)·잘림(미완성 JSON)이면 SDK `finalMessage()`가 파싱 에러를 먼저 던져 500이 나던 문제 → 스트림 `message_delta`의 stop_reason을 따로 기록해 422/502로 응답 ② (기존) `express.json()` 기본 100kb 초과·깨진 JSON이 500으로 응답되던 문제 → 1mb 상한 + errorHandler에서 413/400 변환
- [~] **T087** AI 파이프라인 사용기를 블로그 게시글로 발행 (첫 콘텐츠) — 파이프라인을 만든 과정은 `content/posts/2026-10-31-build-my-blog-12-ai-writing-pipeline.md`(DRAFT)로 작성. ⏳ 남은 일(사용자 작업): `backend/.env`에 `ANTHROPIC_API_KEY` 설정 → 실제 주제로 1~3단계 실행 → 결과물로 사용기 보강 → 관리자 페이지에서 발행 (발행은 수동) — 🧭 [`docs/guides/07-anthropic-key-and-first-post.md`](./docs/guides/07-anthropic-key-and-first-post.md)
- [x] **6 문서화** 📄 `docs/dev-log/2026-10-31_phase6_ai-writing-pipeline.md` + 블로그 원고 #12 작성

---

## 🎨 PHASE 7 — SEO & 마무리 UI

- [x] **T088** 메타 태그 / OG 이미지 동적 생성 (게시글별) — `lib/site.ts`(SITE_URL 단일 기준: `NEXT_PUBLIC_SITE_URL` → Vercel 대표 도메인 → localhost), 루트 레이아웃 title 템플릿 + 홈/글/카테고리/태그/작성자/검색 `generateMetadata`(canonical은 각 페이지가 지정 — 레이아웃에 두면 전 페이지가 홈의 복제본이 됨), 관리자 `noindex`, `app/opengraph-image.tsx` + `posts/[slug]/opengraph-image.tsx`(`lib/ogImage.tsx`: Google Fonts `text=` 서브셋으로 한글 렌더링, 실패 시 사이트명 카드로 폴백)
- [x] **T089** `sitemap.xml` 자동 생성 — `next-sitemap` 대신 App Router 내장 `app/sitemap.ts`(공개 글/카테고리/글이 있는 태그, 1시간 재생성, API 실패 시 빈 목록 폴백으로 빌드 유지). 첫 빌드 때 백엔드가 꺼져 있으면 빈 사이트맵이 되므로 백엔드를 먼저 배포할 것
- [x] **T090** `robots.txt` 작성 — `app/robots.ts`(관리자/마이/작성·수정/로그인·가입/검색/API 제외, Sitemap 링크). 보안 장치가 아니라 색인 제어용
- [x] **T091** JSON-LD 구조화 데이터 (BlogPosting) 삽입 — 글 상세에 삽입, `<`를 `\u003c`로 이스케이프해 `</script>` 탈출(XSS) 차단
- [x] **T092** RSS 피드(`/rss.xml`) 구현 — `app/rss.xml/route.ts`(RSS 2.0 최신 20개, XML 이스케이프), 신규 `GET /api/posts/feed`(평문 excerpt 포함)
  - 🐛 같이 발견·수정: 상세 `GET`이 조회수를 올리던 구조는 ISR에서 **Next 서버만 집계**되고 메타/OG 생성 호출이 조회로 잡히는 버그 → 상세 GET은 읽기 전용, 브라우저 `ViewTracker`가 신규 `POST /api/posts/:id/view`(IP당 1회, P2002만 무시)로 기록
- [x] **T093** 반응형 레이아웃 최종 점검 (모바일/태블릿) — puppeteer로 375/768/1280px × 라이트/다크 × 12개 화면(공개 6 + 관리자·마이·작성 6) 순회. 🐛 375px 전 화면 가로 오버플로(로그인 상태 헤더) 수정 → 글쓰기 아이콘만 표시 + 닉네임 truncate. 최종 72회 오버플로 0, 콘솔 에러 0. (관리자 표는 컨테이너 안 가로 스크롤 — 카드형 전환은 후속 후보)
- [x] **T094** 다크모드 대비율(WCAG AA) 점검 — axe-core(wcag2a/2aa/21a/21aa) 72회. 🐛 라이트 destructive 4.0:1 → `--destructive` 어둡게(≈5:1), 좋아요 버튼 `aria-label`이 보이는 숫자를 포함하지 않던 문제(WCAG 2.5.3) → sr-only 텍스트, 페이지네이션 화살표/에디터 이름 부여. 최종 위반 0 (다크 모드는 대비 통과)
- [x] **T095** Lighthouse 성능/SEO/접근성 점검 및 개선 — 프로덕션 빌드 로컬 측정: 홈·글 상세 모바일 성능 97/99, 데스크톱 100, 접근성/권장사항/SEO 전부 100. ⚠️ 로컬 수치이므로 배포 후 PageSpeed Insights 재측정 필요(가이드 06)
  - 기능 테스트 완료: robots/sitemap/rss/OG(글별·기본, 한글 렌더 육안 확인)/JSON-LD/canonical 응답 확인, 조회수(GET 불변·POST 첫 IP counted:true·재요청 false·없는 id 404·feed limit 999 → 400), `next build` 성공, `tsc`/`eslint` 통과
- [x] **7 문서화** 📄 `docs/dev-log/2026-12-04_phase7_seo-and-polish.md` + `content/posts/2026-12-04-build-my-blog-13-seo-og-image-accessibility.md` 작성

---

## 🚀 PHASE 8 — 배포 & CI/CD

> 🧭 계정 로그인·결제·도메인·API 키가 필요한 항목(`⏳`)은 Claude가 대신할 수 없어 **코드/설정 준비를 끝내고**, 따라 할 수 있는 가이드를 [`docs/guides/`](./docs/guides/README.md)에 정리했다. 가이드 순서: 01 DB·비밀키 → 02 백엔드 → 03 프론트 → 04 Actions → 05 도메인 → 06 스모크 → 07 AI 키(T087) → 08 오픈 체크리스트.

- [~] **T096** Frontend Vercel 배포 설정 (환경변수 등록) — ✅ 준비 완료: Next 16.5.0 업그레이드(치명적 RCE 권고 패치), `next build` 검증, `SITE_URL`이 `VERCEL_PROJECT_PRODUCTION_URL`을 자동 폴백, 환경변수 표 정리. ⏳ 남은 일(사용자): Vercel 가입·Import(Root Directory `frontend`)·환경변수 입력·`CORS_ORIGIN` 갱신 — 🧭 [`03-deploy-frontend-vercel.md`](./docs/guides/03-deploy-frontend-vercel.md)
- [~] **T097** Backend Railway(또는 대체 호스팅) 배포 설정 — ✅ 준비 완료: 🐛 **`pnpm start`가 실제로는 동작하지 않던 문제 수정**(`tsc-alias`, `start: node dist/server.js`, `db:deploy`, engines), 🔐 `trust proxy`(`TRUST_PROXY_HOPS`, 운영 기본 1) + `X-Forwarded-For` 직접 신뢰 제거(조회수 조작 차단), 운영 로그 stdout 전용, 게스트 쿠키 `GUEST_COOKIE_SAMESITE`, 전역 Rate Limit 300(`RATE_LIMIT_MAX`), 취약점 패치(Express 5.3·Multer 2.5·Zod·DOMPurify 4.9 + `pnpm.overrides`) 후 API/SEO 회귀 46건 통과, `NODE_ENV=production` 컴파일 결과 기동 확인. ⏳ 남은 일(사용자): 운영 DB 생성·Railway 배포 — 🧭 [`01`](./docs/guides/01-production-db-and-secrets.md), [`02`](./docs/guides/02-deploy-backend-railway.md)
- [x] **T098** GitHub Actions — 빌드/린트 자동화 워크플로우 — `.github/workflows/ci.yml`(backend: prisma generate·tsc·build / frontend: lint·tsc·build, 더미 env로 백엔드 없이 통과, `concurrency`·읽기 전용 토큰). 같은 명령을 로컬에서 `--frozen-lockfile` 포함 전부 통과시켰으나 ⚠️ **GitHub에서의 첫 실행은 push 후 확인 필요** — 🧭 [`04`](./docs/guides/04-github-actions-first-run.md)
- [x] **T099** GitHub Actions — 보안 감사(pnpm audit) 워크플로우 — `.github/workflows/security-audit.yml`(의존성 파일 변경 + 매주 월 09:00 KST, `--prod --audit-level=high` 실패 조건, 전체 감사는 참고용) + `dependabot.yml`. 감사에서 나온 **Next.js critical RCE 등을 실제로 패치**해 frontend 0건 / backend 0건(high 이상) 통과. ⚠️ 첫 원격 실행은 push 후 확인
- [ ] **T100** 도메인 연결 및 HTTPS 설정 — ⏳ 사용자 작업(도메인 구매·DNS). 같은 사이트 서브도메인(`blog.`/`api.`)이어야 게스트 좋아요 쿠키가 Safari 등에서도 동작 — 🧭 [`05-custom-domain-https.md`](./docs/guides/05-custom-domain-https.md)
- [~] **T101** 배포 후 스모크 테스트 (로그인/글 작성/댓글/검색 전체 플로우 점검) — ✅ 도구 완료: `scripts/smoke-test.mjs`(35개 항목, 의존성 없음, 로컬 35/35 통과) + `scripts/admin-create-category.mjs`. ⏳ 남은 일(사용자): 배포 후 실행 + 수동 체크리스트 — 🧭 [`06-post-deploy-smoke-test.md`](./docs/guides/06-post-deploy-smoke-test.md), 오픈 전 [`08-launch-checklist.md`](./docs/guides/08-launch-checklist.md)
- [x] **8 문서화** 📄 `docs/dev-log/2026-12-04_phase8_deploy-prep-ci-security.md` + `content/posts/2026-12-04-build-my-blog-14-deploy-prep-ci-security-audit.md` + 사용자 가이드 `docs/guides/`(8편) 작성

---

## 🔐 PHASE 9 — 보안 점검 후속 조치 (2026-12-09 전체 점검 → 같은 날 구현)

> 📝 **점검 범위**: 백엔드(인증/인가·입력 검증·Rate Limit·업로드·AI)·프론트엔드(NextAuth·렌더링·헤더)·DB 스키마·CI·의존성·시크릿 노출.
> ✅ **구현 상태**: T102~T117·T119 구현 및 검증 완료. T118(시크릿 교체 판단)은 **사용자 판단이 필요**해 남김. 상세는 [`docs/dev-log/2026-12-09_phase9_security-hardening.md`](./docs/dev-log/2026-12-09_phase9_security-hardening.md).
> 🧪 **검증**: `scripts/security-test.mjs` 68개 점검(`SEC_WEB_URL` 포함 시, 백엔드 58 + 프론트 헤더 10) 전부 통과, DB 상태 의존 항목(정지·탈퇴·관리자 강등·정지 시 세션 폐기) 9건 직접 확인, 브라우저(Edge, `next start` 프로덕션 빌드)로 CSP 위반 0건·오픈 리다이렉트 4건·**15분 후 토큰 자동 회전(서버 시간 +16/+32분 재현)**·로그아웃 시 서버 토큰 폐기 확인. `tsc`(backend/frontend)·`eslint` 통과.
> ✅ **이미 잘 되어 있던 것(유지)**: `requireOwnership` 통일·`authorId/role/status` 서버 강제, DRAFT 소유권 검증, 정지 계정 DB 재확인, bcrypt(12), 리프레시 쿠키 HttpOnly/Secure/SameSite=Strict, 댓글 평문 저장, JSON-LD `<` 이스케이프, `trust proxy` + `req.ip`, 운영 스택 트레이스 숨김, Prisma 파라미터 바인딩, `.env` git 미추적.
> 🔎 **점검 중 사고**: 시크릿 grep 중 `backend/.env`·`onggi-shop/backend/.env` 내용이 세션 출력에 노출됨(git/이력에는 없음) → T118.
> ⚠️ **배포 전 사용자가 해야 할 일**: ① 백엔드·프론트 **양쪽에 같은 `INTERNAL_API_SECRET`** 설정(운영에서는 없으면 서버가 기동하지 않음) ② `prisma migrate deploy`(`refresh_tokens` 테이블) ③ 배포 후 `node scripts/security-test.mjs` — 🧭 [`01`](./docs/guides/01-production-db-and-secrets.md) · [`02`](./docs/guides/02-deploy-backend-railway.md) · [`03`](./docs/guides/03-deploy-frontend-vercel.md) · [`08`](./docs/guides/08-launch-checklist.md)

### 9-A. 🔴 우선 조치 (높음~중간)

- [x] **T102-S** 로그인 Rate Limit 구조 수정 — 로그인은 Next 서버가 대신 호출해 백엔드가 전 방문자를 같은 IP로 봤다(한 명이 5번 실패하면 전원 로그인 불가, 계정 대입은 못 막음).
  - [x] `lib/clientIp.ts`: `X-Internal-Secret`이 `INTERNAL_API_SECRET`과 **timingSafeEqual**로 일치할 때만 `X-Client-IP`를 신뢰(그 외에는 `req.ip`) — 프론트 `lib/internalApi.ts`가 `authorize()`/갱신/로그아웃/SSR 호출에 헤더를 붙임(`x-vercel-forwarded-for` → `x-real-ip` → XFF 순)
  - [x] 로그인 limiter를 **IP(10/15분)** + **계정(이메일, 10/15분)** 2단으로 분리(`authRateLimiter.ts`, IPv6 `ipKeyGenerator`). 전역 limiter는 내부 호출(SSR/ISR)을 제외
  - [x] 검증: 한 IP 11번 실패→429 / **다른 방문자 정상 로그인 영향 없음** / 비밀값 없는 `X-Client-IP`·XFF 위조는 우회 불가 / IP를 바꿔도 같은 계정 11번 실패→429
  - ⚠️ 트레이드오프: 계정 한도 때문에 공격자가 남의 계정에 실패를 쌓아 15분간 그 계정 로그인을 막을 수 있음(비밀번호 추측 방어 우선으로 수용, dev-log 기록)
- [x] **T103-S** 게시글 HTML sanitize 강화 — `lib/sanitizeHtml.ts`(백엔드·프론트 **동일 파일**, `security-test`가 일치 검사)
  - [x] **iframe 허용 목록 대신 iframe 자체 금지**(에디터에 iframe 기능이 없고 AI 프롬프트도 금지 → 쓸 곳이 없는 공격면 제거). form/input/button/svg/style/object/embed 등도 금지
  - [x] `style`은 TipTap이 만드는 `text-align`·표 `width/min-width`만 허용(`position:fixed` 등 제거) — 정렬 기능은 유지
  - [x] 링크 `rel="noopener noreferrer"` 강제(`afterSanitizeAttributes` hook), 프론트 `renderPostContent.ts`의 `ADD_TAGS: iframe`·`ADD_ATTR: style` 제거
- [x] **T104-S** 로그인 후 오픈 리다이렉트 차단 — `lib/safeRedirect.ts`(`/`로 시작하는 단일 슬래시 경로만, `//`·`/\`·제어문자 거부). 브라우저로 `https://…`·`//…`·`/\…` 모두 사이트 내부에 머묾, 정상 `/my/posts`는 그대로 이동 확인
- [x] **T105-S** 프론트엔드 보안 헤더 + CSP — `next.config.ts`: CSP(`frame-src/object-src 'none'`, `frame-ancestors 'none'`, `img-src` Cloudinary, `connect-src` API), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP, HSTS(운영), `poweredByHeader: false`
  - 브라우저로 홈·가입·로그인·검색·글 상세·**에디터(TipTap)** CSP 위반 0건 확인. `CSP_REPORT_ONLY=1`로 차단 없이 위반만 기록 가능
  - ⚠️ `script-src`는 `'unsafe-inline'` 유지(Next 하이드레이션 인라인 스크립트). nonce는 ISR을 포기해야 해서 미채택 — 외부 스크립트 로드는 `'self'`로 차단
- [x] **T106-S** 리프레시 토큰 폐기·회전 + 탈퇴 계정 차단
  - [x] Prisma `RefreshToken`(jti=PK, familyId, expiresAt, revokedAt, rotatedAt) + 마이그레이션 2건(`add_refresh_tokens`, `add_refresh_token_rotated_at`, 순수 추가형, 개발 DB 적용 완료)
  - [x] 로그인 시 발급, refresh마다 **회전**, 폐기된 토큰이 유예(10초, **회전된 토큰에만 적용** — 로그아웃 직후 재사용 방지) 뒤 재사용되면 **family 전체 폐기**
  - [x] `logout`이 서버에서 체인 폐기(Access Token 만료 후에도 가능하도록 `requireAuth` 제거, 토큰은 쿠키/바디), 회원 정지 시 전 세션 폐기, `login`/`refresh`에 `deletedAt` 검사
  - [x] NextAuth: 회전된 새 refreshToken을 JWT에 교체 저장, `events.signOut`에서 백엔드 로그아웃 호출. **서버 시간 +16/+32분으로 두 번 연속 갱신 성공** + DB에서 같은 체인 안 회전(`active` 1개 유지) 확인
  - ⚠️ 이 배포 이전에 발급된 리프레시 토큰(jti 없음)은 거부 → 기존 로그인 사용자는 1회 재로그인

### 9-B. 🟠 보통 (중간~낮음)

- [x] **T107-S** 업로드·글 작성·조회·검색 전용 Rate Limit — `abuseRateLimiter.ts`: 업로드 계정당 30/시간, 글 생성 20/시간(계정 기준, `requireAuth` 뒤), 조회 기록 IP당 60/분, 검색 IP당 30/분. 업로드는 **매직 바이트 검증**(`lib/imageSignature.ts`, MIME만 속인 HTML → 400). 사용자당 일일 총량 상한은 미구현(규모 확인 후)
- [x] **T108-S** 로그인 응답 정보 노출 정리 — 비밀번호 검증 **후** 정지 판단(정지 여부 비노출), 유효한 60자 bcrypt 더미 해시(없는 이메일도 ~440ms), 탈퇴 계정은 없는 계정과 동일 취급. 회원가입 409 이메일 존재 노출은 **서비스 특성상 수용**(dev-log 기록)
- [x] **T109-S** `thumbnailUrl`을 `https://res.cloudinary.com/<CLOUD_NAME>/…`로 제한(외부 URL·http·javascript:·다른 계정 거부). ⚠️ 신규 저장에만 적용 — 기존 데이터는 건드리지 않음
- [x] **T110-S** `express-rate-limit` 8.6.2 → 8.7.5(`ip-address` 10.4.0 → 10.7.7)로 moderate 5건 해소(backend/frontend `pnpm audit --prod` 0건), CI 감사 기준을 `--audit-level=moderate`로 강화
- [x] **T111-S** 입력 검증 보강 — 태그 30자, 태그 slug 충돌/빈 slug 처리(해시 접미사), 카테고리 `sortOrder` 범위·slug 50자, 글 slug 100자 + 예약어(`feed`, `upload-image`), 없는 `categoryId` → 400, 전역 `errorHandler`가 Prisma P2025/P2003/P2002를 404/400/409로 변환, 게스트 삭제 비밀번호 max, **삭제된 글은 작성자도 수정·삭제 불가(404)**
- [x] **T112-S** 검색 와일드카드 이스케이프(`lib/escapeLike.ts`, 실제 DB로 `%`가 전 글에 매치됨을 확인한 뒤 수정) + 전용 Rate Limit. `pg_trgm`/tsvector 전환은 글이 많아질 때의 설계 메모로 dev-log에 기록(구현은 후속)

### 9-C. 🟡 강화 (낮음 · 방어 심화)

- [x] **T113-S** JWT `algorithms: ["HS256"]` 고정 + `issuer` 검증(발급·검증 모두), 리프레시 토큰은 `jti` 필수. (`audience`는 단일 서비스라 생략)
- [x] **T114-S** `requireActiveAdmin`(DB에서 role/status/deletedAt 재확인)을 **관리자 라우터 전체**에 적용 — DB에서 강등하면 토큰이 살아있어도 즉시 403 확인
- [x] **T115-S** `validateEnv.ts` 품질 검증 — 시크릿 32자 이상·예시값 패턴·ACCESS≠REFRESH·`CORS_ORIGIN`에 `*`/비-https 금지·`INTERNAL_API_SECRET`. **운영은 위반 시 기동 중단, 개발은 경고만**(약한 값/정상 값/개발 3가지 직접 확인)
- [x] **T116-S** IP 해시를 HMAC-SHA256으로(`IP_HASH_SECRET` 선택, 없으면 `JWT_ACCESS_SECRET`에서 용도 라벨로 파생). ⚠️ 기존 `post_views` 해시와 달라져 각 방문자의 조회가 1회씩 다시 집계됨
- [x] **T117-S** CORS 거부를 에러(500) 대신 경고 로그 + CORS 헤더 생략으로 처리. `origin` 없는 요청 허용은 유지(Next 서버 호출 필요, 인증 우회 아님 — 주석으로 명시)

### 9-D. 🧹 운영·확인

- [ ] **T118-S** 시크릿 노출 사고 후속 — ⏳ **사용자 판단 필요**: 세션 출력에 노출된 값(`backend/.env`의 JWT 시크릿 2종·DB 접속 정보, `onggi-shop/backend/.env`의 DB 비밀번호·JWT 시크릿, `onggi-shop/docs/08_manual_setup_guide.md:160`의 평문 DB 비밀번호)을 이 로그를 공유·보관한다면 **교체**. `.env` 접근 차단이 Bash grep에는 적용되지 않았으므로 `.claude/settings` deny 규칙 보강 검토, 저장소 시크릿 스캔(`gitleaks`) CI 추가 여부 결정
- [x] **T119-S** 보안 회귀 테스트 + 문서화 — `scripts/security-test.mjs`(의존성 없음, 68개 점검: 코드 일치·헤더/CORS·로그인 한도·타이밍·토큰 회전/재사용 감지·sanitize·입력 검증·업로드·검색·인가). `SEC_READONLY=1`(운영용 읽기 전용), `SEC_SKIP_SPOOF=1` 지원. 가이드 `01`·`02`·`03`·`08`, `docs/04_api_endpoints.md`, README 갱신
- [ ] **T120** (선택·후속) 이미 저장된 게시글 일괄 재 sanitize 스크립트 — 렌더 시 프론트가 같은 규칙으로 sanitize하므로 화면은 안전하지만, DB 원문에 옛 `style`/`iframe`이 남아 있을 수 있음(검색 미리보기·RSS는 태그를 제거해 영향 없음). `--dry-run` 지원 스크립트로 정리
- [x] **9 문서화** 📄 `docs/dev-log/2026-12-09_phase9_security-hardening.md` + `content/posts/2026-12-09-build-my-blog-15-security-hardening.md`(DRAFT) 작성, 각 README 표 갱신

> 🧭 **남은 순서**: T118(공유 전 선행 권장) → T120(선택) → 배포 후 `security-test.mjs` 실행.
> 🧭 **일반 공개 전 필수였던 T102~T106은 모두 코드 완료** — 남은 것은 배포 환경변수 설정(`INTERNAL_API_SECRET`)과 마이그레이션 적용뿐.

---

## 🔍 PHASE 10 — 전체 비평 2회와 후속 수정 (2026-12-24)

> 📝 별도 리뷰어 2명(로직·보안 / 디자인·편의성)이 프로젝트 전체를 2회 비평 → 코드로 확인한 뒤 수정. 상세는 [`docs/dev-log/2026-12-24_phase10_full-review-fixes.md`](./docs/dev-log/2026-12-24_phase10_full-review-fixes.md).
> 🧪 **검증**: `tsc`·`eslint`·양쪽 운영 빌드 통과, `smoke-test.mjs` 35/35, `security-test.mjs` 78/78(로컬), 로그인·에디터·모바일 화면을 브라우저로 확인.

- [x] **T121** 로그인·세션 — `lib/auth.ts`(5분 전 미리 갱신, 쿠키를 저장할 수 없는 서버 액션용 `readSession` 분리, 실패 이유 `code`), `lib/api.ts`(401이면 새 토큰으로 한 번 재시도), `session-guard.tsx`(세션 조회 실패 복구·만료 안내)
- [x] **T122** 글 유실·중복 방지 — `PostEditor.tsx`(탭 종료·이동 시 즉시 자동저장, 복원 확인은 처음 한 번만), `draftStore.ts`(다른 탭의 원고 보존), `usePostMutations.ts`(캐시 무효화 실패를 저장 실패로 표시하지 않음)
- [x] **T123** 백엔드 — 답글 깊이 상한 5단계, 무효 토큰 401(`optionalAuth`), 토큰 회전 트랜잭션·유예 조건 강화, 조회 시 `updatedAt` 유지, 자동 slug 예약어·길이, 공개 태그만 노출, sanitize `class` 제한
- [x] **T124** 주소·캐시 — 한글 태그/카테고리 이중 인코딩 수정, 상세 페이지 실제 ISR 적용, 저장 시 RSS·사이트맵·공유 이미지 즉시 갱신, 프록시가 준 404를 "없는 글"로 캐시하지 않음(`lib/api.ts`)
- [x] **T125** 읽기 화면 — 글꼴 자기 참조 수정·한글 줄바꿈, 표 스크롤·머리글 정렬, 다크 모드 주석 대비, 고정 목차, 페이지 번호 줄임(`Pagination.tsx`), 카테고리 링크(`CategoryNav.tsx`)
- [x] **T126** 공통 화면 — 한국어 404·오류 화면(`not-found.tsx`, `error.tsx`), 403 홈 링크, 본문 바로가기, 터치 영역 40px, 아이콘(`icon.svg`)
- [x] **T127** 회귀 테스트·CI — `security-test.mjs` 68 → 78개, `ci.yml`에 `next typegen` 추가(깨끗한 환경에서 타입체크가 실패하던 문제)
- [ ] **T128** (후속) 새 글 탭 두 개가 같은 원고 보관함을 공유하는 문제, 댓글 목록 페이지 나누기
- [x] **10 문서화** 📄 `docs/dev-log/2026-12-24_phase10_full-review-fixes.md` + `docs/dev-log/2026-12-24_phase10_review-findings.md`(지적 45건과 처리 결과) + `content/posts/2026-12-24-build-my-blog-16-expert-review.md`(DRAFT)

---

## 👋 PHASE 12 — 회원 탈퇴와 약관 (2027-01-01)

> 📝 회원가입을 열어 둔 채 공개하기 위한 준비. Phase 11(T129~T131)은 `desktop` 브랜치에서 쓰고 있어 번호를 건너뛴다.
> 🧪 **검증**: 백엔드 `tsc`·빌드, 프론트 `eslint`·빌드 통과, `security-test.mjs` 92/92(로컬), 브라우저로 탈퇴 전 과정과 모바일 화면 확인.

- [x] **T132** 회원 탈퇴 — `DELETE /api/users/me`(`services/accountService.ts`, 비밀번호 재확인·관리자 탈퇴 불가·계정당 실패 10회/15분), 화면 `/my/account`(`components/account/*`, `lib/actions/withdrawAccount.ts`). 개인정보는 지우고 공개 글·댓글은 "탈퇴한 회원"으로 남김(사용자 결정)
- [x] **T133** 개인정보처리방침·이용약관 — `/privacy`, `/terms`, `Footer`, 가입 화면 안내, 사이트맵. ⏳ 남은 일(사용자): 내용 검토, Vercel에 `NEXT_PUBLIC_CONTACT_EMAIL` 입력
- [x] **T134-S** `semver` ReDoS 취약점(moderate) 패치 — `pnpm.overrides`, 양쪽 `pnpm audit --prod` 0건
- [x] **12 문서화** 📄 `docs/dev-log/2027-01-01_phase12_account-withdrawal-legal.md` + `content/posts/2027-01-01-build-my-blog-17-account-withdrawal-privacy.md`(DRAFT)

---

## 🎨 PHASE 13 — 디자인 개편 (2027-01-02)

> 📝 공식 디자인 시스템 문서 8종(Apple·Google·Microsoft·IBM·Atlassian·Ant Design·shadcn/ui·Material UI)과 KRDS·WCAG를 근거로 진행. 설계는 [`docs/superpowers/specs/2027-01-02-blog-redesign-design.md`](./docs/superpowers/specs/2027-01-02-blog-redesign-design.md).
> 🧪 **검증**: `eslint`·빌드 통과, 홈·글 상세·검색·로그인을 브라우저로 확인(데스크톱·모바일, 라이트·다크 일부 조합). 로그인해야 보이는 화면은 눈으로 확인하지 않음.

- [x] **T135** 공통 스타일 — `globals.css`(강조색 파란색, 다크 모드 단계별 밝기, 읽기 폭 680px), `layout.tsx`(Pretendard 자체 호스팅), `components/ui/*`(터치 영역 44px)
- [x] **T136** 목록형 홈 — `PostCard`/`PostGrid` → `post/PostListItem.tsx`/`post/PostList.tsx`, `CategoryNav.tsx` 밑줄 탭, `common/ListSkeleton.tsx`. 카테고리·태그·작성자·검색 화면에도 적용
- [x] **T137** 글 상세·댓글 — 본문 17px/줄 간격 1.75, 링크 색, 태그 크기, 댓글 본문 16px
- [x] **13 문서화** 📄 `docs/dev-log/2027-01-02_phase13_design-system-redesign.md` + `content/posts/2027-01-02-build-my-blog-18-design-system-redesign.md`(DRAFT)

---

## 📋 참고

- 각 Phase 완료 전 보안 관련 태스크(`-S` 접미사)는 필수로 통과해야 완료로 간주합니다 (onggi-shop `SECURITY_CHECKLIST.md` 원칙 준용).
- 문서 매핑: 요구사항 → [`docs/01_requirements_draft.md`](./docs/01_requirements_draft.md), 기술명세 → [`docs/02_tech_spec_detail.md`](./docs/02_tech_spec_detail.md), DB → [`docs/03_db_schema_erd.md`](./docs/03_db_schema_erd.md), API → [`docs/04_api_endpoints.md`](./docs/04_api_endpoints.md), 페이지 → [`docs/06_pages_wireframe.md`](./docs/06_pages_wireframe.md), AI 파이프라인 → [`docs/05_ai_writing_pipeline.md`](./docs/05_ai_writing_pipeline.md)
