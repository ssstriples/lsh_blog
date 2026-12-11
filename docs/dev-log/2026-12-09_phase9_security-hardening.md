# Phase 9: 보안 점검 후속 조치 (T102~T120)

> 관련 태스크: `T102`~`T119` (구현·검증 완료), `T118`(사용자 판단 대기), `T120`(선택·후속)
> 작업일: 2026-12-09
> 결과물 위치:
> - 인증/토큰: `backend/src/lib/{jwt,clientIp,ip}.ts`, `backend/src/services/{authService,refreshTokenService,userAdminService}.ts`, `backend/src/controllers/authController.ts`, `backend/src/middlewares/{authRateLimiter,abuseRateLimiter,rateLimiter,authMiddleware,errorHandler,uploadMiddleware}.ts`, `backend/prisma/schema.prisma`(+마이그레이션 2건)
> - 입력 검증/sanitize: `backend/src/lib/{sanitizeHtml,escapeLike,imageSignature,validateEnv,cors}.ts`, `backend/src/schemas/*`, `backend/src/services/postService.ts`
> - 프론트: `frontend/next.config.ts`, `frontend/src/lib/{sanitizeHtml,renderPostContent,safeRedirect,internalApi,auth,api}.ts`, `frontend/src/app/login/page.tsx`
> - 검증/문서: `scripts/security-test.mjs`, `docs/guides/*`, `docs/04_api_endpoints.md`
> - 점검 결과·목록: [`tasks.md`](../../tasks.md) Phase 9

---

## 1. 목표

2026-12-09에 한 **전체 보안 점검**에서 나온 항목을 우선순위(A→D)대로 구현한다. 회원가입이 열려 있어 *모든 회원(글 작성자)이 신뢰할 수 없는 입력*이라는 점이
위협 모델의 출발점이었다. 점검에서 "코드로 읽어서 의심된 것"은 가능한 한 **실제로 재현·측정한 뒤** 고쳤다(예: Prisma가 `%`를 이스케이프하지 않는다는 가정은 DB로 확인).

## 2. 변경된 패키지

| 패키지 | 변경 | 이유 |
|---|---|---|
| `express-rate-limit` (backend) | 8.6.2 → 8.7.5 | 전이 의존성 `ip-address`(≤10.7.3) moderate 5건 해소 → 10.7.7 (T110) |
| `puppeteer-core` | 프로젝트 의존성 **아님** (검증용 스크래치 폴더에만 설치) | 시스템 Edge로 CSP·로그인 흐름을 브라우저에서 확인하기 위해 |

새 런타임 의존성은 추가하지 않았다. 매직 바이트 검증(`file-type` 대신 직접 구현)·HMAC·timingSafeEqual 모두 Node 내장(`crypto`)이다 — `file-type`은 ESM 전용이라 CommonJS 백엔드에서 동적 import가 필요하고, 우리가 허용하는 형식은 4가지뿐이라 시그니처 비교로 충분하다.

---

## 3. 핵심 설계 결정과 코드

### 3-1. 로그인 Rate Limit — "누구의 IP인가" (T102)

**문제**: 로그인은 브라우저가 아니라 **Next 서버**(`authorize()`)가 백엔드를 호출한다. 백엔드의 `req.ip`는 항상 Next 서버 IP → 5번 실패하면 *전원* 로그인 불가(DoS), 반대로 한 계정에 대한 대입은 막지 못함.

**결정**: 두 서버가 공유하는 비밀값(`INTERNAL_API_SECRET`)을 아는 호출에서만 `X-Client-IP`를 신뢰한다.

```ts
// backend/src/lib/clientIp.ts (요지)
function secretMatches(provided: unknown): boolean {
  const expected = process.env.INTERNAL_API_SECRET;
  if (!expected || typeof provided !== "string") return false;
  const a = Buffer.from(provided), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b); // 길이가 다르면 timingSafeEqual이 던지므로 먼저 비교
}
export function getClientIp(req) {
  if (isInternalRequest(req)) { /* X-Client-IP가 유효한 IP면 그 값 */ }
  return req.ip ?? req.socket?.remoteAddress ?? "unknown";
}
```

