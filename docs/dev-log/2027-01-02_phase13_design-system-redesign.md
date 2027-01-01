# Phase 13: 공식 디자인 시스템을 근거로 한 디자인 개편 (T135~T137)

> 관련 태스크: `T135`~`T137`
> 작업일: 2027-01-02
> 결과물 위치:
> - 공통 스타일: `frontend/src/app/globals.css`, `frontend/src/app/layout.tsx`, `frontend/src/components/ui/`
> - 목록: `frontend/src/components/post/{PostList,PostListItem,CategoryNav}.tsx`, `frontend/src/components/common/ListSkeleton.tsx`
> - 상세·댓글·검색: `frontend/src/app/posts/[slug]/page.tsx`, `frontend/src/components/{comment,search}/`
> - 설계: [`docs/superpowers/specs/2027-01-02-blog-redesign-design.md`](../superpowers/specs/2027-01-02-blog-redesign-design.md)

---

## 1. 목표

shadcn/ui 기본값 그대로이던 디자인을, 공식 디자인 시스템 문서를 읽고 근거가 있는 규칙으로 바꾼다.

개편 전의 문제는 세 가지였다.

- 썸네일 없는 글이 카드 그리드에서 빈 상자처럼 보인다
- 색이 무채색뿐이라 링크와 주요 버튼이 드러나지 않는다
- 한글 웹폰트가 없어 윈도우는 맑은 고딕, 맥은 Apple SD 산돌고딕으로 보인다

## 2. 설치 패키지

| 패키지 | 버전 | 이유 |
|---|---|---|
| `pretendard` | 1.3.9 (OFL-1.1) | 한글·영문이 함께 설계된 글꼴. 자체 호스팅이라 CSP `font-src 'self'`를 바꾸지 않아도 된다 |

Geist Sans는 더 쓰지 않아 뺐다. 코드용 Geist Mono는 그대로 둔다.

```bash
pnpm add pretendard
```

## 3. 핵심 설계 결정

### 3-1. 문서에서 가져온 규칙

Apple HIG, Material 3, Fluent 2, IBM Carbon, Atlassian, Ant Design, shadcn/ui, Material UI를 읽었다. 읽은 페이지에는 한글 본문의 크기 기준이 거의 없어서 KRDS(대한민국 정부 디자인 시스템)와 WCAG 2.2를 더했다.

| 항목 | 이전 | 이후 | 근거 |
|---|---|---|---|
| 본문 | 16px | 17px / 1.75 | KRDS, shadcn/ui |
| 본문 폭 | 736px | 680px | Material 3 (한 줄 40~60자) |
| 글꼴 | 기기 기본 | Pretendard | KRDS |
| 강조색 | 없음 | 파란색 하나 | Carbon, Ant Design |
| 다크 바탕 | `#0a0a0a` | `#161616` → `#1f1f1f` → `#292929` | Carbon, Atlassian |
| 터치 영역 | 40px | 44px | Apple, Fluent 2 |
| 로딩 | 글자 | 스켈레톤 | shadcn/ui, Material UI |

### 3-2. 카드 그리드 → 한 줄 목록

세 가지 시안(목록형·카드형·문서형)을 비교해 목록형으로 정했다(사용자 결정). 글 대부분이 제목이 긴 개발 기록이고 썸네일이 없기 때문이다. 썸네일이 있는 글만 오른쪽에 작게 보여준다.

`PostCard`/`PostGrid`는 더 이상 카드도 그리드도 아니므로 `PostListItem`/`PostList`로 이름을 바꿨다.

### 3-3. 링크 이름은 제목만, 누르는 영역은 항목 전체

이전에는 카드 전체가 링크라 화면낭독기가 제목·작성자·날짜·태그를 한 덩어리의 링크 이름으로 읽었다. 제목만 링크로 두고 `after`로 영역을 넓혔다.

```tsx
<li className="group relative ...">
  <Link href={...} className="... after:absolute after:inset-0">{post.title}</Link>
</li>
```

