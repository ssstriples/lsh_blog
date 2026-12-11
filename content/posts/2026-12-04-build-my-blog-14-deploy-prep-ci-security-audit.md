---
title: "기술 블로그를 직접 만들어보자 #14 — 배포 전에 꼭 해봐야 할 것들: 안 켜지는 서버, 위조되는 IP, 치명적 취약점"
slug: "build-my-blog-14-deploy-prep-ci-security-audit"
date: "2026-12-04"
category: "프로젝트 회고"
tags: ["배포", "CI/CD", "GitHub Actions", "보안", "pnpm audit", "Express"]
status: "DRAFT"
summary: "배포 직전 점검에서 'pnpm start가 실제로는 동작하지 않는다', '프록시 뒤에서는 모든 사용자의 IP가 같아진다', 'Next.js에 치명적 취약점 권고가 있다'를 발견하고 해결한 과정. GitHub Actions로 빌드·보안 감사를 자동화한 방법도 함께 정리합니다."
---

# 기술 블로그를 직접 만들어보자 #14 — 배포 전에 꼭 해봐야 할 것들

> [13편](./2026-12-04-build-my-blog-13-seo-og-image-accessibility.md)에서 SEO와 접근성까지 다듬었습니다.
> 이제 인터넷에 올릴 차례인데, 서둘러 올리기 전에 **"운영 환경과 똑같은 방식으로 실행해 보기"** 부터 했습니다.
> 결과적으로 배포했다면 곤란했을 문제 세 가지를 미리 잡았어요.

## 이 글에서 다루는 내용

1. 발견 ① `pnpm start`가 사실은 동작하지 않았다
2. 발견 ② 프록시 뒤에서는 모든 사용자의 IP가 같아진다 (그리고 IP를 위조할 수 있었다)
3. 발견 ③ 의존성 취약점 — `pnpm audit`가 알려준 것
4. GitHub Actions로 자동 점검 만들기
5. 내가 직접 해야 하는 일은 "가이드 문서"로

---

## 1. 발견 ① — `pnpm start`가 동작하지 않았다

개발할 때는 `pnpm dev`(ts-node)로만 서버를 켰습니다. 운영에서는 TypeScript를 JavaScript로 **빌드**한 뒤 `node`로 실행하죠. 그 방식으로 처음 켜봤어요.

```bash
pnpm build
node -r tsconfig-paths/register dist/server.js
# Error: Cannot find module '@/lib/validateEnv'
```

> 💡 **경로 별칭(alias)**: 이 프로젝트는 `import ... from "@/lib/logger"`처럼 `@/`로 `src/` 폴더를 가리킵니다. 편하지만 **TypeScript만의 문법**이에요.
> `tsc`(빌드)는 이 별칭을 진짜 경로로 바꿔주지 않고 그대로 두기 때문에, 빌드된 JS를 Node가 실행하면 `@/lib/...`을 찾지 못합니다.
> 개발 때는 `ts-node`가 .ts 파일을 직접 실행하며 별칭을 해석해줘서 문제가 드러나지 않았습니다.

**해결**: 빌드 직후 `tsc-alias`라는 도구로 `dist/` 폴더 속 별칭을 상대경로로 바꿔 둡니다.

```bash
pnpm add -D tsc-alias
```
```json
"build": "prisma generate && tsc -p tsconfig.json && tsc-alias -p tsconfig.json",
"start": "node dist/server.js"
```

이제 `pnpm build && pnpm start`로 서버가 단독으로 뜨고, `/health`가 `db: connected`를 돌려줍니다.
**왜 "운영 방식으로 실행해 보기"가 중요한가?** 개발 환경에서 잘 돌아가는 것과 운영에서 돌아가는 것은 다른 경로를 타기 때문입니다.

---

## 2. 발견 ② — 프록시 뒤의 IP

> 💡 **리버스 프록시**: Railway·Vercel 같은 호스팅은 내 서버 앞에 문지기 서버를 두고, 사용자 요청이 그 문지기를 거쳐 들어옵니다.
> 그러면 내 서버 입장에서 "접속한 곳"은 항상 **문지기의 주소**예요. 진짜 사용자 주소는 `X-Forwarded-For`라는 헤더에 문지기가 적어줍니다.

이게 왜 문제일까요?

