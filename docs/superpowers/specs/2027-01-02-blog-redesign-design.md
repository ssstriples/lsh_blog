# 블로그 디자인 개편 설계 (2027-01-02)

## 목적

공식 디자인 시스템 문서를 근거로 블로그 디자인을 개편한다. 지금 홈은 썸네일 없는 글이 빈 카드처럼 보이고,
무채색뿐이라 링크와 주요 버튼이 드러나지 않으며, 한글 웹폰트가 없어 기기마다 글꼴이 다르다.

## 접근 방식

| 방식 | 장점 | 단점 |
|---|---|---|
| **A. 읽기 중심 목록형 (사용자 선택)** | 썸네일이 없어도 완성돼 보이고 긴 제목이 잘리지 않음 | 첫인상이 차분함 |
| B. 카드형 | 지금 구조와 비슷하고 시각적으로 풍부함 | 글마다 썸네일이 있어야 보기 좋음 |
| C. 문서형(왼쪽 메뉴) | 글이 많을 때 찾기 쉬움 | 글이 적으면 비어 보이고 모바일 메뉴가 따로 필요함 |

## 공통 규칙과 근거

| 항목 | 값 | 근거 |
|---|---|---|
| 본문 | 17px, 줄 간격 1.75 | [KRDS](https://www.krds.go.kr/html/site/style/style_03.html), [shadcn/ui](https://ui.shadcn.com/docs/components/typography) |
| 본문 폭 | 680px (실측: 띄어쓰기 포함 한 줄 약 56자) | 40~60자를 권하는 [Material 3](https://m3.material.io/foundations/layout/breakpoints/overview). [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)(AAA)의 한글·한자권 40자에는 미치지 못함 — 코드 블록과 표가 너무 좁아져 680px로 결정 |
| 글꼴 | Pretendard (npm `pretendard`, 자체 호스팅) | KRDS가 Pretendard GOV를 표준으로 사용 |
| 강조색 | 링크·주요 버튼·현재 위치에만 파란색 | [IBM Carbon](https://carbondesignsystem.com/elements/typography/overview/), [Ant Design](https://ant.design/docs/spec/colors) |
| 대비 | 글자 4.5:1 이상, 본문 7:1 목표 | [Apple](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Atlassian](https://atlassian.design/foundations/color), [Ant Design](https://ant.design/docs/spec/font) |
| 다크 모드 | 바탕 `#161616`, 위에 뜬 요소일수록 밝게 | [Carbon](https://carbondesignsystem.com/elements/color/overview/), [Atlassian](https://atlassian.design/foundations/elevation), [Material UI](https://mui.com/material-ui/customization/dark-mode/) |
| 터치 영역 | 44px | [Apple](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Fluent 2](https://fluent2.microsoft.design/layout) |
| 간격 | 8px 단위 (작은 간격은 4px) | [Carbon](https://carbondesignsystem.com/elements/spacing/overview/), [Atlassian](https://atlassian.design/foundations/spacing), [Ant Design](https://ant.design/docs/spec/layout) |
| 로딩 | 글 모양 스켈레톤 | [shadcn/ui](https://ui.shadcn.com/docs/components/skeleton), [Material UI](https://mui.com/material-ui/react-skeleton/) |

## 화면

- **홈·카테고리·태그·작성자**: 680px 한 줄 목록. 항목은 `카테고리 · 날짜 · 작성자` → 제목 → 태그 순서이고, 썸네일이 있는 글만 오른쪽에 작게 보인다
- **카테고리 메뉴**: 알약 버튼 대신 밑줄 탭. 현재 위치를 색만이 아니라 굵기와 밑줄로도 알린다
- **검색**: 같은 폭과 같은 목록 모양, 스켈레톤
- **글 상세**: 본문 17px/680px, 링크 파란색, 태그 터치 영역 확대. 왼쪽 목차는 그대로 둔다
- **댓글**: 본문 16px, 스켈레톤
- **로그인·글쓰기·관리자**: 공통 색·글꼴·버튼만 따라 바뀐다

## 하지 않는 것

백엔드 변경, 목록의 글 요약(목록 API에 없음), 로고·공유 이미지 변경, 관리자·글쓰기 화면의 구조 변경

## 구현 순서

1. `pretendard` 설치, `globals.css` 토큰, 공통 버튼·입력칸
2. `PostCard`/`PostGrid` → `PostListItem`/`PostList`, 스켈레톤, 카테고리 탭, 홈
3. 검색, 글 상세, 댓글
4. 브라우저 확인(라이트·다크·모바일), 타입체크·린트·빌드
