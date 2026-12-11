# 05. 도메인 연결 & HTTPS

> 관련: **T100** · 소요 30분 + DNS 반영 대기(수 분~수 시간) · 비용: 도메인 연 1~2만 원대 · 선행: [02](./02-deploy-backend-railway.md), [03](./03-deploy-frontend-vercel.md)

## 왜 도메인이 필요한가 (게스트 좋아요 때문)

게스트 좋아요는 서버가 내려준 `guestId` 쿠키로 "같은 사람"을 구분합니다. 프론트(`*.vercel.app`)와 백엔드(`*.up.railway.app`)는
**서로 다른 사이트**라서, Safari·Firefox 등은 이 쿠키를 서드파티 쿠키로 보고 막습니다 → 좋아요가 계속 "처음 누르는 사람"으로 처리됩니다.

해결: **같은 도메인의 서브도메인**으로 맞춥니다.

```
프론트  https://blog.example.com   (Vercel)
백엔드  https://api.example.com    (Railway)   ← 같은 사이트(example.com)라 쿠키 정상
```

(로그인은 Bearer 토큰 + NextAuth 서버 호출 방식이라 도메인과 무관하게 동작합니다. 영향받는 것은 게스트 좋아요뿐입니다.)

> 임시 방편: 도메인 연결 전에 Railway에 `GUEST_COOKIE_SAMESITE=none`을 넣으면 Chrome 계열에서는 동작합니다.
> 도메인을 연결하면 **이 변수는 삭제**하세요 (기본 `lax`가 더 안전).

## 1단계. 도메인 구입

가비아, Cloudflare Registrar, Namecheap 등 아무 곳이나 가능합니다. `.com`/`.dev`/`.kr` 모두 OK.
(`.dev`는 HTTPS가 강제되는 TLD라 오히려 잘 맞습니다.)

## 2단계. 프론트 도메인 연결 (Vercel)

1. Vercel 프로젝트 → **Settings → Domains → Add** → `blog.example.com` (또는 루트 `example.com`)
2. Vercel이 보여주는 DNS 레코드를 **도메인 구입처의 DNS 관리**에 추가:

| 종류 | 호스트 | 값 |
|---|---|---|
| CNAME | `blog` | Vercel이 안내하는 값 (예: `cname.vercel-dns.com`) |
| (루트 도메인이면) A | `@` | Vercel이 안내하는 IP |

3. 상태가 **Valid Configuration**이 될 때까지 대기 (보통 수 분). HTTPS 인증서는 자동 발급됩니다.

## 3단계. 백엔드 도메인 연결 (Railway)

1. Railway 서비스 → **Settings → Networking → Custom Domain** → `api.example.com`
2. 안내되는 **CNAME 값**을 DNS에 추가: 호스트 `api` → Railway가 준 값
3. 유효 상태 + HTTPS 자물쇠가 될 때까지 대기

## 4단계. 환경변수 갱신 → 재배포 (순서대로)

| 서비스 | 변경 | 비고 |
|---|---|---|
| Railway | `CORS_ORIGIN=https://blog.example.com` | 기존 `*.vercel.app` 주소는 제거해도 됨 |
| Railway | `GUEST_COOKIE_SAMESITE` **삭제** | 임시로 넣었다면 |
| Vercel | `NEXT_PUBLIC_API_URL=https://api.example.com` | 재배포 필요 |
| Vercel | `NEXT_PUBLIC_SITE_URL=https://blog.example.com` | 재배포 필요 — 사이트맵·canonical·OG의 기준 주소 |

> 두 서비스 모두 재배포해야 반영됩니다. Vercel은 **Redeploy → "Use existing Build Cache" 끄기**를 권장
> (`NEXT_PUBLIC_*`가 빌드에 박히므로).

## 5단계. www / 루트 리다이렉트 (선택)

`www.example.com` → `blog.example.com`처럼 한쪽으로 통일하세요. Vercel Domains에서 한 도메인을 "Redirect to"로 지정하면 됩니다.
검색엔진이 같은 글을 두 주소로 중복 인식하는 것을 막습니다(canonical 태그가 이미 있지만 리다이렉트가 더 확실).

## 6단계. 검색엔진에 알리기 (선택이지만 권장)

1. **Google Search Console** (<https://search.google.com/search-console>) → 속성 추가 → 도메인/URL 접두어 → DNS TXT 또는 HTML 태그로 소유권 확인
2. **Sitemaps** 메뉴에 `sitemap.xml` 제출
3. 글 하나의 URL을 "URL 검사 → 색인 생성 요청"
4. 네이버 서치어드바이저(<https://searchadvisor.naver.com>)에도 같은 방식으로 사이트·사이트맵·RSS(`rss.xml`) 등록

## 7단계. 확인

```bash
curl -sI https://blog.example.com | head -3        # HTTP/2 200
curl -s https://blog.example.com/robots.txt | tail -2   # Sitemap: https://blog.example.com/sitemap.xml
curl -s https://api.example.com/health               # {"success":true,...,"db":"connected"}
```

그리고 [06번 스모크 테스트](./06-post-deploy-smoke-test.md)를 새 주소로 다시 실행하세요.
**Safari에서 로그아웃 상태로 좋아요 → 새로고침 → 좋아요가 유지**되는지 직접 확인하면 쿠키 설정까지 검증됩니다.

## 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| 도메인이 "Invalid Configuration" | DNS 레코드 오타·미반영. `nslookup blog.example.com`으로 확인, 최대 수 시간 대기 |
| `ERR_SSL_*` / 인증서 오류 | 인증서는 DNS가 맞아야 발급됨. Cloudflare 프록시(주황 구름)를 켰다면 일단 "DNS only"(회색)로 |
| 연결 후 로그인/API가 CORS 에러 | 4단계 `CORS_ORIGIN`이 새 주소와 정확히 일치하는지 (프로토콜, `www` 여부, 끝 `/`) |
| 사이트맵에 옛 주소가 남아 있음 | `NEXT_PUBLIC_SITE_URL` 설정 + 캐시 없이 재배포 |