**왜 이 방법인가**
- `X-Forwarded-For`를 직접 믿지 않는다는 기존 원칙(Phase 8)을 지키면서도 서버 간 호출에서만 예외를 둘 수 있다. 비밀값을 모르는 클라이언트가 `X-Client-IP`를 보내도 무시된다(테스트로 확인).
- 대안 "브라우저가 로그인 API를 직접 호출"은 NextAuth 구조(세션 JWT에 토큰 보관)를 크게 바꿔야 해서 배제.
- 한도는 **IP(10/15분)** + **계정(이메일, 10/15분)** 2단. IP만 있으면 분산 공격으로 한 계정을 대입할 수 있고, 계정만 있으면 한 곳에서 여러 계정을 찔러볼 수 있다.
- **트레이드오프**: 계정 한도 때문에 공격자가 남의 계정에 일부러 실패를 쌓아 15분간 그 계정의 로그인을 막을 수 있다. 비밀번호 추측 방어를 우선해 수용했다(5회→10회로 완화해 정상 사용자의 오타 여유를 늘림).
- 전역 limiter는 **내부 호출(SSR/ISR)을 건너뛴다**. 사이트 전체 트래픽이 Next 서버 한 IP로 집계돼 300/15분을 쉽게 넘기 때문이다.

프론트는 `lib/internalApi.ts`가 헤더를 만들고 `authorize()`·토큰 갱신·로그아웃·`apiFetch`(서버에서 실행될 때만)에 붙인다. 방문자 IP는 Vercel이 덮어쓰는 `x-vercel-forwarded-for` → `x-real-ip` → `x-forwarded-for` 순으로 읽는다.

### 3-2. 게시글 HTML sanitize (T103)

- 백엔드(저장 시)와 프론트(렌더 시)가 **같은 파일**(`lib/sanitizeHtml.ts`)을 쓴다. 따로 두면 한쪽만 수정되어 어긋난다(실제로 프론트에만 `style`이 허용돼 있었다). `security-test.mjs`가 두 파일의 일치를 검사한다.
- **iframe은 허용 목록 대신 금지**했다: 에디터에 iframe 기능이 없고 AI 프롬프트도 금지하고 있어 "쓰이지 않는 공격면"이었다. 영상 임베드가 필요해지면 hook에서 `src`를 허용 도메인으로 검사하는 방식으로 추가한다.
- `style`은 TipTap이 만드는 `text-align`, 표 `width`/`min-width`만 통과(값도 정규식 검증). 정렬 기능은 유지하면서 `position:fixed` 클릭재킹은 차단.
- 링크는 `target` 유무와 관계없이 http(s)면 `rel="noopener noreferrer"`.

```
입력: <p style="text-align:right; position:fixed; color:red">hi</p>
출력: <p style="text-align: right">hi</p>
```

### 3-3. 리프레시 토큰 — DB 원장 + 회전 + 재사용 감지 (T106)

**문제**: stateless JWT라 로그아웃해도 탈취된 토큰이 7일간 유효, 회전 없음, `deletedAt` 미확인.

```prisma
model RefreshToken {
  id        String    @id        // JWT의 jti
  userId    String
  familyId  String               // 로그인 1회에서 이어지는 체인
  expiresAt DateTime
  revokedAt DateTime?
  rotatedAt DateTime?            // "정상 회전"으로 폐기된 시각 (로그아웃 폐기와 구분)
  ...
}
```

규칙(`services/refreshTokenService.ts`):
1. 로그인 → 새 family 시작. refresh → 기존 토큰 폐기(`revokedAt`+`rotatedAt`) + **같은 family**로 새 토큰 발급.
2. 폐기된 토큰이 다시 오면 **family 전체 폐기** + 401 — 정상 사용자와 탈취자가 같은 토큰을 갖고 있다는 신호.
3. 단, **회전된 지 10초 이내**의 재사용은 동시 요청 경쟁으로 보고 허용(아래 트러블슈팅 ②).
4. 로그아웃/정지 → family(또는 사용자 전체) 폐기. 로그아웃은 `requireAuth` 없이 토큰(쿠키 또는 바디)만으로 동작 — Access Token이 만료된 뒤에도 로그아웃이 되어야 하므로.
5. 정지 계정·탈퇴 계정은 갱신 시 family 폐기 + 401.

NextAuth 쪽은 회전된 새 refreshToken을 JWT에 **교체 저장**하고(`jwt` 콜백), `events.signOut`에서 백엔드 로그아웃을 호출한다. 이 둘 중 하나라도 빠지면 15분 뒤 로그인이 풀리거나 서버 폐기가 안 된다 → 브라우저로 직접 검증(4-3).

### 3-4. 오픈 리다이렉트 (T104)

