# Phase 8: 배포 준비 · CI/CD · 보안 감사 (T096~T101)

> 관련 태스크: `T096`, `T097`, `T098`, `T099`, `T100`, `T101`
> 작업일: 2026-12-04
> 결과물 위치:
> - CI: `.github/workflows/ci.yml`, `.github/workflows/security-audit.yml`, `.github/dependabot.yml`
> - 백엔드 배포 준비: `backend/package.json`(scripts·deps·overrides), `backend/src/app.ts`(trust proxy), `backend/src/lib/{ip,logger}.ts`, `backend/src/controllers/likeController.ts`, `backend/src/middlewares/rateLimiter.ts`
> - 프론트 배포 준비: `frontend/package.json`(overrides), `frontend/src/lib/site.ts`
> - 스크립트: `scripts/smoke-test.mjs`, `scripts/admin-create-category.mjs`
> - 사용자 가이드: [`docs/guides/`](../guides/README.md)

---

## 1. 목표와 "어디까지 했나"

계정 로그인·결제·API 키·도메인이 필요한 일은 Claude가 할 수 없다. 그래서 **코드/설정으로 할 수 있는 모든 준비를 끝내고,
나머지는 순서대로 따라 할 가이드로 넘기는 것**이 이번 Phase의 목표였다.

| 태스크 | 상태 | 이번에 한 일 | 남은 일 (사용자) |
|---|---|---|---|
| T096 Vercel 배포 | 🟡 준비 완료 | 빌드 검증, 환경변수 정리, `SITE_URL` 자동 대표 도메인 폴백 | 가이드 03 |
| T097 백엔드 호스팅 | 🟡 준비 완료 | **`pnpm start` 수정**, trust proxy, 로그, 마이그레이션 명령 | 가이드 01·02 |
| T098 CI | ✅ | `ci.yml`, 로컬에서 같은 명령 통과 확인 | push 후 첫 실행 확인 (가이드 04) |
| T099 보안 감사 | ✅ | `security-audit.yml` + **실제 취약점 패치로 감사 통과** | push 후 첫 실행 확인 |
| T100 도메인/HTTPS | ⏳ 사용자 작업 | 쿠키 SameSite 설정 가능화 | 가이드 05 |
| T101 스모크 테스트 | 🟡 도구 완료 | `scripts/smoke-test.mjs`(로컬 35/35) | 운영에서 실행 (가이드 06) |

---

## 2. 배포 전에 발견한 문제들 (가장 중요한 부분)

### 2-1. 🔴 `pnpm start`가 실제로는 동작하지 않았다

```bash
rm -rf dist && npx tsc -p tsconfig.json
PORT=4199 node -r tsconfig-paths/register dist/server.js
# Error: Cannot find module '@/lib/validateEnv'
```

- **원인**: `@/`는 TypeScript 경로 별칭이다. `tsc`는 별칭을 **상대경로로 바꿔 주지 않고** 그대로 출력한다. 런타임의 `tsconfig-paths`는
  `baseUrl: ./src`로 해석해 `src/lib/validateEnv`(.ts)를 찾으려 하는데 Node는 `.ts`를 실행할 수 없다.
- **왜 지금까지 몰랐나**: 개발은 줄곧 `ts-node`(= .ts를 직접 실행)로만 했기 때문.
- **해결**: 빌드 후 `tsc-alias`로 `dist/` 안의 별칭을 상대경로로 치환.

```bash
pnpm add -D tsc-alias
```
```jsonc
// backend/package.json
"build": "prisma generate && tsc -p tsconfig.json && tsc-alias -p tsconfig.json",
"start": "node dist/server.js",            // tsconfig-paths 불필요
"db:deploy": "prisma migrate deploy",
"engines": { "node": ">=22" }
```
- `dotenv`는 운영에서도 `server.ts`가 import하므로 **dependencies**로 이동(이미 그렇게 됨). `prisma` CLI는 devDependencies 유지 → 이유는 2-3.
- 검증: `NODE_ENV=production PORT=4197 node dist/server.js` → `/health` 200 + DB connected.

