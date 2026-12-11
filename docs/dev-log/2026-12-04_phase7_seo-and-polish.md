# Phase 7: SEO & 마무리 UI (T088~T095)

> 관련 태스크: `T088`, `T089`, `T090`, `T091`, `T092`, `T093`, `T094`, `T095`
> 작업일: 2026-12-04
> 결과물 위치:
> - 사이트 공통: `frontend/src/lib/site.ts`, `frontend/src/lib/posts.ts`, `frontend/src/lib/ogImage.tsx`
> - 메타/OG: `frontend/src/app/layout.tsx`, `app/page.tsx`, `app/posts/[slug]/page.tsx`(+`opengraph-image.tsx`), `app/opengraph-image.tsx`, `app/{category,tag,users,search}/…/page.tsx`, `app/admin/layout.tsx`
> - 크롤링: `frontend/src/app/{sitemap.ts,robots.ts}`, `frontend/src/app/rss.xml/route.ts`
> - 조회수: `frontend/src/components/post/ViewTracker.tsx`, `backend/src/{controllers/postController.ts,services/postService.ts,routes/postRoutes.ts}`
> - 접근성/반응형 수정: `components/layout/header.tsx`, `components/common/Pagination.tsx`, `components/post/LikeButton.tsx`, `components/write/RichTextEditor.tsx`, `app/globals.css`
> - 검증 스크립트(저장소 밖 임시 폴더): puppeteer-core + axe-core + lighthouse

---

## 1. 목표

검색엔진·SNS에 잘 보이게 하고(T088~T092), 모바일/다크모드/접근성/성능을 최종 점검한다(T093~T095).

| 태스크 | 결과 |
|---|---|
| T088 메타·OG | 페이지별 `generateMetadata`, 게시글별 OG 이미지 동적 생성(한글 폰트 포함) |
| T089 sitemap | Next.js 내장 `app/sitemap.ts` (※ `next-sitemap` 패키지 대신) |
| T090 robots | `app/robots.ts` |
| T091 JSON-LD | 글 상세에 `BlogPosting` |
| T092 RSS | `app/rss.xml/route.ts` (RSS 2.0, 최신 20개) |
| T093 반응형 | 375/768/1280px × 라이트/다크 × 12개 화면 점검 → 헤더 오버플로 수정 |
| T094 대비율 | axe-core WCAG 2.1 AA 검사 → destructive 색·라벨 이름 등 수정, 최종 위반 0 |
| T095 Lighthouse | 홈/글 상세 모바일·데스크톱 모두 성능 97~100, 접근성/권장사항/SEO 100 |

---

## 2. 핵심 설계 결정

### 2-1. 사이트 주소 기준을 한 곳에 (`lib/site.ts`)

메타데이터의 `metadataBase`, canonical, OG, sitemap, RSS, JSON-LD가 **모두 "절대 URL"** 을 요구한다. 그래서 `SITE_URL`을 한 파일에서 만들고 전부 이 값을 쓴다.

우선순위: `NEXT_PUBLIC_SITE_URL` → Vercel이 주는 `VERCEL_PROJECT_PRODUCTION_URL` → `http://localhost:3000`.
Vercel 자동 변수를 넣은 이유: 이 키를 깜빡해도 사이트맵이 `localhost`로 나가는 사고를 막기 위해서다.
(클라이언트 컴포넌트가 import하면 하이드레이션 불일치가 나므로 서버 코드 전용 — 주석으로 명시.)

### 2-2. 메타데이터는 "최상위 키 단위로 덮어쓴다"는 함정

Next.js 메타데이터는 하위 페이지가 `openGraph`나 `alternates`를 정하면 **레이아웃 값이 병합되지 않고 통째로 교체**된다.
- canonical을 루트 레이아웃에 두면 모든 하위 페이지가 "나는 `/`의 복제본"이라고 선언하게 된다 → **canonical은 각 페이지가 자기 주소로** 지정.
- RSS `<link rel="alternate">`와 `siteName`/`locale`은 페이지마다 필요하므로 상수(`RSS_ALTERNATE`, `BASE_OPEN_GRAPH`)로 빼서 펼쳐(`...`) 쓴다.