- **Rate Limit(요청 횟수 제한)**: "한 IP가 15분에 N번까지"인데, 모든 사용자가 같은 IP(문지기)로 보이면 **전 사용자가 한도를 나눠 씁니다.** 몇 명만 새로고침해도 모두가 "너무 많은 요청" 오류를 만나요.
- **조회수 중복 방지**: IP로 구분하는데 전부 같은 IP라서 조회수가 1에서 멈춥니다.

반대로 기존 코드는 `X-Forwarded-For` 헤더를 **그대로 믿고** 있었습니다. 이 헤더는 사용자가 직접 보낼 수도 있어서, 아래처럼 아무 IP나 적으면 조회수를 마음대로 올릴 수 있었어요. 실제로 재현했습니다.

```bash
curl -X POST -H "X-Forwarded-For: 203.0.113.7" http://localhost:4100/api/posts/<id>/view
# {"data":{"counted":true}}   ← 다른 IP를 적을 때마다 +1
```

**해결**: Express의 `trust proxy` 설정으로 "내 앞에 믿을 수 있는 문지기가 몇 겹인지"를 알려주고, 코드에서는 헤더를 직접 읽지 않고 Express가 계산한 `req.ip`만 씁니다.

```ts
// 운영에서는 문지기 1겹(Railway), 로컬에서는 0겹
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? (isProd ? 1 : 0)));

export function getClientIp(req) { return req.ip ?? req.socket?.remoteAddress ?? "unknown"; }
```

검증: 로컬(0겹)에서는 헤더를 위조해도 무시되어 `counted:false`, `TRUST_PROXY_HOPS=1`일 때만 헤더가 반영됩니다.
⚠️ 겹 수를 실제보다 **크게** 적으면 다시 위조가 가능해지니, 환경에 맞는 값만 쓰세요.

(같이 손본 것: 전역 Rate Limit이 15분에 100회였는데, 화면 하나가 API를 서너 번 부르다 보니 **정상 독자도 걸릴 수준**이라 300회로 올렸습니다.)

---

## 3. 발견 ③ — 의존성 취약점

내가 만든 코드가 안전해도, 가져다 쓴 라이브러리에 구멍이 있으면 소용없습니다. `pnpm audit`가 알려줍니다.

```bash
cd frontend && pnpm audit --prod
# 119 vulnerabilities found — Severity: 16 low | 60 moderate | 36 high | 7 critical
```

숫자에 놀라기 전에 **무엇이, 어디서 오는지**를 봐야 합니다. 요약해 보니:

| 구분 | 내용 | 판단 |
|---|---|---|
| **직접 쓰는 핵심 패키지** | Next.js 16.3.0의 치명적(critical) 원격 코드 실행 권고 — 그중 하나가 우리가 쓰는 `next/og`(OG 이미지) | **반드시 업그레이드** |
| 직접 쓰는 패키지 | multer(업로드) DoS, express 하위의 IP 스푸핑·DoS, DOMPurify(XSS 필터) 우회 | **업그레이드** |
| 간접(하위의 하위) 패키지 | Prisma CLI·shadcn CLI 같은 개발 도구가 끌고 오는 것들 | 서버에 안 올라가지만 감사를 통과시키려면 처리 |

```bash
pnpm add next@16.5.0 zod isomorphic-dompurify     # 프론트
pnpm add multer express zod isomorphic-dompurify  # 백엔드
```

### `overrides`로 하위 패키지 버전 강제하기

내가 직접 올릴 수 없는, **남이 가져온 패키지**의 버전은 `pnpm.overrides`로 강제할 수 있습니다.

```json
"pnpm": { "overrides": { "cross-spawn": "^7.1.0", "fast-uri": "^3.1.7", "effect": "^3.22.1" } }
```

처음에 `"effect": ">=3.22.1"`로 적었다가 **메이저 버전이 다른 effect 4**가 설치되면서 Prisma가 `Failed to load config file ...` 오류로 죽었습니다.
`^3.22.1`(같은 3 버전 안에서만)로 좁히니 해결됐어요. **override는 반드시 같은 메이저 안에서**, 적용한 뒤에는 그 도구가 실제로 도는지 확인하세요.

또 하나, 프론트의 `shadcn`(UI 컴포넌트 설치용 CLI)이 하위 취약점의 대부분을 끌고 오고 있었는데, 서버에서 실행되지 않는 **개발 도구**라서 `devDependencies`로 옮겼습니다.

**결과**: `pnpm audit --prod --audit-level=high` → 프론트 **0건**, 백엔드 **0건**.
업그레이드 뒤에는 "혹시 뭔가 깨졌나?" 확인하려고 API 46개 시나리오(로그인, 글/댓글, XSS 제거, 업로드 거부, 관리자 권한, SEO 페이지 등)를 다시 돌려 전부 통과를 확인했습니다.