### 2-2. 🔴 프록시 뒤에서는 IP가 전부 같아진다 + `X-Forwarded-For`를 그대로 믿고 있었다

- Railway 같은 호스팅은 앞단 프록시를 거치므로, Express의 소켓 IP가 **프록시 주소**가 된다.
  → 전역/로그인/댓글 Rate Limit이 **전 사용자에게 공유**되고, 조회수 IP 중복 방지도 무의미해진다.
- 반대로 기존 `getClientIp`는 `X-Forwarded-For` 헤더를 **직접 읽었다.** 아무나 헤더에 임의 IP를 넣어 **조회수를 마음대로 올릴 수 있었다**(실제 재현함: 임의 IP로 `POST /view` → `counted:true`).

수정:
```ts
// app.ts — 신뢰하는 프록시 홉 수만큼만 헤더를 해석
const hops = Number(process.env.TRUST_PROXY_HOPS ?? (process.env.NODE_ENV === "production" ? 1 : 0));
app.set("trust proxy", Number.isInteger(hops) && hops >= 0 ? hops : 0);

// lib/ip.ts — 헤더를 직접 읽지 않고 Express가 계산한 값 사용
export function getClientIp(req) { return req.ip ?? req.socket?.remoteAddress ?? "unknown"; }
```
- 개발(홉 0): 헤더를 위조해도 무시 → `counted:false`. `TRUST_PROXY_HOPS=1`일 때만 헤더 반영 → `counted:true`(양쪽 모두 실행해 확인).
- 홉 수를 실제보다 크게 잡으면 다시 위조가 가능해지므로, 값은 배포 환경에 맞게만 쓴다고 주석에 명시.

### 2-3. 🔴 취약한 의존성 — Next.js 16.3.0의 치명적 RCE 권고

`pnpm audit --prod`: backend 60건 / frontend 119건(critical 2·7). 요약:

| 패키지 | 문제 | 조치 |
|---|---|---|
| **next 16.3.0** | 이미지 최적화·`next/og`(**우리가 사용 중**)·`use cache`·Server Actions 관련 **RCE/SSRF/DoS 다수** | **16.5.0**으로 업그레이드 + `eslint-config-next`도 같은 버전 |
| multer 2.2.0 | 멀티파트 DoS 4건 | 2.5.0 |
| express / body-parser, proxy-addr | DoS, **IP 스푸핑**(`trust proxy`를 이제 쓰므로 관련) | express 5.3.0 + `body-parser ^2.4.0` override |
| isomorphic-dompurify (→ dompurify <3.5) | **XSS 필터 우회**(SAFE_FOR_TEMPLATES) — 우리 sanitize의 핵심 | 4.9.0 (양쪽) |
| zod <4.6.6 | 큰 컬렉션 검증 시 메모리 소진 | 4.6.7 |
| prisma 도구체인(`@prisma/dev`, `@prisma/config`, mysql2 …) | cross-spawn/fast-uri/effect/deepmerge-ts/mysql2 | `pnpm.overrides`로 **같은 메이저 안에서** 패치 버전 강제 |
| shadcn (CLI) | 프론트 119건의 대부분이 이 CLI의 하위 의존성 | `dependencies` → **devDependencies**로 이동 (빌드 CSS import 용도라 Vercel도 devDeps를 설치하므로 안전) |
| next → postcss → nanoid/source-map-js | 중첩 의존성 | overrides |

**결과**: `pnpm audit --prod --audit-level=high` — frontend **0건**, backend **0건**(남은 건 moderate 5건).

```jsonc
// backend/package.json
"pnpm": { "overrides": {
  "body-parser": "^2.4.0", "cross-spawn": "^7.1.0", "fast-uri": "^3.1.7",
  "effect": "^3.22.1", "deepmerge-ts": "^8.0.0", "mysql2": "^3.22.0"
}}
// frontend/package.json
"pnpm": { "overrides": { "nanoid": "^3.3.18", "source-map-js": "^1.2.2" } }
```