### 2-3. sitemap은 `next-sitemap` 대신 내장 파일 규칙

`tasks.md`에는 `next-sitemap`이 적혀 있었지만, App Router는 `app/sitemap.ts`를 기본 지원하고 **API에서 공개 글을 직접 읽어** 만들 수 있다.
빌드 후처리 패키지가 필요 없고, 글이 늘어도 `revalidate = 3600`으로 1시간마다 자동 갱신된다.

- 공개 글(50개씩 최대 20쪽), 카테고리, **글이 1개 이상인 태그만** 포함.
- 백엔드에 닿지 못해도(CI 빌드 등) **빌드를 깨뜨리지 않고** 빈 목록으로 생성 → 다음 갱신에서 채움 (`orEmpty`).
  (대신 첫 배포 때 백엔드를 먼저 켜 두어야 함 → 가이드 03번에 명시)

### 2-4. RSS는 직접 XML 생성

의존성 없이 40줄이면 충분하다. 단, **XML 특수문자 이스케이프**(`& < > " '`)를 빠뜨리면 제목에 `&`가 들어간 글 하나로 피드 전체가 깨지므로 `escapeXml`을 반드시 거친다.
피드용 `GET /api/posts/feed`를 새로 만들어 **평문 요약(excerpt)** 을 한 번에 받는다(글마다 상세를 다시 조회하지 않기 위해).

### 2-5. OG 이미지: 한글 폰트 서브셋

`ImageResponse`(satori)의 기본 폰트에는 한글이 없어 제목이 □□□로 나온다. 한글 폰트 전체(수 MB)는 번들 상한(500KB)을 넘으므로,
**Google Fonts CSS API의 `text=` 파라미터로 이미지에 실제 쓰는 글자만** 담긴 서브셋을 요청 시 받아온다 (`lib/ogImage.tsx`).
- satori는 woff2를 못 읽으므로 CSS 응답에서 truetype/opentype URL만 고른다.
- 폰트 다운로드가 실패하면 한글은 그리지 않고 **사이트 이름만 있는 카드로 안전하게 대체**한다(□ 방지).

### 2-6. JSON-LD는 `<`를 이스케이프

`JSON.stringify`는 `</script>`를 막지 못한다. 글 제목에 그 문자열이 들어가면 스크립트 태그를 탈출하는 XSS가 된다 → `.replace(/</g, "\\u003c")`.

### 2-7. 조회수 집계 위치 변경 (버그 수정)

기존: `GET /api/posts/:slug`가 호출될 때 서버가 조회수를 올렸다. 그런데 상세 페이지는 **Next.js 서버가 ISR/메타데이터/OG 이미지/RSS를 만들려고 대신 호출**한다.
→ 요청 IP는 항상 "Next 서버 1대"라 **실제 방문자는 집계되지 않고**, 메타데이터·OG 생성 호출이 조회로 잡혔다.

수정: 상세 GET은 읽기 전용으로 바꾸고, 브라우저가 열 때 `ViewTracker`(클라이언트 컴포넌트)가 `POST /api/posts/:id/view`를 보낸다.
같은 IP는 `PostView` 유니크 제약(P2002)으로 한 번만 센다. 이전의 `catch {}` 전체 무시는 P2002만 무시하도록 좁혔다(DB 장애를 삼키지 않게).

---

## 3. 새 API

| Method | 경로 | 설명 |
|---|---|---|
| GET | `/api/posts/feed?limit=` | RSS·사이트맵용 최신 공개 글 + 평문 `excerpt` (limit 1~50, 기본 20). **`/:slug`보다 먼저 등록** — 아니면 "feed"가 slug로 해석됨 |
| POST | `/api/posts/:id/view` | 조회 기록 (IP당 1회, `{ counted: boolean }`) |
| GET | `/api/posts/:slug` | **변경**: 조회수를 올리지 않음 |