### 3-4. 색은 계산해서 정한다

| 쌍 | 라이트 | 다크 |
|---|---|---|
| 본문 / 바탕 | 17.9:1 | 14.8:1 |
| 보조 글자 / 바탕 | 6.6:1 | 7.9:1 |
| 강조색 / 바탕 | 6.6:1 | 8.2:1 |

모두 WCAG AA(4.5:1)를 넘는다. 카테고리 탭의 현재 위치는 색만이 아니라 굵기와 밑줄로도 표시한다(WCAG 1.4.1).

### 3-5. 토큰만 바꿔 나머지 화면도 따라오게 한다

`--primary`, `--ring` 같은 CSS 변수를 바꿨기 때문에 로그인·글쓰기·관리자 화면은 파일을 거의 고치지 않아도 같은 색과 글꼴을 쓴다.

## 4. 트러블슈팅

### Material 3 문서가 빈 페이지로 온다

- **증상**: 페이지를 요청하면 제목만 오고 본문이 없다.
- **원인**: 본문을 자바스크립트로 그린다.
- **해결**: 브라우저로 열어 읽었다. Apple HIG는 `developer.apple.com/tutorials/data/design/...json`에 같은 내용이 있다.

### 680px이면 한글 40자라고 생각했는데 실제로는 56자였다

- **원인**: `680 ÷ 17 = 40`은 모든 글자가 정사각형일 때의 계산이다. Pretendard의 한글은 글자 크기보다 좁고, 띄어쓰기와 문장부호는 더 좁다.
- **확인**: 브라우저에서 `Range.getBoundingClientRect()`로 줄마다 글자 수를 셌다(56, 56, 57자).
- **결정**: Material 3의 40~60자 안이라 680px을 유지했다. WCAG 1.4.8(AAA)의 한글·한자권 40자 기준에는 맞지 않는다. 그 기준에 맞추면 코드 블록과 표가 너무 좁아진다.

### 개발 서버를 껐는데 계속 응답한다

- **증상**: 서버를 종료하고 4100 포트에 확인용 가짜 API를 띄웠는데 `EADDRINUSE`로 실패했다.
- **원인**: 윈도우에서는 `pnpm dev`를 종료해도 그 아래의 `nodemon`과 `ts-node`가 남을 수 있다.
- **해결**: 포트를 쓰는 프로세스의 시작 시각과 명령을 확인한 뒤 그 번호만 종료했다.

## 5. 검증

```bash
npx eslint src      # 통과
pnpm build          # 통과 (타입 검사 포함)
pnpm audit --prod   # No known vulnerabilities found
```

예시 데이터를 주는 가짜 API와 운영 빌드로 확인한 것:

- 홈·글 상세·검색: 데스크톱 라이트/다크 (검색은 다크만)
- 홈·글 상세·로그인·스켈레톤: 모바일(375px) 라이트, 홈과 글 상세는 가로 넘침 없음
- 모바일에서 헤더·탭·페이지 번호·푸터 링크의 높이 44px (로고 글자 링크는 24px)

## 6. 남은 검증 항목

- [ ] 로그인해야 보이는 화면(글쓰기, 마이페이지, 관리자)은 눈으로 확인하지 않음 — 공통 색·글꼴만 바뀌었고 빌드는 통과
- [ ] 관리자 대시보드 차트의 다크 모드 — 새 표면색에서 대비 4.5:1로 계산만 함
- [ ] 실제 배포 환경에서 글꼴 내려받기 확인

## 7. 배운 점

- 여러 디자인 시스템이 같은 말을 하는 항목(대비 4.5:1, 8px 간격, 강조색 아껴 쓰기)은 고민 없이 따라도 된다.
- 해외 문서의 숫자는 한글에 그대로 맞지 않는다. 계산으로 끝내지 말고 화면에서 재야 한다.
- 썸네일이 없는 블로그라면 카드는 장점보다 빈자리가 먼저 보인다.