**시행착오**: 처음에 `"effect": ">=3.22.1"`로 썼더니 **effect 4(메이저)** 가 설치되어 Prisma가
`Failed to load config file … Cannot read properties of undefined (reading 'right')`로 깨졌다 → `^3.22.1`로 같은 메이저에 고정해 해결.
**override는 반드시 같은 메이저 범위(`^`)로** 쓰고, 적용 후 `prisma migrate status`·`pnpm build`로 도구가 살아있는지 확인한다.

업그레이드 후 회귀 검증: API/SEO **46건**(인증·XSS sanitize·PATCH 상태 유지·댓글 회원/게스트·게스트 쿠키 좋아요·multer 타입 거부·413·깨진 JSON·관리자 API·삭제 후 404·robots/sitemap/rss/OG) 전부 통과, `next build` 성공.

### 2-4. 게스트 쿠키와 "다른 사이트" 문제

`guestId` 쿠키는 `SameSite=Lax`다. 배포하면 프론트(`*.vercel.app`)와 백엔드(`*.up.railway.app`)가 **서로 다른 사이트**라
Safari/Firefox가 이 쿠키를 막아 **게스트 좋아요가 깨진다.** 코드에는 "Phase 8에서 바꿔야 한다"는 주석만 있었다.
- 근본 해결: 같은 등록 도메인의 서브도메인(`blog.` / `api.`) — 가이드 05.
- 도메인 연결 전 임시: `GUEST_COOKIE_SAMESITE=none` 환경변수로 전환 가능(`none`이면 `Secure` 강제). 기본값은 `lax`(더 안전).
- 로그인 흐름은 영향 없음: Refresh 쿠키는 NextAuth 서버가 백엔드와 서버 간 통신으로 다룬다.

### 2-5. 전역 Rate Limit 100회/15분은 정상 독자도 걸린다

글 목록·좋아요 상태·댓글·조회 기록이 화면마다 API를 부른다. 점검 중 50번 정도 화면을 연 것만으로 429가 났다.
→ 기본 **300회/15분**, `RATE_LIMIT_MAX`로 조정 가능. (로그인·가입·댓글 등 민감 라우트의 별도 제한은 그대로.)
> 알려진 한계: Next 서버가 SSR/ISR 때 백엔드를 호출하면 요청 IP가 호스팅의 소수 IP로 모인다. ISR 캐시(60초~1시간)로 빈도가 낮지만,
> 크롤러가 오래된 글을 대량 요청하면 이론상 한도에 닿을 수 있다. 운영에서 서버 로그에 429가 보이면 `RATE_LIMIT_MAX`를 올린다.

### 2-6. 로그는 stdout으로

운영 컨테이너 디스크는 재배포마다 사라지고 파일은 무한정 커질 수 있다. `NODE_ENV=production`이면 winston의 파일 transport와 ANSI 색상을 끄고 콘솔(stdout)만 쓴다.

---

## 3. CI/CD

### 3-1. `ci.yml` (T098)
- 트리거: `main` push, 모든 PR. 같은 브랜치의 이전 실행은 `concurrency`로 취소.
- `permissions: contents: read` — CI는 저장소를 수정할 일이 없으니 토큰 권한을 최소화.
- **backend**: `prisma generate`(더미 `DATABASE_URL` — 연결하지 않음) → `tsc --noEmit` → `pnpm build`
- **frontend**: `pnpm lint` → `tsc --noEmit` → `pnpm build`(더미 환경변수). 백엔드 서버 없이도 통과해야 하므로 sitemap/rss가 API 실패 시 빈 목록으로 폴백하게 만든 것이 여기서 쓰인다.
- pnpm 버전은 `package.json`의 `packageManager`(10.33.0)를 `pnpm/action-setup`이 읽는다. `--frozen-lockfile`로 lock 불일치 시 실패.
- 로컬에서 같은 명령을 모두 실행해 통과 확인 (`--frozen-lockfile` 포함).

### 3-2. `security-audit.yml` (T099)
- 트리거: 의존성 파일 변경 시 + **매주 월요일 09:00 KST** + 수동. 코드가 안 바뀌어도 새 취약점은 공개되기 때문.
- 운영 의존성 `pnpm audit --prod --audit-level=high`는 **실패 조건**, 개발 의존성 포함 전체 감사는 `continue-on-error`(참고용).
  개발 도구(devDependencies)는 서버에 배포되지 않으므로 배포물 위험과 구분하기 위함.