`POST_LIST_SELECT`에 `updatedAt`을 추가(사이트맵 lastmod, OG `modified_time`, JSON-LD `dateModified`).

---

## 4. 점검 과정과 발견한 문제 (T093~T095)

### 도구 (프로젝트 의존성에 넣지 않고 임시 폴더에 설치)
```bash
npm i puppeteer-core lighthouse chrome-launcher axe-core   # 스크래치 폴더에서
```
- puppeteer-core + 로컬 Chrome: 3개 뷰포트 × 라이트/다크 × 12개 화면(공개 6 + 관리자/마이페이지 6)을 순회
  - 가로 오버플로(`scrollWidth > clientWidth`, 스크롤 컨테이너 안쪽은 제외)
  - axe-core `wcag2a/2aa/21a/21aa` 규칙
- 다크/라이트는 `localStorage.theme`을 문서 로드 전에 주입(`evaluateOnNewDocument`)해 전환 (next-themes 키)
- 관리자 화면은 임시 계정을 SQL로 ADMIN 승격해 로그인 후 점검, 끝나고 계정 삭제

### 발견 → 수정

| # | 발견 | 원인 | 수정 |
|---|---|---|---|
| 1 | **375px에서 모든 화면 가로 오버플로** (scrollWidth 385) | 로그인 상태 헤더: 닉네임 버튼이 길고 "글쓰기" 텍스트까지 | 글쓰기는 모바일에서 아이콘만(`aria-label`), 닉네임 `max-w-28 truncate`, 간격 축소 |
| 2 | 라이트 모드 destructive 버튼 대비 **4.0:1** (AA는 4.5) — 글 상세 삭제 버튼, 관리자 회원 목록 19곳 | `--destructive`(#e7000b)가 10% 틴트 배경 위에서 부족 | 라이트 `--destructive`를 `oklch(0.505 0.213 27.518)`(red-700 계열, ≈5:1)로. 다크 모드는 이미 통과 |
| 3 | 좋아요 버튼 `label-content-name-mismatch` | `aria-label="좋아요 (현재 0개)"`가 **화면에 보이는 숫자 "0"을 이름에 포함하지 않는 것**으로 판정(WCAG 2.5.3) | `aria-label` 제거 → `<span class="sr-only">좋아요</span>` + 숫자. 눌림 상태는 `aria-pressed`가 전달 |
| 4 | 페이지네이션 화살표 링크 `link-name` | 아이콘만 있는 링크 | `aria-label="이전/다음 페이지"`, 아이콘 `aria-hidden`, 비활성은 `tabIndex=-1`, 현재 쪽 `aria-current="page"` |
| 5 | TipTap 에디터 `aria-input-field-name` | `contenteditable`에 이름 없음 | `editorProps.attributes["aria-label"]` |
| 6 | (시도 후 되돌림) 페이지 번호 링크에 `aria-label="2페이지"` | 보이는 글자 "2"와 이름이 달라 오히려 mismatch | 숫자 링크는 보이는 글자를 이름으로 쓰고 `aria-current`만 유지 |

**최종:** 3개 뷰포트 × 2테마 × 12화면 = 72회 모두 **오버플로 0, axe 위반 0, 콘솔 에러 0**.

> 관리자 표(`/admin/users` 등)는 375px에서 **표 자체가 가로 스크롤**된다(`overflow-x:auto` 컨테이너 안). 페이지 오버플로는 아니고 정보 손실도 없어 통과로 판단했지만, 모바일에서 보기 편한 카드형 레이아웃은 후속 개선 후보다.

### Lighthouse (프로덕션 빌드 `next start`, 로컬)

| 페이지 | 폼팩터 | 성능 | 접근성 | 권장사항 | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | 모바일 | 97 | 100 | 100 | 100 | 0.8s | 0.003 | 190ms |
| `/` | 데스크톱 | 100 | 100 | 100 | 100 | 0.2s | 0.001 | 0ms |
| `/posts/[slug]` | 모바일 | 99 | 100 | 100 | 100 | 0.8s | 0.046 | 110ms |
| `/posts/[slug]` | 데스크톱 | 100 | 100 | 100 | 100 | 0.2s | 0.022 | 0ms |

남은 감점(`unused-javascript`, `bf-cache`, render-blocking)은 프레임워크 번들·`Cache-Control: no-store` 계열이라 이번 범위에서 손대지 않았다.
⚠️ **로컬 측정**이므로 실서버(네트워크 지연)에서는 점수가 낮아질 수 있다 → 배포 후 PageSpeed Insights로 재측정(가이드 06번).

### 기능 검증 (curl + 스크립트)
- `/robots.txt`, `/sitemap.xml`(공개 글·lastmod 포함), `/rss.xml`(카테고리 태그·작성자·pubDate) 응답 확인
- 글 상세 `<head>`: `og:*`, `twitter:*`, canonical, RSS alternate, JSON-LD(BlogPosting) 확인
- OG 이미지: 글별/사이트 기본 모두 `image/png`, 한글 제목·태그 렌더링 육안 확인
- 조회수: GET 2번 → 불변, `POST /view` 첫 IP → `counted:true`, 같은 IP 재요청 → `false`, 없는 id 404, `feed?limit=999` → 400

---

## 5. 트러블슈팅

### 5-1. `lighthouse /` 가 INVALID_URL
- **에러**: `LighthouseError: INVALID_URL`
- **원인**: Git Bash(MSYS)가 인자 `/`를 `C:/Program Files/Git/`로 변환
- **해결**: `MSYS_NO_PATHCONV=1 node lh.mjs / /posts/…`

### 5-2. 점검 중 429(Too Many Requests)
- **원인**: 전역 Rate Limit 100회/15분 — 화면 하나가 API를 3~4번 호출하므로 점검 스크립트 한 번이 한도를 넘김. 정상 독자도 걸릴 수 있다는 신호였다 → Phase 8에서 기본 300으로 상향(`RATE_LIMIT_MAX`)
- **임시 해결**: 점검 사이에 백엔드 재시작(메모리 저장소라 카운터 초기화)

### 5-3. 닉네임이 `Phase7������`로 저장
- **원인**: 터미널(Windows) 한글 인코딩 상태에서 `curl -d`로 가입 → 서버에 깨진 바이트 전달 (임시 계정이라 삭제). 한글 입력 테스트는 Node `fetch` 스크립트로(3-3 문서와 동일한 교훈)

---

## 6. 남은 검증 항목

- [ ] 실서버(Vercel)에서 PageSpeed Insights 재측정 — 가이드 `06`
- [ ] 카카오톡/슬랙 공유 카드 미리보기 육안 확인 — 가이드 `06`
- [ ] Google Rich Results Test로 BlogPosting 인식 확인 — 가이드 `06`
- [ ] 스크린리더/키보드 전용 조작 — 가이드 `08`

## 7. 배운 점

- 자동 점검 도구는 "사람이 눈으로 대충 본 것"보다 훨씬 많이 잡는다 — 닉네임이 긴 로그인 상태의 헤더 오버플로는 로그아웃 상태 점검만으로는 못 봤을 문제.
- 접근성에서 `aria-label`을 붙이는 것이 항상 정답은 아니다. **보이는 글자를 이름에 포함**해야 음성 제어 사용자가 "좋아요 3 클릭"이라고 말할 수 있다.
- SEO 메타는 "한 번 정하면 끝"이 아니라 상속/덮어쓰기 규칙을 알아야 canonical 같은 값이 의도치 않게 전 페이지에 퍼지는 사고를 피한다.
- 서버 컴포넌트/ISR 구조에서는 "누가 이 API를 호출하는가"가 바뀐다 — 조회수를 서버 호출에 묶어 두었던 설계가 SEO 작업을 하며 드러났다.