`router.push(callbackUrl)`에 외부 URL이 들어갈 수 있었다. `safeRedirectPath()`는 `/`로 시작하는 단일 슬래시 경로만 허용하고 `//`, `/\`, 제어문자·역슬래시 포함을 거부한다(브라우저는 `\`를 `/`로 해석, 탭·개행은 무시하기 때문).

### 3-5. 프론트 보안 헤더 + CSP (T105)

`next.config.ts`의 `headers()`로 CSP·X-Frame-Options·nosniff·Referrer-Policy·Permissions-Policy·COOP·HSTS(운영) 적용, `poweredByHeader: false`.

- **`script-src 'unsafe-inline'`을 유지한 이유**: Next가 하이드레이션용 인라인 스크립트를 넣는다. nonce 방식은 모든 페이지를 요청마다 동적 렌더링해야 해서 ISR(캐시된 글 상세)을 포기해야 한다. 대신 `'self'` 외 스크립트 로드를 막고 `frame-src/object-src 'none'`, `frame-ancestors 'none'`으로 sanitize가 뚫렸을 때의 피해(피싱 프레임·클릭재킹)를 줄인다.
- `CSP_REPORT_ONLY=1`로 차단 없이 위반만 기록하는 모드를 남겼다(CSP를 조정할 때 임시 사용).

### 3-6. 나머지 (T107~T117)

| 태스크 | 핵심 |
|---|---|
| T107 | `abuseRateLimiter.ts` — 업로드(계정당 30/시간)·글 생성(20/시간)은 `requireAuth` 뒤에서 **계정 기준**, 조회 기록·검색은 IP 기준. 업로드는 매직 바이트 검증(`imageSignature.ts`, SVG 제외). |
| T108 | 비밀번호 검증 **후** 정지 판단. 더미 해시를 **유효한 60자**로 교체(아래 트러블슈팅 ⑤). 회원가입 409로 이메일 존재가 드러나는 점은 **수용**(가입 폼의 일반적 UX, 로그인 Rate Limit·가입 Rate Limit으로 대량 수집 완화). |
| T109 | `thumbnailUrl`을 `https://res.cloudinary.com/<CLOUD_NAME>/…`로 제한. 기존 데이터는 건드리지 않음. |
| T111 | 태그 30자·태그 slug 충돌(해시 접미사)·slug 길이/예약어·`sortOrder` 범위·없는 `categoryId` 400, 전역 errorHandler가 Prisma `P2025/P2003/P2002`를 404/400/409로 변환, 삭제된 글은 소유권 검증에서 "없는 글"(404). |
| T112 | `escapeLike()` — **먼저 실제 DB로 확인**: `contains: "%"`가 27건 전부에 매치(이스케이프 안 함), `"\\%"`는 0건. 사용자 검색어를 쓰는 `contains` 12곳에 일괄 적용 + 검색 전용 Rate Limit. |
| T113 | `algorithms: ["HS256"]`·`issuer` 고정(발급·검증 모두). |
| T114 | `requireActiveAdmin`을 **관리자 라우터 전체**에 `router.use`로 한 번만 적용(라우트별 반복 시 누락 위험). |
| T115 | `validateEnv.ts` 품질 검증 — 운영은 위반 시 기동 중단, 개발은 경고만. |
| T116 | IP 해시를 HMAC-SHA256으로. 키는 `IP_HASH_SECRET`, 없으면 `JWT_ACCESS_SECRET`에서 용도 라벨로 파생(토큰 서명 키를 그대로 재사용하지 않기 위해). |
| T117 | CORS 거부를 에러 대신 경고 로그 + 헤더 생략. `origin` 없는 요청 허용은 유지 — Next 서버 호출에 필요하고 인증을 우회시키지 않는다(쿠키 엔드포인트는 SameSite=Strict). |

---

## 4. 검증

### 4-1. 자동 점검: `scripts/security-test.mjs`
백엔드 58개 + 프론트 헤더 10개 = **68개**, 전부 통과. 로컬 백엔드(포트 4102)에 대해 `INTERNAL_API_SECRET`을 넣고 실행했다.
```bash
SEC_API_URL=http://localhost:4102 SEC_WEB_URL=http://localhost:3001 \
SEC_INTERNAL_SECRET='<백엔드와 같은 값>' node scripts/security-test.mjs
# 운영: 읽기 전용(보안 헤더·CORS·코드 일치만)
SEC_API_URL=https://api.example.com SEC_WEB_URL=https://blog.example.com SEC_READONLY=1 node scripts/security-test.mjs
```

### 4-2. DB 상태가 필요한 항목 9건 (일회성 스크립트로 직접 확인)
정지 계정+틀린 비밀번호→401(정지 비노출) / 정지+올바른 비밀번호→403 / 정지 계정의 기존 refresh→401 / 탈퇴 계정 로그인·refresh→401 / ADMIN 승격 후 대시보드 200 → **DB에서 강등하면 토큰이 살아있어도 403** / 관리자가 회원 정지 → 그 회원의 refresh 즉시 401.