### 3-3. `dependabot.yml`
백엔드/프론트 주 1회(minor·patch는 한 PR로 묶음), Actions 월 1회.

> ⚠️ **GitHub에서의 첫 실행은 아직 확인하지 못했다**(push 전). 문법/명령은 로컬에서 검증했지만 `pnpm/action-setup`의 `package_json_file` 옵션 등은 실제 실행으로만 확인된다 → 가이드 04.

---

## 4. 스크립트

| 파일 | 용도 |
|---|---|
| `scripts/smoke-test.mjs` | 배포 후 핵심 플로우 35개 항목 점검 (의존성 없음, Node 22). 로컬 35/35 통과 |
| `scripts/admin-create-category.mjs` | 관리자 화면에 카테고리 UI가 없어서 만든 보조 스크립트. 한글 이름은 한글 슬러그 유지, `이름=slug`로 영문 지정 가능 |

---

## 5. 트러블슈팅

| 에러 | 원인 | 해결 |
|---|---|---|
| `Cannot find module '@/lib/validateEnv'` (`node dist/server.js`) | tsc가 경로 별칭을 치환하지 않음 | `tsc-alias` (2-1) |
| `PrismaClientKnownRequestError ECONNREFUSED` (임시 스크립트) | 스크립트에서 `.env`를 로드하지 않음 | 스크립트 첫 줄에 `require("dotenv/config")` |
| `Failed to load config file … reading 'right'` | `effect` override가 메이저 4로 올라감 | `^3.22.1`로 고정 (2-3) |
| `pnpm add next@… ` 7분 소요(백그라운드로 전환) | 실행 중인 `next start`가 `node_modules/next` 파일을 잡고 있어 Windows에서 교체 지연 | 서버를 먼저 종료하고 의존성 변경 |
| 빌드를 다른 환경변수로 돌리자 실행 중이던 서버 화면이 바뀜 | `next build`가 `.next`를 덮어씀 | 검증용 빌드 후에는 정상 환경변수로 다시 빌드 |
| `bash: unexpected EOF while looking for matching '` | 긴 heredoc 안의 따옴표/명령 치환 충돌 | 파일은 Write 도구로 생성 |

---

## 6. 남은 검증 항목 (사용자 작업 → `docs/guides/`)

- [ ] 운영 DB 생성 + `migrate deploy` — 01
- [ ] Railway 배포, `/health` — 02
- [ ] Vercel 배포, `CORS_ORIGIN` 갱신 — 03
- [ ] push 후 Actions 첫 실행 초록 확인, 저장소 보안 설정 — 04
- [ ] 도메인 연결, Safari에서 게스트 좋아요 유지 확인 — 05
- [ ] 운영에서 `scripts/smoke-test.mjs` + 수동 체크리스트 — 06
- [ ] `ANTHROPIC_API_KEY` 설정 후 AI 파이프라인 실행·사용기 발행(T087) — 07
- [ ] 관리자 승격·카테고리·콘텐츠 발행 — 08

## 7. 배운 점

- **"로컬에서 되니까 배포해도 되겠지"는 위험하다.** `pnpm start`는 만들어진 이후 한 번도 실행된 적이 없었다. 배포 준비의 첫 단계는 *운영과 같은 방식으로 실행해 보기*다.
- 프록시 뒤 배포에서는 "클라이언트 IP"를 누가 믿을 수 있게 만드는지가 보안의 일부다. 헤더를 직접 읽지 말고 프레임워크의 신뢰 설정을 거친다.
- `pnpm audit`를 마지막에 한 번 돌리는 것만으로 치명적 권고(그것도 우리가 쓰는 `next/og`)를 잡았다. 감사는 CI에 넣어 **주기적으로** 돌려야 한다.
- 의존성 override는 강력하지만 메이저를 넘기면 도구가 조용히 깨진다. 범위를 좁히고, 적용 후 도구를 실제로 실행해 확인한다.