---

## 4. GitHub Actions로 자동 점검

> 💡 **CI(지속적 통합)**: 코드를 올릴 때마다 서버가 자동으로 빌드·검사를 돌려주는 것. "내 컴퓨터에서는 됐는데요"를 막아줍니다.

`.github/workflows/` 폴더에 파일 두 개를 만들었습니다.

**`ci.yml`** — push/PR마다 실행
- 백엔드: 타입 검사 → 빌드
- 프론트: 린트 → 타입 검사 → 빌드
- 같은 브랜치에 새로 push하면 이전 실행은 취소(시간 절약), 토큰 권한은 읽기 전용(`contents: read`)으로 최소화

**`security-audit.yml`** — 의존성 파일이 바뀔 때 + **매주 월요일 아침**
- 운영 의존성에 high 이상 취약점이 있으면 실패
- 코드를 안 건드려도 새 취약점은 계속 공개되기 때문에 **정기 실행**이 핵심입니다

그리고 `dependabot.yml`로 의존성 업데이트 PR을 주 1회 자동으로 받습니다.

CI를 만들 때 한 가지 신경 쓴 점: 프론트 빌드가 **백엔드 서버 없이도** 통과해야 한다는 것입니다. CI 서버에는 백엔드가 없으니까요.
그래서 사이트맵·RSS는 API 호출이 실패해도 빌드를 멈추지 않고 빈 목록으로 만들도록 했어요(대신 실제 배포 때는 백엔드를 먼저 켜 둬야 해서 가이드에 적어뒀습니다).

> 솔직히 적어두면: 워크플로우는 로컬에서 같은 명령을 전부 실행해 통과시켰지만, **GitHub에서의 첫 실행은 push 전이라 아직 못 봤습니다.** 다음 편에서 결과를 알려드릴게요.

---

## 5. 내가 직접 해야 하는 일은 "가이드 문서"로

여기까지가 코드로 할 수 있는 마지막 단계였습니다. 서비스 가입, 결제 수단, API 키, 도메인 구매는 **본인 계정으로만** 할 수 있어요.
나중에 헤매지 않도록 순서대로 따라 할 수 있는 문서를 `docs/guides/`에 8개 만들었습니다.

1. 운영 DB·비밀키 준비 → 2. 백엔드 배포(Railway) → 3. 프론트 배포(Vercel) → 4. GitHub Actions 확인
5. 도메인 연결 → 6. 배포 후 스모크 테스트 → 7. AI API 키 → 8. 오픈 전 체크리스트

각 문서에 **"막혔을 때" 표**(증상 → 원인 → 해결)를 넣었고, 배포 후 핵심 기능이 살아 있는지 35개 항목을 자동 확인하는 `scripts/smoke-test.mjs`도 만들어 뒀습니다.

이 중 하나는 꼭 짚고 싶어요. **게스트 좋아요**는 쿠키로 사람을 구분하는데, 프론트(`vercel.app`)와 백엔드(`railway.app`)가 서로 다른 사이트면 Safari 같은 브라우저가 이 쿠키를 막습니다.
그래서 `blog.내도메인.com` / `api.내도메인.com`처럼 **같은 도메인의 서브도메인**으로 맞추는 게 이유 있는 선택입니다. 도메인 이야기는 가이드 5번에 정리했어요.

---

## 정리 — 이번에 배운 것

- **운영과 같은 방식으로 한 번 실행해 보기.** 개발 모드에서 천 번 돌아간 코드도 운영 방식으로는 한 번도 안 돌아갔을 수 있습니다.
- **헤더는 믿지 말기.** IP처럼 "누가 보냈는가"에 관한 정보는 프레임워크의 신뢰 설정을 거쳐야 합니다.
- **`pnpm audit`는 배포 전 필수, 이후엔 자동으로.** 이번에도 치명적 권고를 배포 직전에 우연히 잡았습니다. 이제는 매주 월요일마다 CI가 봐줍니다.
- 자동화할 수 없는 일은 **문서로 남겨** 미래의 나에게 넘기기.

## 다음 편 예고

가이드 순서대로 실제 배포를 해보겠습니다. Railway와 Vercel에 올리고, 도메인을 연결하고, 스모크 테스트를 돌려 **진짜 인터넷에서 블로그가 동작하는지** 확인하는 이야기를 15편에서 이어갑니다.
