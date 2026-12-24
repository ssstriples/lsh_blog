# lsh_blog

> 개발하면서 배운 것을 기록하는 **멀티 유저 기술 블로그**입니다.
> 회원은 누구나 글을 쓰고, 방문자는 로그인 없이 읽고·댓글 달고·좋아요를 누를 수 있습니다.
> 그리고 이 블로그를 만드는 과정 자체를 **AI로 명세서를 만들고 블로그 글로 발행**하는 실험으로 삼았습니다.

[![CI](https://github.com/ssstriples/lsh_blog/actions/workflows/ci.yml/badge.svg)](./.github/workflows/ci.yml)
[![Security Audit](https://github.com/ssstriples/lsh_blog/actions/workflows/security-audit.yml/badge.svg)](./.github/workflows/security-audit.yml)

---

## 목차

1. [주요 기능](#주요-기능)
2. [기술 스택](#기술-스택)
3. [프로젝트 구조](#프로젝트-구조)
4. [빠른 시작 (로컬 실행)](#빠른-시작-로컬-실행)
5. [환경변수](#환경변수)
6. [사용 가이드](#사용-가이드)
7. [API 한눈에 보기](#api-한눈에-보기)
8. [보안 설계](#보안-설계)
9. [배포와 운영](#배포와-운영)
10. [문서 지도](#문서-지도)
11. [진행 현황](#진행-현황)
12. [개발 규칙](#개발-규칙)

---

## 주요 기능

| 영역 | 내용 |
|---|---|
| **인증** | 이메일 회원가입/로그인, JWT(Access 15분 + Refresh 7일), NextAuth 세션, 계정 정지 |
| **게시글** | 로그인한 회원 누구나 작성·수정·삭제(본인 글만), TipTap 리치 에디터, 임시저장(DRAFT)/발행, 30초 자동저장, 소프트 삭제 |
| **이미지** | 에디터·썸네일 업로드 → Cloudinary (5MB, jpeg/png/webp/gif) |
| **분류·검색** | 카테고리, 태그, 제목+본문 검색(미리보기 포함), 인기순/최신순 정렬 |
| **댓글** | 대댓글 트리, 회원 댓글 + **게스트 댓글**(닉네임+비밀번호로 삭제), 평문 저장 |
| **좋아요·조회수** | 회원은 계정 기준, 비로그인은 쿠키 기준 1회 / 조회수는 IP 해시 기준 1회 |
| **관리자** | 대시보드(통계·14일 조회 추이), 게시글·댓글 모더레이션, 회원 정지/해제, 카테고리 관리 |
| **AI 글쓰기** | 글감 → 블로그 초안(제목·요약·태그·본문) 생성(관리자 전용), 요구조건/기술 명세서 생성 CLI |
| **SEO** | 메타/OG 이미지 동적 생성, `sitemap.xml`, `robots.txt`, RSS(`/rss.xml`), JSON-LD |
| **품질** | 반응형(375~1280px), 다크모드, WCAG AA 대비, Lighthouse 95+ |

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| **Frontend** | Next.js 16 (App Router, ISR) · TypeScript · Tailwind CSS 4 · shadcn/ui · TipTap · TanStack Query · Zustand · NextAuth v5 · Shiki · Recharts |
| **Backend** | Express 5 · TypeScript · Prisma 7 (`@prisma/adapter-pg`) · Zod 4 · bcryptjs · jsonwebtoken · helmet · express-rate-limit · multer · DOMPurify |
| **Database** | PostgreSQL |
| **외부 서비스** | Cloudinary(이미지) · Anthropic API(AI 초안, 선택) |
| **인프라** | Vercel(프론트) · Railway(백엔드) · GitHub Actions(CI, 보안 감사) · Dependabot |
| **패키지 매니저** | pnpm 10 (Node 22) |

```
브라우저 ──▶ Next.js (Vercel) ──SSR/ISR·로그인──▶ Express API (Railway) ──▶ PostgreSQL
    │                                                    │
    └──── 댓글·좋아요·조회 기록·에디터 업로드(직접) ─────┘ ──▶ Cloudinary / Anthropic
```

## 프로젝트 구조

```
lsh_blog/
├─ frontend/                 Next.js 앱
│  └─ src/
│     ├─ app/                페이지 (홈, posts/[slug], category, tag, search, users, my, admin, login, signup ...)
│     ├─ components/         admin / comment / post / write(에디터) / layout / ui(shadcn)
│     ├─ hooks/              TanStack Query 훅
│     ├─ lib/                api.ts(공용 fetch), auth.ts(NextAuth), renderPostContent.ts(sanitize+Shiki), site.ts
│     └─ proxy.ts            로그인/관리자 접근 가드 (Next 16 middleware)
├─ backend/                  Express API
│  ├─ prisma/                schema.prisma + migrations
│  └─ src/
│     ├─ routes/ controllers/ services/ schemas/(Zod)    요청 → 검증 → 비즈니스 로직
│     ├─ middlewares/        인증·소유권·Rate Limit·업로드·에러 처리
│     ├─ lib/                jwt, cors, prisma, cloudinary, anthropic, logger, validateEnv
│     ├─ prompts/            AI 프롬프트 (명세서·블로그 초안)
│     └─ scripts/aiPipeline.ts   명세서 생성 CLI
├─ docs/                     요구사항/기술명세/DB/API/AI 파이프라인/와이어프레임 + dev-log + guides
├─ content/posts/            블로그 원고(Markdown, 시리즈 "블로그 만들기")
├─ scripts/                  smoke-test.mjs, security-test.mjs, admin-create-category.mjs
├─ .github/                  workflows(ci, security-audit), dependabot
├─ tasks.md                  전체 태스크 진행표 (T001~T120)
└─ CLAUDE.md                 AI 어시스턴트 작업 규칙
```

> `onggi-shop/`은 참고용으로 둔 이전 프로젝트이며 git에서 제외되어 있습니다(`.gitignore`).

---

## 빠른 시작 (로컬 실행)

### 준비물
- Node.js 22+ , pnpm 10 (`corepack enable` 후 `pnpm -v`)
- PostgreSQL (로컬 설치 또는 호스팅 DB)
- Cloudinary 계정 (이미지 업로드용, 무료 플랜 가능)
- (선택) Anthropic API 키 — AI 초안 기능

### 1) 설치
```bash
git clone <저장소 주소> && cd lsh_blog
cd backend  && pnpm install
cd ../frontend && pnpm install
```

### 2) 환경변수 파일 만들기
아래 [환경변수](#환경변수) 표를 보고 `backend/.env`, `frontend/.env.local`을 만듭니다.
(`.env.example`이 있으니 복사해서 값을 채우세요. 두 파일은 git에 올라가지 않습니다.)

### 3) DB 마이그레이션
```bash
cd backend
pnpm exec prisma migrate dev     # 개발: 스키마 적용 + Prisma Client 생성
```

### 4) 실행 (터미널 2개)
```bash
# 터미널 1 — 백엔드 (http://localhost:4100, 파일 저장 시 자동 재시작)
cd backend && pnpm dev

# 터미널 2 — 프론트엔드 (http://localhost:3000)
cd frontend && pnpm dev
```
브라우저에서 http://localhost:3000 을 엽니다. 서버 상태는 http://localhost:4100/health 에서 확인합니다.

### 5) 관리자 계정 만들기
1. http://localhost:3000/signup 에서 일반 회원으로 가입합니다.
2. DB에서 해당 계정의 role을 `ADMIN`으로 바꿉니다. (관리자 승격은 API가 없고 **DB에서 직접** 하도록 설계했습니다.)
   ```bash
   cd backend && pnpm exec prisma studio    # users 테이블 → role = ADMIN → Save
   ```
   또는 SQL: `UPDATE users SET role = 'ADMIN' WHERE email = '내이메일';`
3. 다시 로그인하면 헤더에 관리자 메뉴가 보이고 `/admin`에 들어갈 수 있습니다.

### 6) 카테고리 만들기
```bash
ADMIN_API_URL=http://localhost:4100 ADMIN_EMAIL=내이메일 ADMIN_PASSWORD='...' \
  node scripts/admin-create-category.mjs "프로젝트 회고" "백엔드=backend" "프론트엔드=frontend"
```

### 자주 쓰는 명령

| 위치 | 명령 | 설명 |
|---|---|---|
| backend | `pnpm dev` | nodemon + ts-node 개발 서버 |
| backend | `pnpm build` / `pnpm start` | 컴파일(`dist/`) 후 단독 실행 (운영과 동일) |
| backend | `pnpm db:deploy` | 운영 DB에 마이그레이션 적용 (`prisma migrate deploy`) |
| backend | `pnpm ai:pipeline requirements\|tech-spec` | AI 명세서 생성 CLI (`--dry-run`, `--force`, `--from`, `--idea-file`) |
| backend | `pnpm exec tsc -p tsconfig.json --noEmit` | 타입체크 (작업 완료 전 필수) |
| frontend | `pnpm dev` / `pnpm build` / `pnpm start` | 개발 / 빌드 / 운영 실행 |
| frontend | `pnpm lint` , `pnpm exec tsc --noEmit` | 린트, 타입체크 |
| 루트 | `node scripts/smoke-test.mjs` | 핵심 플로우 35개 항목 점검 (아래 참고) |
| 루트 | `node scripts/security-test.mjs` | 보안 회귀 68개 항목 점검 ([보안 설계](#보안-설계) 참고, **개발/스테이징 DB에서** 실행) |

---

## 환경변수

> 값은 직접 채워야 합니다. 비밀값은 **절대 커밋하지 마세요.** 운영(Railway/Vercel)에는 개발과 **다른 새 값**을 쓰세요.

### 백엔드 `backend/.env`

| 키 | 필수 | 설명 |
|---|---|---|
| `PORT` | ✅ | 로컬은 `4100` (운영은 Railway가 주입) |
| `DATABASE_URL` | ✅ | PostgreSQL 연결 문자열 |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ✅ | **서로 다른** 긴 랜덤 문자열 (32자 이상, 권장 32바이트 hex). 운영은 약하거나 같은 값이면 기동 중단 |
| `INTERNAL_API_SECRET` | 운영 ✅ | 프론트와 **같은 값**(32자 이상). 로그인 Rate Limit이 방문자 IP별로 동작하게 함. 개발은 없어도 경고만 |
| `IP_HASH_SECRET` | 선택 | 조회수 IP 해시용 비밀 키 (없으면 JWT 시크릿에서 파생) |
| `CORS_ORIGIN` | ✅ | 허용할 프론트 주소, 쉼표로 여러 개. 예: `http://localhost:3000` |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | ✅ | 이미지 업로드 |
| `ANTHROPIC_API_KEY` | 선택 | 없으면 AI 기능만 꺼짐 (서버는 정상 기동) |
| `NODE_ENV` | 운영 | `production` — 쿠키 Secure, 로그 stdout, 스택 트레이스 숨김 |
| `TRUST_PROXY_HOPS` | 선택 | 서버 앞 프록시 수. 운영 기본 1, 로컬 0 |
| `GUEST_COOKIE_SAMESITE` | 선택 | 도메인 연결 전 임시로만 `none` |
| `RATE_LIMIT_MAX` | 선택 | 전역 Rate Limit(15분당, 기본 300) |
| `LOG_LEVEL` | 선택 | 기본 `info` |

### 프론트엔드 `frontend/.env.local`

| 키 | 필수 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | 백엔드 주소. 로컬 `http://localhost:4100` (끝에 `/` 없이) |
| `AUTH_SECRET` | ✅ | NextAuth 세션 암호화 키 (`openssl rand -base64 32`) |
| `INTERNAL_API_SECRET` | 운영 ✅ | 백엔드와 **같은 값** (서버 전용 — `NEXT_PUBLIC_` 금지) |
| `INTERNAL_API_URL` | 선택 | 프론트와 백엔드가 같은 PC에 있을 때만 `http://localhost:4100` (서버 전용). 없으면 `NEXT_PUBLIC_API_URL` 사용 |
| `CSP_REPORT_ONLY` | 선택 | `1`이면 CSP를 차단 없이 콘솔에 기록만 (조정할 때 임시 사용) |
| `NEXT_PUBLIC_SITE_URL` | 권장 | 사이트 대표 주소 (sitemap·OG·RSS의 절대 URL 기준) |
| `AUTH_URL` | 선택 | 로그인 후 localhost로 튕길 때만 |

> ⚠️ `NEXT_PUBLIC_*` 값은 **빌드 시점에 코드에 박힙니다.** 바꾸면 재빌드/재배포해야 합니다.
> 서버는 필수 키가 하나라도 없으면 **기동하지 않고 즉시 종료**합니다(`validateEnv.ts`).

---

## 사용 가이드

### 방문자 (로그인 없이)
- 글 목록·상세·카테고리·태그·검색·작성자 프로필 열람
- **댓글**: 닉네임(2~20자) + 비밀번호(4~20자)를 입력해 작성, 같은 비밀번호로 삭제
- **좋아요**: 버튼 한 번(브라우저 쿠키 기준 글당 1회, 다시 누르면 취소)
- 댓글 작성은 1분 10회, 좋아요는 1분 30회로 제한됩니다.

### 회원
1. `/signup` — 이메일, 닉네임(2~20자), 비밀번호(8자 이상, 영문+숫자+특수문자)
2. `/login` 후 헤더의 **글쓰기** → `/posts/new`
3. 에디터: 제목·본문(TipTap)·카테고리·태그(최대 10개)·썸네일·슬러그 입력
   - **임시저장**: DRAFT로 서버에 저장 / **발행**: PUBLISHED로 공개
   - 30초마다 브라우저(localStorage)에 자동저장되며, 다시 열면 "복원할까요?" 배너가 뜹니다.
   - 이미지는 에디터에 붙여넣거나 업로드 버튼으로 올립니다(Cloudinary).
4. `/my/posts` — 내 글 목록(DRAFT 포함), 검색·상태 필터, 수정·상태 변경·삭제
5. 정지된 계정은 로그인과 글·댓글 쓰기가 막힙니다.

### 관리자 (`/admin`)
| 메뉴 | 할 수 있는 일 |
|---|---|
| 대시보드 | 총 회원/게시글/조회수/댓글, 인기글 Top5, 최근 댓글, 14일 조회 추이 |
| 게시글 | 전체 글(DRAFT 포함) 검색·강제 삭제 |
| 댓글 | 전체 댓글 검색·강제 삭제(게스트 댓글 포함) — 스팸 정리 |
| 회원 | 목록·검색, 정지/해제 (본인·다른 관리자는 정지 불가) |
| 카테고리 | 생성/수정/삭제는 API로 (`scripts/admin-create-category.mjs` 참고) |
| AI 초안 | 글쓰기 화면의 "AI 초안 생성" 버튼 (관리자에게만 보임, 1시간 10회) |

### AI 글쓰기 파이프라인
이 프로젝트의 차별점입니다. 3단계로 구성됩니다.

| 단계 | 입력 → 출력 | 실행 방법 |
|---|---|---|
| 1 | 아이디어 → **요구조건 명세서** | `pnpm ai:pipeline requirements` (CLI, 사람 검수 필요) |
| 2 | 검수한 1단계 문서 → **상세 기술 명세서** | `pnpm ai:pipeline tech-spec --from <1단계 파일>` |
| 3 | 글감(+1·2단계 문서) → **블로그 초안**(제목/요약/태그/HTML) | 에디터의 "AI 초안 생성" 버튼 |

- 생성물은 `docs/generated/`에 저장되고, 기존 파일은 `--force` 없이는 덮어쓰지 않습니다.
- `ANTHROPIC_API_KEY`가 필요하며 호출마다 비용이 듭니다. 자세한 내용은 [`docs/05_ai_writing_pipeline.md`](./docs/05_ai_writing_pipeline.md), [가이드 07](./docs/guides/07-anthropic-key-and-first-post.md).

### 블로그 원고 (`content/posts/`)
`build-my-blog-NN-*.md`는 개발 과정을 초보자용으로 재구성한 **블로그 시리즈 원고**입니다(전부 `status: "DRAFT"`). 발행은 관리자 에디터에서 수동으로 합니다.

---

## API 한눈에 보기

모든 응답은 `{ success: true, data|message }` 또는 `{ success: false, message }` 형식입니다. 상세는 [`docs/04_api_endpoints.md`](./docs/04_api_endpoints.md).

| 권한 | 엔드포인트 |
|---|---|
| 🔓 공개 | `GET /health` · `GET /api/posts` · `GET /api/posts/feed` · `GET /api/posts/:slug` · `POST /api/posts/:id/view` · `GET /api/search?q=` · `GET /api/categories` · `GET /api/tags` · `GET /api/users/:id/posts` · `GET /api/posts/:postId/comments` · `POST /api/comments/:id/guest-delete` |
| 🔓 공개(로그인 시 계정 기준) | `POST /api/posts/:postId/comments` · `GET·POST /api/posts/:postId/like` |
| 🔓 인증 | `POST /api/auth/signup` · `POST /api/auth/login` · `POST /api/auth/refresh`(쿠키) · `POST /api/auth/logout` |
| 🔒 로그인 | `POST /api/posts` · `POST /api/posts/upload-image` · `GET /api/users/me/posts` |
| 🔑 로그인 + 본인(ADMIN 예외) | `GET /api/posts/:id/edit` · `PATCH /api/posts/:id` · `PATCH /api/posts/:id/status` · `DELETE /api/posts/:id` · `DELETE /api/comments/:id` |
| 🛡️ 관리자 | `/api/admin/dashboard` · `/api/admin/users` · `/api/admin/posts` · `/api/admin/comments` · `/api/admin/categories` · `/api/admin/ai/*` |

---

## 보안 설계

이미 적용된 것:
- **인증/인가 분리**: `requireAuth`(로그인) → `requireActiveUser`(정지 계정 재확인) → `requireOwnership`(본인 글/댓글, ADMIN 예외) → `requireAdmin`
- **입력 검증**: Zod. `authorId`·`role`·`status` 같은 필드는 스키마에 넣지 않고 서버가 강제로 채움
- **XSS·화면 속임**: 게시글 HTML은 **백엔드/프론트가 같은 규칙**(`sanitizeHtml.ts`)으로 저장 시·렌더 시 2회 sanitize — iframe/form/svg/style 태그와 위험한 `style` 속성 제거, 링크 `rel="noopener noreferrer"` 강제. 댓글은 평문 저장, JSON-LD는 `<` 이스케이프
- **브라우저 방어**: 프론트 CSP(`frame-src/object-src/frame-ancestors 'none'`)·X-Frame-Options·nosniff·Referrer-Policy·HSTS, 로그인 후 이동 주소는 사이트 내부 경로만 허용(오픈 리다이렉트 차단)
- **입력/업로드**: Zod + 썸네일은 자기 Cloudinary만, 업로드는 파일 내용(매직 바이트) 검증, 검색어 `%`·`_` 이스케이프, 관리자 라우트는 DB에서 활성 관리자 재확인
- **토큰**: Access 15분(메모리/세션) + Refresh 7일(HttpOnly·Secure·SameSite=Strict 쿠키, 경로 제한). 리프레시 토큰은 DB에서 추적되어 **사용할 때마다 회전**, 로그아웃·정지 시 서버에서 폐기, 폐기된 토큰이 재사용되면 해당 로그인 체인 전체 폐기, JWT는 HS256 고정 + issuer 검증
- **Rate Limit**: 전역(15분 300회) + 로그인 **IP·계정 각 10회/15분(방문자 IP 기준, `INTERNAL_API_SECRET`)** + 가입 5회/시간 + 댓글 10회/분 + 좋아요 30회/분 + 업로드 30회/시간 + 글 생성 20회/시간 + 조회 기록·검색 분당 제한 + 게스트 삭제 + AI 10회/시간
- **기타**: helmet, CORS 허용 목록, 운영 스택 트레이스 숨김, `trust proxy` + `req.ip`(X-Forwarded-For 직접 신뢰 안 함), 비밀번호 bcrypt(12), 이메일 열거 방지 메시지, 업로드는 메모리 → Cloudinary 직행
- **CI**: 푸시/PR마다 타입체크·린트·빌드, 의존성 변경·매주 월요일 `pnpm audit`, Dependabot

> 🔐 **2026-12-09 전체 보안 점검**에서 개선 항목을 도출해 [`tasks.md`](./tasks.md)의 **Phase 9(T102~T119)** 로 정리했습니다.
> 특히 로그인 Rate Limit 구조, 게시글 HTML(iframe·style) sanitize, 오픈 리다이렉트, 프론트 보안 헤더·CSP, 리프레시 토큰 폐기는
> **회원가입을 일반에 공개하기 전에 반드시** 처리해야 합니다.

---

## 배포와 운영

계정 로그인·결제·도메인·API 키처럼 **본인만 할 수 있는 일**은 [`docs/guides/`](./docs/guides/README.md)에 순서대로 정리되어 있습니다.

| 순서 | 가이드 | 내용 |
|---|---|---|
| 1 | [01 운영 DB·비밀키](./docs/guides/01-production-db-and-secrets.md) | 운영 DB 생성, 운영용 JWT 시크릿 새로 생성 |
| 2 | [02 백엔드 Railway](./docs/guides/02-deploy-backend-railway.md) | 빌드/시작 명령, 환경변수, 마이그레이션 |
| 3 | [03 프론트 Vercel](./docs/guides/03-deploy-frontend-vercel.md) | Root Directory `frontend`, 환경변수, `CORS_ORIGIN` 갱신 |
| 4 | [04 GitHub Actions](./docs/guides/04-github-actions-first-run.md) | 첫 실행 확인 |
| 5 | [05 도메인·HTTPS](./docs/guides/05-custom-domain-https.md) | `blog.`/`api.` 같은 사이트 서브도메인 (게스트 좋아요 쿠키에 필요) |
| 6 | [06 스모크 테스트](./docs/guides/06-post-deploy-smoke-test.md) | 배포 직후 점검 |
| 7 | [07 AI 키·첫 글](./docs/guides/07-anthropic-key-and-first-post.md) | Anthropic 키, 첫 글 발행 |
| 8 | [08 오픈 체크리스트](./docs/guides/08-launch-checklist.md) | 관리자·카테고리·콘텐츠 준비 |
| 이후 | [09 운영·로드맵](./docs/guides/09-operations-and-roadmap.md) | 운영 루틴, 모니터링, 백업, 장애 대응 |

### 배포 후 스모크 테스트
```bash
SMOKE_API_URL=https://api.example.com SMOKE_WEB_URL=https://blog.example.com \
SMOKE_EMAIL=smoke@example.com SMOKE_PASSWORD='...' \
node scripts/smoke-test.mjs
```
로그인 → 글 작성 → 댓글(회원/게스트) → 검색 → 좋아요 → SEO(robots/sitemap/rss) 흐름을 점검하고, 만든 글은 스스로 삭제합니다.
계정을 생략하면 읽기 전용 점검만 합니다. 테스트 전용 **일반 회원** 계정을 쓰세요(관리자 X).

> 도메인 없이도 `*.vercel.app` / `*.up.railway.app` 주소로 먼저 열어볼 수 있습니다. 다만 Safari 등에서 게스트 좋아요가 동작하지 않을 수 있습니다.

---

## 문서 지도

| 알고 싶은 것 | 문서 |
|---|---|
| 전체 방향 | [`요구사항명세.md`](./요구사항명세.md), [`docs/00_index.md`](./docs/00_index.md) |
| 요구사항 / 기술 명세 | [`docs/01_requirements_draft.md`](./docs/01_requirements_draft.md), [`docs/02_tech_spec_detail.md`](./docs/02_tech_spec_detail.md) |
| DB 구조 | [`docs/03_db_schema_erd.md`](./docs/03_db_schema_erd.md), `backend/prisma/schema.prisma` |
| API | [`docs/04_api_endpoints.md`](./docs/04_api_endpoints.md) |
| 화면 설계 | [`docs/06_pages_wireframe.md`](./docs/06_pages_wireframe.md) |
| 할 일 / 진행도 | [`tasks.md`](./tasks.md) |
| "왜 이렇게 만들었나" | [`docs/dev-log/`](./docs/dev-log/README.md) — Phase별 상세 개발 이력 |
| 블로그 원고 | [`content/posts/`](./content/posts/README.md) |
| 배포·운영 | [`docs/guides/`](./docs/guides/README.md) |

## 진행 현황

| Phase | 내용 | 상태 |
|---|---|---|
| 0 | 프로젝트 초기 세팅 | ✅ |
| 1 | DB 스키마 | ✅ |
| 2 | 인증 (백엔드 + NextAuth) | ✅ |
| 3 | 게시글 (CRUD·에디터·모더레이션) | ✅ |
| 4 | 댓글 (대댓글·게스트·모더레이션) | ✅ |
| 5 | 검색·좋아요·관리자 대시보드 | ✅ |
| 6 | AI 명세서 파이프라인 | 🟡 구현 완료 — 실제 키로 실행 후 사용기 발행(T087) 남음 |
| 7 | SEO & 마무리 UI | ✅ |
| 8 | 배포 & CI/CD | 🟡 준비 완료 — 실제 배포는 가이드대로 진행 |
| 9 | 보안 점검 후속 조치 | ✅ 구현·검증 완료 — T118(시크릿 교체 판단)·T120(선택) 남음 |

---

## 개발 규칙

작업 방식은 [`CLAUDE.md`](./CLAUDE.md)에 정리되어 있습니다. 핵심만 요약하면:

- **백엔드 컨벤션**: `@/` = `backend/src/`, 에러는 `AppError` + `next(err)`, 응답 형식 통일, Zod 검증, 소유권 검증은 `requireOwnership` 재사용, 새 라우트마다 Rate Limit·XSS·소유권 검토
- **기능 단위 작업을 마치면 항상 함께**: ① `tasks.md` 체크 ② `docs/dev-log/`에 근거 포함 기록 ③ `content/posts/`에 블로그 원고(DRAFT) 작성
- **`.env*` 파일은 도구/AI가 읽거나 쓰지 않습니다.** 새 키는 `validateEnv.ts`에 검증만 추가하고 값은 직접 채웁니다.
- 완료 보고 전 `pnpm exec tsc -p tsconfig.json --noEmit`(backend) 통과 확인

## 라이선스

개인 학습·기록용 프로젝트입니다. (라이선스 미지정)
