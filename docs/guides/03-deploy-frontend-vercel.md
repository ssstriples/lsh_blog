# 03. 프론트엔드 배포 (Vercel)

> 관련: **T096** · 소요 30분 · 선행: [02번](./02-deploy-backend-railway.md) (백엔드 주소가 필요) · 비용: Hobby 무료

## ⚠️ 순서 중요: 백엔드를 먼저 켜 두세요

빌드 시점에 `sitemap.xml`과 `rss.xml`이 **백엔드 API를 호출해 목록을 만들어** 둡니다(이후 1시간마다 자동 갱신).
백엔드가 꺼진 상태에서 빌드하면 오류 없이 **빈 사이트맵/빈 RSS**가 만들어지고, 최대 1시간 뒤에야 채워집니다.

## 1단계. 프로젝트 가져오기

1. <https://vercel.com> 가입(GitHub 로그인) → **Add New → Project → `lsh_blog` Import**
2. 설정:

| 항목 | 값 |
|---|---|
| Framework Preset | Next.js (자동 감지) |
| **Root Directory** | `frontend` ← 반드시 지정 (모노레포) |
| Build / Install Command | 기본값 (pnpm 자동 감지) |
| Node.js Version | 22.x |

## 2단계. 환경변수 (Deploy 누르기 전에!)

| 키 | 값 |
|---|---|
| `NEXT_PUBLIC_API_URL` | [02번](./02-deploy-backend-railway.md) 3단계의 백엔드 주소 (`https://xxxx.up.railway.app`) |
| `AUTH_SECRET` | [01번](./01-production-db-and-secrets.md) 3단계에서 만든 운영용 값 |
| `INTERNAL_API_SECRET` | 백엔드(Railway)와 **같은 값**. 로그인 Rate Limit이 방문자 IP별로 동작하게 한다. `NEXT_PUBLIC_` 접두사를 붙이지 말 것(브라우저에 노출됨) |
| `NEXT_PUBLIC_SITE_URL` | 비워도 됨 (Vercel 대표 도메인 자동 사용). 도메인 연결 후 [05번](./05-custom-domain-https.md)에서 설정 |
| `NEXT_PUBLIC_CONTACT_EMAIL` | 개인정보처리방침·이용약관에 표시할 문의 이메일 (사이트에 공개됨) |

`Deploy`를 누르면 빌드가 시작됩니다 (2~4분).

## 3단계. 백엔드에 프론트 주소 알려주기 (CORS) — 잊기 쉬움 ⚠️

배포가 끝나면 `https://lsh-blog-xxxx.vercel.app` 같은 주소가 나옵니다.

1. Railway → 백엔드 서비스 → Variables → `CORS_ORIGIN`을 **그 주소**로 수정 (끝 `/` 없이)
2. 백엔드 **재배포** (Variables 저장 시 자동 재배포되는 경우가 많음)

> Vercel은 PR마다 미리보기 주소(`…-git-브랜치-….vercel.app`)도 만듭니다. 미리보기에서 API를 쓰려면 그 주소도
> `CORS_ORIGIN`에 쉼표로 추가해야 하지만, 혼자 운영하는 블로그라면 **운영 주소만 등록**하는 게 안전합니다.

## 4단계. 동작 확인 (브라우저)

1. 홈 접속 → 글 목록 영역에 에러가 없는지 (글이 아직 없으면 빈 상태 문구)
2. `/signup`으로 **테스트 계정 가입 → 자동 로그인** → 헤더에 닉네임이 보이는지
3. `/robots.txt`, `/sitemap.xml`, `/rss.xml` 열어서 주소가 `localhost`가 아닌 실제 주소인지
4. 자동 점검: [06번 가이드](./06-post-deploy-smoke-test.md)의 스크립트 실행

## 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| 빌드 실패: `Module not found` / 타입 에러 | 로컬에서 `cd frontend && pnpm build`로 재현. CI(`ci.yml`)도 같은 명령이므로 Actions 탭에서 원인 확인 |
| 홈에서 "게시글을 불러오지 못했습니다" + 브라우저 콘솔 CORS 에러 | 3단계(`CORS_ORIGIN`) 미설정 또는 오타 |
| 로그인 시 `Configuration` 에러 / 무한 리다이렉트 | `AUTH_SECRET` 누락. 설정 후 재배포 |
| 로그인 후 `localhost:3000`으로 이동 | `AUTH_URL`을 사이트 주소로 설정 후 재배포 |
| `sitemap.xml`/`rss.xml`이 비어 있음 | 빌드 시 백엔드가 꺼져 있었음 → 백엔드 확인 후 Vercel에서 **Redeploy** (캐시 없이) |
| sitemap 주소가 `localhost` | `NEXT_PUBLIC_SITE_URL`을 비워 두었는데도 그렇다면 Vercel 설정의 "Automatically expose System Environment Variables"가 꺼져 있음 → 켜거나 `NEXT_PUBLIC_SITE_URL`을 직접 입력 후 재배포 |
| OG 이미지에서 한글이 안 보임 | 빌드/런타임 서버가 Google Fonts에 접속하지 못한 경우(이때는 라틴 문자만 있는 카드로 안전하게 대체됨). 보통 일시적 — 잠시 후 다시 확인 |
| 이미지(썸네일)가 안 보임 | Cloudinary 이미지만 허용됨(`next.config.ts`의 `res.cloudinary.com`). 다른 호스트를 쓸 거면 `remotePatterns`에 추가 |
| `NEXT_PUBLIC_*` 값을 바꿨는데 반영 안 됨 | 빌드 시점에 박히는 값 — **Redeploy** 필요 |

## 운영 메모

- main 브랜치에 push하면 자동 재배포됩니다. PR에는 미리보기 배포가 생깁니다.
- 글을 발행/수정하면 상세 페이지는 서버 액션으로 즉시 갱신되고, 목록은 실시간 조회라 바로 보입니다. 사이트맵/RSS는 최대 1시간 지연.