### 4-3. 브라우저(Edge, `next build && next start` 프로덕션 빌드) 17건 중 16 통과 + 1건은 테스트 가정 오류
- 홈·가입·로그인·검색·글 상세·**글쓰기 에디터** 모두 CSP 위반 0건, JS 에러 0건. 사이트를 iframe으로 불러오면 차단됨.
- 오픈 리다이렉트: `https://evil…`, `//evil…`, `/\evil…` 모두 사이트 내부에 머묾, `/my/posts`는 정상 이동.
- **토큰 회전(NextAuth 연동)**: Node `--require`로 `Date.now()`를 +16분/+32분 앞당겨 Access Token 만료를 재현 → 두 번 연속 `/my/posts`가 로그인 유지(자동 갱신) / DB `total 4→5→6`, `rotated 1→2`, **활성 토큰은 항상 1개** — 회전된 새 토큰이 세션에 저장되고 있다는 증거(저장이 안 됐다면 두 번째 갱신이 재사용으로 실패).
- 로그아웃 → 백엔드의 활성 토큰 0개, 이후 `/my/posts` → 로그인 화면.
- 실패 1건: "family가 1개여야 한다"는 단정. 한 계정으로 로그인을 4번 해서(리다이렉트 테스트 3 + 1) family가 4개인 것이 정상 → **제품 문제 아님**.

### 4-4. 환경변수 검증
운영+약한/중복 시크릿+`CORS_ORIGIN=*`+`INTERNAL_API_SECRET` 없음 → 8개 문제 출력 후 종료 / 운영+정상 값 → 통과 / 개발+`INTERNAL_API_SECRET` 없음 → 경고만 하고 기동.

`npx tsc -p tsconfig.json --noEmit`(backend)·`pnpm exec tsc --noEmit`·`pnpm lint`(frontend)·`next build` 통과. `pnpm audit --prod` backend/frontend 0건.

### 4-5. 하지 않은 것 (정직하게)
- 실제 Cloudinary로의 **정상 업로드**는 호출하지 않았다(외부 계정 사용량·저장). 위조 파일 거부와 인증만 확인.
- Vercel/Railway **실배포 환경**에서의 `x-vercel-forwarded-for` 동작은 확인하지 못했다. 로컬에서는 `x-real-ip` 헤더를 흉내 내 같은 경로(Next → `X-Client-IP`)를 검증했다. 배포 후 `security-test.mjs`와 가이드 08의 체크리스트로 재확인한다.
- 일일 업로드 총량 상한, 기존 게시글 일괄 재 sanitize(T120), `pg_trgm` 전환은 미구현.

---

## 5. 트러블슈팅 (에러 → 원인 → 해결)

**① `error TS2304: Cannot find name 'Element'`** (백엔드 `sanitizeHtml.ts`)
- 원인: DOMPurify hook 콜백의 파라미터에 DOM 타입(`Element`)을 썼는데 백엔드 tsconfig에는 DOM lib가 없다.
- 해결: hook이 쓰는 메서드만 구조적으로 선언한 `HookNode` 인터페이스를 만들고 `addHook(..., fn as never)`. 프론트와 같은 파일을 쓰기 위해 DOM 타입 없이도 컴파일되게 한 것.

**② 회전 직후 동시 요청이 "탈취"로 오판될 수 있음 → 그런데 유예가 로그아웃에도 적용되는 허점**
- 1차 설계: "폐기 후 10초 이내 재사용은 허용". 그런데 로그아웃도 `revokedAt`을 채우므로 *로그아웃 직후 10초 안에는 갱신이 가능*했다.
- 해결: `rotatedAt` 컬럼을 추가해(마이그레이션 2) **회전으로 폐기된 토큰에만** 유예를 적용. 보안 테스트 "로그아웃한 refreshToken은 즉시 거부"가 이 케이스를 잡는다.

**③ 관리자 라우트의 `requireAuth, requireAdmin`이 통째로 사라짐** (내 수정 실수)
- 라우터 전체에 `router.use(requireAuth, requireAdmin, requireActiveAdmin)`을 넣은 뒤, 라우트마다 붙어 있던 `requireAuth, requireAdmin, `을 문자열 전체 치환으로 지웠더니 **`router.use` 줄과 import까지 같이 지워졌다**. `tsc`는 import가 `requireActiveAdmin` 하나만 남아 통과했지만, 출력한 파일을 눈으로 확인해서 발견 → 복구. 교훈: 전체 치환 후에는 반드시 결과 파일을 확인하고, 인가 변경은 "일반 회원 403/비로그인 401" 테스트(스크립트에 포함)로 못 박는다.

