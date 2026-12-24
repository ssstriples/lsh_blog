# 📘 사용자 작업 가이드 (배포 · 운영 시작)

> 코드와 문서로 할 수 있는 일은 모두 끝냈습니다. 이 폴더는 **계정 로그인, 결제 수단, API 키, 도메인 구매처럼
> 본인만 할 수 있는 일**을 순서대로 따라 할 수 있게 정리한 가이드입니다.
> (Claude는 `.env` 류 파일과 외부 서비스 계정에 접근하지 않으므로, 값 입력은 항상 본인이 합니다.)

## 진행 순서 (위에서 아래로)

| 순서 | 가이드 | 관련 태스크 | 예상 시간 | 비용 | 선행 조건 |
|---|---|---|---|---|---|
| 1 | [01. 운영 DB·비밀키 준비](./01-production-db-and-secrets.md) | T097 준비 | 20분 | 무료~ | — |
| 2 | [02. 백엔드 배포 (Railway)](./02-deploy-backend-railway.md) | **T097** | 40분 | 유료(월 $5~) · 무료 대안: Render Free ([02번 하단](./02-deploy-backend-railway.md#-무료-대안-render-free)) | 1 |
| 3 | [03. 프론트엔드 배포 (Vercel)](./03-deploy-frontend-vercel.md) | **T096** | 30분 | 무료(Hobby) | 2 |
| 4 | [04. GitHub Actions 첫 실행 확인](./04-github-actions-first-run.md) | T098·T099 확인 | 15분 | 무료 | 저장소에 push |
| 5 | [05. 도메인 연결 & HTTPS](./05-custom-domain-https.md) | **T100** | 30분 + DNS 대기 | 도메인비 | 2, 3 |
| 6 | [06. 배포 후 스모크 테스트](./06-post-deploy-smoke-test.md) | **T101** | 20분 | — | 2, 3 (5는 선택) |
| 7 | [07. Anthropic API 키 + 첫 글 발행](./07-anthropic-key-and-first-post.md) | **T087** | 1~2시간 | API 사용료 | 2 (로컬만으로도 가능) |
| 8 | [08. 오픈 전 체크리스트 (관리자·카테고리·콘텐츠)](./08-launch-checklist.md) | 운영 시작 | 1시간 | — | 3 |
| 이후 | [09. 운영 가이드 & 로드맵](./09-operations-and-roadmap.md) | 운영 루틴·모니터링·보안·백업·장애 런북·다음에 할 일·JS 도구 | 상시 | — | 3 |
| 대안 | [10. 윈도우 데스크탑에서 직접 운영](./10-self-host-windows-desktop.md) | **`desktop` 브랜치 전용.** 01·02·03·05를 대체 (PostgreSQL·앱을 내 PC에 설치) | — | 도메인비 | 운영할 PC |

> 도메인(05)은 **없어도 1→2→3→6까지 진행**해 `*.vercel.app` / `*.up.railway.app` 주소로 먼저 열어볼 수 있습니다.
> 단, 그 상태에서는 **게스트 좋아요가 일부 브라우저(Safari 등)에서 동작하지 않을 수 있습니다** → [05번 가이드](./05-custom-domain-https.md)의 "왜 도메인이 필요한가" 참고.

## 환경변수 한눈에 보기

### 백엔드 (`backend/.env` 로컬 / Railway Variables 운영)

| 키 | 필수 | 운영에서 넣을 값 |
|---|---|---|
| `NODE_ENV` | ✅ | `production` |
| `PORT` | ✅ | Railway가 자동 주입 (직접 넣지 않음) |
| `DATABASE_URL` | ✅ | **운영 DB**의 연결 문자열 ([01번](./01-production-db-and-secrets.md)) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ✅ | **운영용으로 새로 생성**한 서로 다른 값, 각 32자 이상 ([01번](./01-production-db-and-secrets.md)) |
| `INTERNAL_API_SECRET` | ✅(운영) | 프론트와 **같은 값**, 32자 이상. 없으면 운영 서버가 기동하지 않음(개발은 경고만). 로그인 Rate Limit이 방문자 IP별로 동작하게 함 |
| `IP_HASH_SECRET` | 선택 | 조회수 IP 해시용 비밀 키. 없으면 `JWT_ACCESS_SECRET`에서 파생해 사용 (바꾸면 조회가 1회씩 다시 집계됨) |
| `CORS_ORIGIN` | ✅ | 프론트 주소 (쉼표로 여러 개). 예: `https://blog.example.com` |
| `UPLOAD_DIR` | ✅(운영) | 업로드 이미지 저장 폴더. 재배포해도 남는 곳이어야 함 — Railway는 볼륨([02번](./02-deploy-backend-railway.md)), 윈도우 PC는 `C:/srv/uploads`([10번](./10-self-host-windows-desktop.md)) |
| `ANTHROPIC_API_KEY` | 선택 | 없으면 AI 기능만 꺼짐 ([07번](./07-anthropic-key-and-first-post.md)) |
| `TRUST_PROXY_HOPS` | 선택 | 생략하면 운영 기본 `1` (Railway 프록시 1단). 바꿀 일 거의 없음 |
| `GUEST_COOKIE_SAMESITE` | 선택 | 도메인 연결 전 임시로만 `none` ([05번](./05-custom-domain-https.md)) |
| `RATE_LIMIT_MAX` | 선택 | 전역 Rate Limit (15분당 요청 수, 기본 300) |
| `LOG_LEVEL` | 선택 | 기본 `info` |

### 프론트엔드 (`frontend/.env.local` 로컬 / Vercel Environment Variables 운영)

| 키 | 필수 | 운영에서 넣을 값 |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | 백엔드 공개 주소 (`https://…`, 끝에 `/` 없이) |
| `AUTH_SECRET` | ✅ | **운영용으로 새로 생성** (`openssl rand -base64 32`) |
| `INTERNAL_API_SECRET` | ✅(운영) | 백엔드와 **같은 값**. 서버 전용(`NEXT_PUBLIC_` 금지) |
| `INTERNAL_API_URL` | 선택 | [자체 호스팅](./10-self-host-windows-desktop.md)에서만 `http://localhost:4100`. Vercel에서는 넣지 않음 |
| `CSP_REPORT_ONLY` | 선택 | `1`이면 CSP를 차단하지 않고 브라우저 콘솔에 위반만 기록 (CSP 조정 시 임시로 사용) |
| `NEXT_PUBLIC_SITE_URL` | 권장 | 사이트 대표 주소. 비우면 Vercel 대표 도메인을 자동 사용 (이번에 새로 추가된 키) |
| `AUTH_URL` | 선택 | 보통 불필요. 로그인 후 `localhost`로 튕기면 사이트 주소를 넣는다 |

> ⚠️ `NEXT_PUBLIC_*` 값은 **빌드 시점에 코드에 박힙니다.** 값을 바꾸면 반드시 **재배포(Redeploy)** 해야 반영됩니다.
>
> 📝 이번 작업으로 새로 생긴 키(`NEXT_PUBLIC_SITE_URL`, `TRUST_PROXY_HOPS`, `GUEST_COOKIE_SAMESITE`, `RATE_LIMIT_MAX`)는
> `.env.example`에 아직 없습니다 (Claude는 `.env*` 파일을 수정하지 않습니다). 편한 때에 직접 주석과 함께 추가해 두세요.

## 이미 준비된 것 (다시 할 필요 없음)

- `pnpm build` → `pnpm start` 로 **컴파일된 백엔드가 단독 실행**되도록 수정 (기존 `start`는 `@/` 경로 별칭 때문에 실제로는 동작하지 않았음)
- 프록시 뒤 배포를 위한 `trust proxy` + IP 위조 방지, 운영 로그 stdout 전환
- 취약점 패치: Next.js(치명적 RCE 권고 포함)·Express·Multer·Zod·DOMPurify 업그레이드, `pnpm audit --prod` high 이상 0건
- GitHub Actions: `.github/workflows/ci.yml`, `security-audit.yml`, `dependabot.yml`
- 배포 후 점검 스크립트: `scripts/smoke-test.mjs`, 카테고리 생성 스크립트: `scripts/admin-create-category.mjs`

## 문제가 생기면

각 가이드 끝의 **"막혔을 때"** 표를 먼저 보세요. 그래도 안 풀리면 에러 메시지 전체를 복사해서 Claude에게 보여주면 됩니다
(단, **비밀키·DB 비밀번호가 포함된 부분은 가리고** 붙여넣으세요).
