# 09. 운영 가이드 & 로드맵 (운영 루틴 · 모니터링 · 보안 · 다음에 할 일 · JS 개발 도구)

> 배포가 끝난 뒤 "이 블로그를 어떻게 굴리고, 무엇을 더 만들면 좋은가"를 한 문서에 모았습니다.
> 현재 코드 상태를 직접 확인하고 쓴 **실제 빈틈**이 [§6 로드맵](#6-다음에-할-일-로드맵)에 우선순위와 함께 있습니다.
> 앞쪽(§1~§5)은 매일/매주 참고하는 운영 문서, 뒤쪽(§6~§8)은 개선·도구 선택 문서입니다.

## 목차

1. [운영 루틴 (매일/매주/매월/분기)](#1-운영-루틴)
2. [모니터링 & 알림](#2-모니터링--알림)
3. [보안 운영](#3-보안-운영)
4. [데이터·DB 운영](#4-데이터db-운영)
5. [장애 대응 런북](#5-장애-대응-런북)
6. [다음에 할 일 (로드맵)](#6-다음에-할-일-로드맵)
7. [JS 개발자 관점: 있으면 좋은 도구](#7-js-개발자-관점-있으면-좋은-도구)
8. [콘텐츠 운영 & 성장, 법적 고지](#8-콘텐츠-운영--성장-법적-고지)

---

## 1. 운영 루틴

### 매일 (5분)
- [ ] 업타임 알림 확인 (설정 전이면 [§2](#2-모니터링--알림) 먼저)
- [ ] `/admin` 대시보드: 어제 조회수가 평소와 크게 다르지 않은지 (급감 = 장애/색인 문제, 급증 = 유입 또는 봇)
- [ ] `/admin/comments`: 스팸·악성 댓글 삭제

### 매주 (30분)
- [ ] Dependabot PR 확인 → **CI가 초록이면 머지** (minor/patch는 묶음 PR). 머지 후 배포 자동 진행 → 홈·글 상세 눈으로 확인
- [ ] Actions 탭에서 Security Audit 결과 (월요일 실행) — 실패 시 [04번 가이드](./04-github-actions-first-run.md)의 `overrides` 방식
- [ ] Railway/Vercel 로그에서 `error`·`429`·`5xx` 검색
- [ ] Search Console: 색인 오류, 상위 검색어 (§8)
- [ ] 글 1~2편 발행 (꾸준함이 SEO의 절반)

### 매월
- [ ] **비용 확인**: Railway(Usage), Vercel(Usage), Cloudinary(저장/대역폭), Anthropic(Spend), 도메인 갱신일
- [ ] 백업 복구 연습 1회 ([§4](#4-데이터db-운영) — 복구해 본 적 없는 백업은 백업이 아님)
- [ ] `pnpm outdated`로 Dependabot이 못 올리는 메이저 업데이트 점검 (Next, Prisma, Zod, TipTap)
- [ ] PageSpeed Insights로 홈·글 상세 재측정 (모바일 90+ 유지)
- [ ] 관리자 → 회원 목록: 이상 가입 패턴(같은 시간대 대량 가입) 확인

### 분기
- [ ] 비밀키 교체 필요 여부 검토 ([§3](#3-보안-운영)), 계정 2FA/복구코드 재확인
- [ ] 접근성 수동 점검 (키보드·스크린리더) — 자동 도구가 못 보는 부분
- [ ] 이 문서의 로드맵(§6) 재우선순위화, 안 쓰는 기능/의존성 정리

---

## 2. 모니터링 & 알림

지금은 **장애가 나도 사용자가 알려주기 전엔 모릅니다.** 아래 순서로 늘리세요 (앞에 있을수록 가성비 좋음).

| 우선순위 | 무엇 | 도구 (무료 구간 있음) | 설정 방법 |
|---|---|---|---|
| P0 | **업타임 알림** | UptimeRobot, Better Stack, Uptime Kuma(셀프) | `https://api…/health`(DB 연결까지 확인)와 홈 `https://blog…/`를 5분 간격 체크 → 메일/슬랙/텔레그램 알림 |
| P0 | **검색 노출/색인** | Google Search Console, 네이버 서치어드바이저 | [05번 6단계](./05-custom-domain-https.md) |
| P1 | **에러 추적** | **Sentry** (Next.js·Express 둘 다 SDK) | 프론트 `@sentry/nextjs`, 백엔드 `@sentry/node` + Express 5 에러 핸들러 연결. 개인정보(이메일·토큰) 마스킹 필수 (`beforeSend`) |
| P1 | **방문 분석** | Vercel Web Analytics / Speed Insights, Plausible, Umami(셀프), GA4 | 쿠키 없는 도구(Plausible/Umami/Vercel)를 쓰면 쿠키 동의 부담이 줄어듦 (§8) |
| P2 | **로그 검색** | Railway 로그(기본), Better Stack Logs·Axiom | 현재 winston은 운영에서 stdout 텍스트. 검색/알림이 필요해지면 JSON 로그(`format.json()`)로 바꾸고 외부로 전송 |
| P2 | **실사용자 성능(RUM)** | Vercel Speed Insights, web-vitals 라이브러리 | LCP/CLS/INP 실제 분포 확인 (로컬 Lighthouse와 다름) |
| P3 | **트레이싱/메트릭** | OpenTelemetry + Grafana Cloud | 트래픽이 커지고 병목 분석이 필요할 때 |

### 꼭 걸어둘 알림 조건
- `/health` 2회 연속 실패 (DB 연결 끊김 포함)
- 5xx 비율 급증 (Sentry 알림 규칙)
- 로그인 실패 급증 — 코드에 이미 로그인 성공/실패 **보안 로그**를 남기고 있으므로, 로그 검색 도구가 생기면 `로그인 실패` 키워드 알림 추가
- 월 비용이 예상의 2배 (Railway·Anthropic·Cloudinary 각각 한도/알림)

---

## 3. 보안 운영

### 이미 되어 있는 것
Helmet(API), CORS 화이트리스트, 전역/로그인/가입/댓글/좋아요/AI Rate Limit, bcrypt, 이메일 열거·타이밍 공격 방지, XSS sanitize(서버+클라이언트 2중), 소유권/관리자 검증, 정지 계정의 남은 토큰 차단(`requireActiveUser`), IP 위조 차단(`trust proxy`), `pnpm audit` 주간 자동화.

### 운영 중 해야 할 것
| 항목 | 방법 |
|---|---|
| 계정 보안 | GitHub·Railway·Vercel·Cloudinary·Anthropic·도메인 등록처 **전부 2FA**(가능하면 passkey/앱 OTP). 복구 코드 오프라인 보관 |
| 비밀 관리 | 비밀번호 관리자(1Password/Bitwarden)에 운영 키 저장. `.env`는 커밋 금지(이미 `.gitignore`). GitHub **Secret scanning + Push protection** 켜기 |
| 키 유출 시 | 즉시 **폐기/재발급 → 새 값 배포 → 이전 값 무효 확인**. JWT 시크릿 교체 시 모든 로그인 세션이 끊김(정상). Cloudinary/Anthropic 키는 대시보드에서 revoke |
| 키 정기 교체 | JWT·`AUTH_SECRET`은 분기~반기 1회 또는 의심 시. Anthropic/Cloudinary 키는 팀원 변경·노트북 분실 시 |
| 최소 권한 | 관리자 계정은 본인만. 테스트용 계정은 일반 회원으로. Railway/Vercel에 다른 사람을 초대할 때 역할 최소화 |
| 의존성 | Dependabot 머지 습관 + 월 1회 메이저 업데이트 점검. 치명적 권고(`critical`)는 즉시 대응 |

### 알려진 보안 빈틈 (로드맵 후보)
코드를 확인해서 찾은 **실제 한계**입니다.

1. **Refresh Token 서버 측 폐기 불가** — 현재는 상태 없는 JWT라 로그아웃은 쿠키만 지웁니다. 쿠키가 유출되면 만료(7일)까지 유효. → *DB에 refresh 토큰 해시 저장 + 회전(rotation) + 로그아웃 시 폐기* (P1)
2. **프론트에 보안 헤더 없음** — `next.config.ts`에 `headers()` 설정이 없습니다(API는 Helmet 적용). → HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, **CSP**(점진 도입: Report-Only → 강제) (P1). CSP는 JSON-LD 인라인 스크립트와 Shiki/Tiptap 스타일 때문에 nonce 설계가 필요
3. **Rate Limit 저장소가 메모리** — 서버가 재시작되면 초기화되고, 인스턴스를 2대로 늘리면 한도가 각자 계산됩니다. → Redis(Upstash 등) 저장소(`rate-limit-redis`) (P2, 스케일 아웃 전)
4. **댓글 스팸 방어가 IP Rate Limit뿐** — 봇이 늘면 → honeypot 필드, Cloudflare Turnstile(무료, 프라이버시 친화), 링크 포함 댓글 보류 (P2)
5. **비밀번호 재설정/이메일 인증 없음** (§6) — 계정 복구 수단이 없고, 가짜 이메일 가입도 가능 (P1)
6. **감사 로그(관리자 행위 기록) 부족** — 정지/강제 삭제는 보안 로그가 있으나 영구 보관/조회 UI는 없음 (P3)

---

## 4. 데이터·DB 운영

### 백업 (가장 먼저 확인)
- Prisma Postgres의 **자동 백업/보존 기간·복구 방법**을 콘솔에서 확인하세요(플랜마다 다름). 없거나 짧다면 직접 덤프:

```bash
# 주 1회 이상 (로컬 PC 또는 GitHub Actions schedule + 암호화된 아티팩트/스토리지)
pg_dump "$DATABASE_URL" --format=custom --file="lsh_blog_$(date +%F).dump"
# 복구 연습(빈 DB에): pg_restore --no-owner --dbname="$NEW_DATABASE_URL" lsh_blog_YYYY-MM-DD.dump
```
- 덤프 파일에는 **회원 이메일·해시**가 있으므로 암호화/접근 제한된 곳에만 보관.
- Cloudinary 이미지는 DB 백업에 포함되지 않습니다 → 원본을 따로 보관(원고 작성 폴더)하거나 Cloudinary 백업 옵션 확인.

### 마이그레이션 안전 수칙
1. 로컬에서 `prisma migrate dev` → 마이그레이션 SQL **읽어보기**(DROP/데이터 손실 여부)
2. 운영은 항상 `migrate deploy` (Railway Pre-deploy)
3. **컬럼 삭제/이름 변경은 2단계로**: ① 코드가 새 구조를 지원하도록 먼저 배포 → ② 다음 배포에서 옛 컬럼 제거 (expand → contract). 배포 중 옛 코드와 새 스키마가 잠깐 공존하기 때문
4. 위험한 마이그레이션 전에는 직전 백업을 받아 둔다

### 커질수록 필요해지는 정리 작업
| 대상 | 문제 | 대응 |
|---|---|---|
| `post_views` | **IP 해시 1행씩 영구 누적** (정리 코드 없음). 대시보드 14일 추이에 필요한 건 최근 데이터뿐 | 90일 지난 행 삭제하는 주기 작업(Railway Cron/GitHub Actions). 단, 중복 방지 유니크 제약이 풀려 같은 IP가 다시 +1 가능 — 허용 가능한 트레이드오프인지 결정. 장기 통계가 필요하면 일별 집계 테이블로 롤업 |
| 소프트 삭제된 글/댓글 | 계속 남음(복구 가능성) | 분기마다 N개월 지난 것 영구 삭제 정책 결정 |
| Cloudinary 고아 이미지 | 글에서 지우거나 업로드만 하고 저장 안 한 이미지가 남음 | 월 1회 "DB에 없는 URL" 목록화 후 삭제 스크립트 (또는 업로드 시 폴더/태그 규칙) |
| 인덱스 | 글/댓글이 수천 건이 되면 검색(`ILIKE '%…%'`)이 느려짐 | §6의 검색 개선(`pg_trgm` GIN 인덱스) |

### 환경 분리 (권장)
`운영` / `개발` DB를 분리한 상태 유지 + 필요하면 **스테이징**(Vercel Preview + Railway 별도 환경 + 별도 DB)을 만들어 마이그레이션·업그레이드를 먼저 시험.
로컬 개발은 Docker Compose Postgres를 쓰면 클라우드 DB를 건드릴 일이 줄어듭니다(§7).

---

## 5. 장애 대응 런북

| 증상 | 1차 확인 | 조치 |
|---|---|---|
| **사이트 전체가 안 열림** | Vercel 상태/배포 목록, 도메인 DNS 만료 여부 | 직전 정상 배포로 **Instant Rollback**(Vercel Deployments → Promote). 도메인 만료면 갱신 |
| **글 목록·로그인이 에러** (프론트는 열림) | `https://api…/health`, Railway 로그 | `db: disconnected` → DB 상태/`DATABASE_URL`. 프로세스 크래시 → 로그 마지막 에러 확인 후 이전 배포로 롤백(Railway Deployments → Redeploy 이전) |
| 방금 배포 후 에러 폭증 | 최근 배포 diff, Sentry | 즉시 롤백 → 원인은 로컬에서 재현 |
| 브라우저 콘솔 **CORS 에러** | Railway `CORS_ORIGIN` | 프로토콜/www/끝 `/` 일치 확인 → 재배포 |
| **모든 사용자에게 429** | 로그의 요청 IP가 전부 같은지 | `TRUST_PROXY_HOPS=1` 확인, 일시적으로 `RATE_LIMIT_MAX` 상향 |
| 로그인이 갑자기 전원 실패 | `JWT_*`/`AUTH_SECRET` 최근 변경 여부 | 값이 다르면 복원. (의도한 교체라면 재로그인 안내) |
| 스팸 댓글 폭주 | `/admin/comments` | 즉시 삭제 → 반복되면 해당 IP 대역은 Railway/Cloudflare에서 차단, Turnstile 도입(§3) |
| 잘못된 글을 발행/민감정보 노출 | — | `/admin/posts`에서 **비공개 전환**(즉시, 상세는 서버 액션으로 재검증) → 이미 검색엔진에 노출됐다면 Search Console "URL 삭제" 요청, 노출된 비밀은 **폐기/재발급** |
| **비밀키 유출 의심** | GitHub Secret scanning 알림, 이상 사용량 | §3 "키 유출 시" 순서. Anthropic/Cloudinary는 사용 내역 확인 |
| 배포 마이그레이션 실패 | Railway Pre-deploy 로그 | 서비스는 이전 버전 유지됨. 마이그레이션 SQL 수정 후 재배포. 부분 적용되었으면 백업 기준으로 판단 |
| Cloudinary/Anthropic 한도 초과 | 각 대시보드 | 업로드 실패는 사용자에게 메시지 노출됨 → 한도 상향/정리. AI는 Spend limit 때문에 막힌 것이므로 한도 조정 |
| sitemap/rss가 비었거나 옛 주소 | `NEXT_PUBLIC_SITE_URL`, 빌드 시점 백엔드 상태 | 값 수정 → **캐시 없이 Redeploy** (최대 1시간 후 자동 갱신도 됨) |

> 장애가 끝나면 **5줄 사후 기록**(무엇이/언제/원인/조치/재발방지)을 `docs/dev-log/`에 남기세요. 블로그 소재로도 훌륭합니다.

---

## 6. 다음에 할 일 (로드맵)

난이도: 🟢 반나절 이내 / 🟡 1~2일 / 🔴 3일+. 우선순위 P0(오픈 직후) → P3(여유 있을 때).

### P0 — 오픈 직후 반드시
| 항목 | 이유 | 난이도 |
|---|---|---|
| **개인정보처리방침 + 이용약관 페이지** (`/privacy`, `/terms`) | 이메일·IP 해시·쿠키를 수집합니다. 한국에서는 이메일 수집 시 방침 공개가 사실상 필수 (§8) | 🟢 |
| **업타임 모니터링 + Sentry** | 장애를 내가 먼저 알기 ([§2](#2-모니터링--알림)) | 🟢 |
| **DB 백업 확인/복구 연습** | [§4](#4-데이터db-운영) | 🟢 |
| **자동 테스트 최소 세트** | 현재 **자동 테스트가 하나도 없습니다**(백엔드 `test` 스크립트는 `Error: no test specified`). 지금까지 쓴 임시 검증 스크립트(API 46건, 스모크 35건, 반응형·axe 72회)를 저장소 테스트로 승격 ([§7-1](#7-1-테스트--가장-큰-빈틈)) | 🟡 |

### P1 — 첫 한두 달
| 항목 | 설명 | 난이도 |
|---|---|---|
| **비밀번호 재설정 + 이메일 인증** | 메일 발송 수단(Resend/Postmark/SES)이 아직 없음 → 계정 복구 불가. 토큰은 해시 저장, 1회용, 짧은 만료. 가입 후 이메일 인증 전엔 글쓰기 제한 옵션 | 🟡 |
| **회원 탈퇴 / 내 정보 수정** | 현재 회원 쪽 API는 로그인/가입/내 글뿐. 닉네임 변경, 비밀번호 변경, 탈퇴(작성글 처리 정책 포함) — 개인정보 보호법상 탈퇴 수단 필요 | 🟡 |
| **Refresh Token 회전/폐기** | [§3-1](#알려진-보안-빈틈-로드맵-후보) | 🟡 |
| **프론트 보안 헤더 + CSP(Report-Only부터)** | [§3-2](#알려진-보안-빈틈-로드맵-후보) | 🟡 |
| **관리자 카테고리 관리 화면** | 지금은 `scripts/admin-create-category.mjs`로만 가능. 이름 변경/삭제/순서 UI | 🟢 |
| **소셜 로그인(GitHub/Google)** | DB에 `provider/providerId` 컬럼은 이미 있음. NextAuth 프로바이더 추가 + 백엔드 계정 연결 로직. 개발자 블로그라면 GitHub 로그인이 자연스러움 | 🟡 |
| **댓글 알림** | 내 글/내 댓글에 답글이 달리면 이메일(위 메일 인프라 재사용) | 🟡 |
| **마크다운 가져오기** | `content/posts/*.md`를 에디터에 붙여넣으면 서식이 일부만 반영됨. `marked`/`remark`로 HTML 변환해 에디터에 주입하는 "마크다운 가져오기" 버튼 | 🟡 |

### P2 — 사용자가 늘면
| 항목 | 설명 | 난이도 |
|---|---|---|
| **검색 개선** | 지금은 `ILIKE '%…%'`. Postgres `pg_trgm` GIN 인덱스로 부분일치 가속, 또는 한국어 형태소가 필요하면 Meilisearch/Typesense | 🟡~🔴 |
| **시리즈(연재) 기능** | 이 블로그 자체가 14편 시리즈. `Series` 모델 + 이전/다음 글 네비게이션 | 🟡 |
| **관련 글 추천** | 같은 태그/카테고리 기반 3개 | 🟢 |
| **좋아요/조회 집계 고도화** | 조회수 일별 집계 테이블, 인기글 기간 필터(주/월) | 🟡 |
| **Rate Limit Redis 저장소** | [§3-3](#알려진-보안-빈틈-로드맵-후보) | 🟡 |
| **Turnstile/honeypot** | [§3-4](#알려진-보안-빈틈-로드맵-후보) | 🟢 |
| **이미지 최적화 파이프라인** | 업로드 시 리사이즈/WebP, 본문 이미지에 `loading="lazy"`·width/height(레이아웃 시프트 방지), 고아 이미지 정리 | 🟡 |
| **임시저장 서버 동기화** | 지금은 브라우저 localStorage — 다른 기기에서는 안 보임. 서버에 초안 저장 | 🟡 |
| **관리자 표 모바일 카드 레이아웃** | 현재는 표가 가로 스크롤 | 🟢 |
| **이메일 구독(뉴스레터)** | 12편 파이프라인 예시로 쓴 기능. RSS를 쓰지 않는 독자용 | 🔴 |

### P3 — 아이디어
OG 이미지 디자인 다듬기(카테고리별 색), 글 공유 버튼, 읽는 시간/진행바, 코드블록 복사 버튼, 다국어(i18n), 다크모드 코드 테마 선택, PWA/오프라인 읽기, 코멘트 반응(이모지), 관리자 감사 로그 화면, 통계 확장(유입 경로·검색어), 에디터 슬래시 명령/마크다운 단축키, AI 기능 확장(요약 자동 생성·태그 추천·맞춤법 검사 — 기존 `aiService` 재사용).

---

## 7. JS 개발자 관점: 있으면 좋은 도구

> 현재 스택: Next.js 16 / React 19 / Tailwind / shadcn · Express 5 / Prisma 7 / Zod 4 · pnpm(백엔드·프론트 각각 별도 lock) · GitHub Actions.
> **"지금 없는 것"**을 기준으로 고른 목록입니다. 한 번에 다 넣지 말고 아래 도입 순서를 따르세요.

### 7-1. 테스트 — 가장 큰 빈틈
| 종류 | 도구 | 이 프로젝트에서 할 일 |
|---|---|---|
| 단위/통합(백엔드) | **Vitest** + **Supertest** | `createApp()`을 그대로 import해 서버 없이 라우트 테스트. 지금까지의 `smoke.js` 46건(인증·XSS sanitize·소유권·게스트 쿠키·업로드 거부·413)이 그대로 테스트 케이스가 됨. 테스트 전용 DB(Docker Postgres 또는 Prisma 브랜치 DB) 필요 |
| 컴포넌트(프론트) | Vitest + **React Testing Library**, **MSW**(API 모킹) | `CommentForm`, `PostEditor` 자동저장, `Pagination` 같은 로직 있는 컴포넌트 위주 |
| **E2E** | **Playwright** (+ `@axe-core/playwright`) | 이번에 임시로 만든 puppeteer 반응형·axe 점검(72회), 로그인→글쓰기→발행→댓글 플로우를 정식 테스트로. 스크린샷/트레이스 제공, CI에서 실행 가능 |
| 성능 회귀 | **Lighthouse CI**(`@lhci/cli`) | PR마다 점수가 90 아래로 떨어지면 실패 |
| 부하 | **k6** 또는 `autocannon` | 배포 전 `/api/posts`, 검색, 상세에 부하를 줘 Rate Limit·DB 커넥션 한계 확인 |
| 시각 회귀(선택) | Playwright 스냅샷, Chromatic | UI가 안정된 뒤 |

### 7-2. 코드 품질 & 개발 경험(DX)
| 도구 | 목적 / 현재 상태 |
|---|---|
| **백엔드 ESLint + Prettier** | 백엔드 `lint`는 `echo`만 있고 Prettier도 프론트에만 있음 → `typescript-eslint` flat config, 프론트와 설정 통일 |
| **husky + lint-staged** | 커밋 전에 변경 파일만 lint/format (CI 전에 걸러냄) |
| **commitlint**(선택) + Conventional Commits | 변경 이력 정리, 자동 릴리스 노트 가능 |
| **knip** | 쓰지 않는 파일/export/의존성 탐지 (배포 번들·취약점 표면 축소) |
| **pnpm workspace 통합**(루트 `pnpm-workspace.yaml`) | 지금은 `frontend/`·`backend/`가 각자 lock — 한 번에 설치·스크립트 실행, 공통 설정 공유. 필요하면 **Turborepo**로 캐시/병렬 빌드 |
| **공유 타입/스키마 패키지** | Zod 스키마와 응답 타입이 프론트 `types/*.ts`와 백엔드 `schemas/*.ts`에 **중복**되어 있음 → `packages/shared`에 두고 양쪽 import (API 변경 시 컴파일 에러로 감지) |
| **OpenAPI 자동 생성** | `docs/04_api_endpoints.md`는 수동 관리 → Zod 스키마에서 생성(`zod-openapi`/`@asteasolutions/zod-to-openapi`) + Swagger UI/Scalar. 문서와 코드 불일치 방지 |
| **환경변수 타입 안전화** | `@t3-oss/env-nextjs`(프론트), Zod로 `validateEnv`를 타입이 있는 `env` 객체로 (오타 즉시 감지) |
| **Docker Compose (로컬 Postgres)** | 클라우드 DB 없이 개발/테스트, 시드 스크립트(`prisma db seed`)로 샘플 데이터 — ⚠️ 이 PC에는 Docker가 설치되어 있지 않음 |
| `.nvmrc` / **Volta** | Node 22 고정(`engines`는 이미 명시) — 팀원·CI·로컬 버전 일치 |
| VS Code 설정 | `.vscode/launch.json`(백엔드 디버깅), 권장 확장(이미 있음), tasks |
| **Storybook**(선택) | shadcn 컴포넌트가 늘면 UI 카탈로그 + 접근성 애드온 |
| `@next/bundle-analyzer`, `size-limit` | 번들 크기 감시 (Lighthouse의 `unused-javascript` 개선 근거 찾기) |

### 7-3. 운영·디버깅 도구 (CLI/GUI)
| 도구 | 쓰임 |
|---|---|
| **Prisma Studio** (`pnpm exec prisma studio`) | 운영 데이터 임시 조회/수정 (운영 DB URL은 명령에만 인라인으로) |
| TablePlus / DBeaver / pgAdmin | 쿼리·실행 계획(`EXPLAIN ANALYZE`) 확인 |
| **Railway CLI**, **Vercel CLI**, **gh CLI** | 터미널에서 로그 tail(`railway logs`, `vercel logs`), 환경변수 관리, 롤백, PR/Actions 확인 |
| **Bruno** / Postman / HTTPie | API 수동 호출 컬렉션 — Bruno는 파일 기반이라 Git에 커밋 가능 |
| `ngrok` / `cloudflared tunnel` | 로컬 서버를 외부 공개해 모바일 실기기·웹훅 테스트 |
| **dotenvx**, direnv, 1Password CLI(`op run`) | `.env`를 평문 파일 대신 암호화/주입 방식으로 관리 |
| Chrome DevTools Performance·Lighthouse, React DevTools Profiler | 렌더링 병목 분석 |
| `why-did-you-render`(개발용) | 불필요한 리렌더 추적 (React Compiler 사용 중이라 필요할 때만) |

### 7-4. 관측 & 보안 자동화 (JS/Node)
| 도구 | 쓰임 |
|---|---|
| **Sentry** (`@sentry/nextjs`, `@sentry/node`) | 에러 + 성능 트레이스 + 소스맵 |
| **pino** (+ `pino-http`) | winston 대비 빠른 구조화(JSON) 로그. 외부 로그 서비스로 보낼 때 유리 (교체는 선택) |
| `prisma.$on("query")` / `log: ["query","warn"]` | 느린 쿼리 추적 (임계값 초과 시만 로그) |
| **Renovate**(대안) | Dependabot보다 세밀한 그룹/스케줄 규칙 |
| **OSV-Scanner**, **Socket**, `npm audit signatures` | 공급망 점검 보강 (악성 패키지·출처 서명) |
| **CodeQL**(GitHub 기본 제공) | 코드 취약점 정적 분석 — 저장소 Security 탭에서 활성화, 무료 |
| `eslint-plugin-security`, Semgrep | 정적 분석 규칙 보강 |
| **Helmet 설정 점검**: securityheaders.com, Mozilla Observatory | 프론트 헤더 개선 효과 측정 |

### 7-5. 권장 도입 순서
```
1주차  Sentry + 업타임 알림 + 백업 확인 + 개인정보처리방침           (운영 안정)
2주차  Vitest+Supertest로 API 테스트 승격, 백엔드 ESLint/Prettier     (회귀 방지)
3주차  Playwright E2E + axe, CI에 테스트 잡 추가, husky+lint-staged     (품질 게이트)
4주차  Lighthouse CI, 번들 분석, 프론트 보안 헤더(CSP Report-Only)
이후   shared 패키지(pnpm workspace), OpenAPI 자동 생성, Redis Rate Limit
```

---

## 8. 콘텐츠 운영 & 성장, 법적 고지

### 콘텐츠
- **발행 리듬**: 주 1~2편 고정. 초안은 `content/posts/` 시리즈 14편으로 이미 확보 → 하루 1편씩 풀면 2주치
- **글 하나의 체크**: 제목에 핵심어, 요약(summary)이 검색 설명이 되므로 160자 안에서 문제·결과를 담기, 코드 언어 지정, 내부 링크(이전 편/관련 편), 썸네일 또는 OG 이미지 확인, 발행 후 카톡/슬랙 미리보기 확인
- **원고 속 상대 링크 정리**: `./2026-…md` 형태는 블로그에서 동작하지 않음 → `/posts/<slug>`로 교체
- **Search Console 활용**: "노출은 되는데 클릭이 낮은 글"의 제목/설명 개선, "색인 안 됨" 글 점검, 검색어에서 다음 글 주제 발굴
- **AI 초안 사용 원칙**: 사실·숫자·코드는 반드시 직접 검증(실행해 보기). 비용은 파일 frontmatter의 토큰 기록으로 추적

### 법적/정책 (한국 기준, 일반 정보이며 법률 자문이 아닙니다)
| 항목 | 현재 | 해야 할 일 |
|---|---|---|
| **개인정보처리방침** | 없음 | 수집 항목(이메일, 닉네임, 비밀번호 해시, IP 해시, 게스트 댓글 닉네임), 목적, 보관기간, 위탁(Vercel·Railway·Cloudinary·Prisma, AI 사용 시 Anthropic), 파기 방법, 문의처를 담은 `/privacy` 페이지를 푸터에 링크 |
| **이용약관** | 없음 | 게시물 저작권(작성자 귀속), 금지 행위, 관리자 삭제 권한 |
| **쿠키 고지** | 없음 | `guestId`(좋아요), 세션 쿠키는 서비스 제공에 필수라 동의 배너 필요성은 낮지만 방침에 명시. 분석 도구를 쓴다면 쿠키 없는 도구 선택이 간단 |
| **회원 탈퇴 수단** | 없음 | §6 P1 |
| **저작권/출처** | — | 타인 이미지·코드·인용은 출처 표기, 라이선스 확인 |
| **광고(AdSense 등) 고려 시** | — | 방침·About·Contact 페이지, 충분한 원본 콘텐츠 필요 |

### 성장 아이디어
RSS를 Feedly 등에 등록해 두기, velog/Medium/GeekNews 등에 요약 + 원문 링크(canonical은 내 블로그), GitHub README에 블로그 링크, "만드는 과정" 시리즈 자체가 홍보 소재(실패담·해결 과정이 반응이 좋음), 이력서/포트폴리오에 링크.

---

## 부록: 이 문서를 최신으로 유지하려면
- 항목을 끝내면 **체크하고**, 큰 작업은 `tasks.md`에 `T102~` 번호로 추가한 뒤 CLAUDE.md 규칙대로(태스크 체크 → dev-log → 블로그 원고) 문서화
- 새 장애/교훈은 §5 표에 한 줄 추가