**④ 브라우저 로그인이 429로 계속 실패 (테스트가 만든 문제)**
- 원인: `security-test.mjs`의 "비밀값 없는 헤더 위조" 단계가 이 PC의 **실제 IP**(`::1`) 한도를 일부러 소진시킨다. 이후 브라우저 로그인이 같은 버킷을 써 429(한도가 의도대로 동작한 것).
- 해결: 브라우저 테스트에서 프록시가 붙여주는 `x-real-ip`를 요청마다 다르게 넣어 실제 배포 경로를 재현(덤으로 Next → `X-Client-IP` 전달 경로 검증). 스크립트 헤더에 "실행 후 15분간 이 PC의 로그인이 막힐 수 있다"는 주의와 `SEC_SKIP_SPOOF=1`을 추가. 처음에 건너뛰기를 `return`으로 썼다가 뒤의 계정 한도 점검까지 건너뛰는 것을 발견해 `if`로 수정.

**⑤ "타이밍 방어용 더미 해시"가 방어가 아니었음**
- 원인: 기존 `$2b$12$invalidsalt…`는 60자가 아니라서 bcryptjs가 계산 없이 즉시 `false`를 반환 → 없는 이메일이 훨씬 빨리 응답.
- 해결: 실제로 생성한 cost 12 해시를 상수로 사용. 측정: 없는 이메일 로그인 **약 440ms**(≥50ms로 테스트 고정).

**⑥ Windows에서 `Cannot find module '/c/Users/...'`** (`NODE_OPTIONS=--require`)
- 원인: Git Bash 경로(`/c/…`)는 Windows용 Node가 해석하지 못한다. → `C:/…` 형식으로 지정.

**⑦ 파일에 CRLF/LF가 섞여 있어 문자열 치환이 조용히 실패**
- 일부 소스는 CRLF라 여러 줄 `replace`가 매치되지 않았다(`tsc`가 "이름을 찾을 수 없음"으로 알려줌). CRLF 여부를 감지해 LF로 치환한 뒤 되돌리는 작은 헬퍼로 해결.

---

## 6. 남은 검증 항목

- [ ] 운영 환경에서 백엔드·프론트에 **같은 `INTERNAL_API_SECRET`** 설정 후 `security-test.mjs`(전체는 스테이징, 운영은 `SEC_READONLY=1`) 통과 확인
- [ ] 운영 DB `prisma migrate deploy`(`refresh_tokens`) 적용, 배포 직후 기존 사용자는 1회 재로그인 안내
- [ ] Vercel에서 실제로 방문자 IP별 로그인 한도가 분리되는지 확인(다른 네트워크 2곳에서 같은 계정 대신 서로 다른 오입력)
- [ ] CSP를 프로덕션에서 `CSP_REPORT_ONLY=1`로 먼저 켜 보고 콘솔 위반이 없는지 한 번 더 확인한 뒤 차단 모드로
- [ ] (T118) 세션 출력에 노출된 시크릿 교체 여부 결정 — `.env` 접근 차단이 Bash grep에는 적용되지 않았다
- [ ] (T120) 기존 게시글 DB 원문 재 sanitize 스크립트(선택)

## 7. 배운 점

1. **"설정이 있다"와 "동작한다"는 다르다.** 더미 해시는 길이 하나 때문에, Rate Limit은 "누구의 IP인가" 때문에 존재만 하고 효과가 없었다. 방어 코드는 *측정*(응답 시간, 429 발생 여부)으로 확인해야 한다.
2. **공유 규칙은 한 곳에서.** 백엔드/프론트 sanitize가 따로 있어서 한쪽에만 `style`이 허용돼 있었다. 같은 파일 + 일치 검사 테스트로 어긋남을 막았다.
3. **토큰 회전은 클라이언트까지 끝나야 의미가 있다.** 서버만 회전하고 NextAuth가 새 토큰을 저장하지 않으면 15분 뒤 전원이 로그아웃된다. 서버 시간을 앞당겨 재현하는 방법이 가장 확실했다.
4. **가정은 확인하고 고친다.** Prisma가 `%`를 이스케이프하는지는 읽기 전용 count 쿼리 한 번으로 확인했다(전부 매치 → 이스케이프 안 함).
5. **보안 점검 중에도 자기 도구가 사고를 낼 수 있다.** 시크릿 패턴을 찾는 grep이 `.env`를 출력했다. 검색 범위를 `git ls-files` 기준으로 제한하는 습관이 필요하다(T118).
