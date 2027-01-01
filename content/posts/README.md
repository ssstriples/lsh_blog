# ✍️ 블로그 게시글 원고 (Markdown)

> 이 폴더는 실제로 `lsh_blog` 사이트에 발행할 게시글의 **Markdown 원고**를 보관합니다.
> 나중에 관리자 페이지(TipTap 에디터)에서 이 내용을 불러오거나,
> 마이그레이션 스크립트로 DB의 `Post.content`에 넣는 용도로 사용합니다.

## 작성 규칙

### 1. 파일명
`YYYY-MM-DD-slug-형식-제목.md`

### 2. Frontmatter (문서 최상단 메타데이터)

```yaml
---
title: "게시글 제목"
slug: "url-에-들어갈-slug"
date: "YYYY-MM-DD"
category: "카테고리명"
tags: ["태그1", "태그2"]
status: "DRAFT" # DRAFT | PUBLISHED
summary: "목록 페이지에 보여줄 한 줄 요약"
---
```

### 3. 글쓰기 원칙 (초보자 친화)

- 전문 용어가 나오면 **바로 다음 줄이나 인용구(`>`)로 짧게 풀이**를 덧붙인다.
- "왜 이 기술/방법을 선택했는지"를 반드시 설명한다 (단순 나열 금지).
- 실행한 명령어, 실제 코드 diff, 마주친 에러와 해결 과정을 그대로 남긴다 (트러블슈팅 섹션).
- 시리즈물은 글 마지막에 "다음 편 예고"를 남겨 연속성을 준다.
- `docs/dev-log/`의 상세 개발 로그를 기반으로 하되, 독자가 읽기 편하도록 다듬어서 재구성한다.

## 게시글 목록

| 파일 | 제목 | 상태 |
|------|------|------|
| [2026-08-07-build-my-blog-01-dev-environment-nextjs-setup.md](./2026-08-07-build-my-blog-01-dev-environment-nextjs-setup.md) | 기술 블로그를 직접 만들어보자 #1 — 개발 환경부터 Next.js 다크모드까지 | DRAFT |
| [2026-08-07-build-my-blog-02-express-backend-security-middlewares.md](./2026-08-07-build-my-blog-02-express-backend-security-middlewares.md) | 기술 블로그를 직접 만들어보자 #2 — Express 서버에 보안 미들웨어 5종 세트 붙이기 | DRAFT |
| [2026-08-07-build-my-blog-03-postgresql-prisma-setup.md](./2026-08-07-build-my-blog-03-postgresql-prisma-setup.md) | 기술 블로그를 직접 만들어보자 #3 — Prisma로 데이터베이스 연결하기 | DRAFT |
| [2026-08-07-build-my-blog-04-jwt-auth-signup-login.md](./2026-08-07-build-my-blog-04-jwt-auth-signup-login.md) | 기술 블로그를 직접 만들어보자 #4 — 회원가입/로그인 API와 JWT 인증 만들기 | DRAFT |
| [2026-08-10-build-my-blog-05-post-crud-ownership-authorization.md](./2026-08-10-build-my-blog-05-post-crud-ownership-authorization.md) | 기술 블로그를 직접 만들어보자 #5 — 내 글은 나만 수정할 수 있게, 소유권 검증 만들기 | DRAFT |
| [2026-08-10-build-my-blog-06-frontend-auth-nextauth.md](./2026-08-10-build-my-blog-06-frontend-auth-nextauth.md) | 기술 블로그를 직접 만들어보자 #6 — NextAuth로 로그인 화면 붙이기 | DRAFT |
| [2026-08-14-build-my-blog-07-categories-tags-korean-slug-bug.md](./2026-08-14-build-my-blog-07-categories-tags-korean-slug-bug.md) | 기술 블로그를 직접 만들어보자 #7 — 카테고리/태그 API와 '한글 슬러그가 사라지는' 버그 | DRAFT |
| [2026-08-10-build-my-blog-07-image-upload-cloudinary-multer.md](./2026-08-10-build-my-blog-07-image-upload-cloudinary-multer.md) | 기술 블로그를 직접 만들어보자 #7 — 에디터에 이미지 올리기, Cloudinary와 multer | DRAFT |
| [2026-09-04-build-my-blog-08-post-list-detail-frontend.md](./2026-09-04-build-my-blog-08-post-list-detail-frontend.md) | 기술 블로그를 직접 만들어보자 #8 — 목록은 실시간으로, 상세는 ISR로 | DRAFT |
| [2026-10-31-build-my-blog-09-tiptap-editor-autosave.md](./2026-10-31-build-my-blog-09-tiptap-editor-autosave.md) | 기술 블로그를 직접 만들어보자 #9 — TipTap 에디터와 '날아가지 않는' 글쓰기 화면 | DRAFT |
| [2026-10-31-build-my-blog-10-comment-system.md](./2026-10-31-build-my-blog-10-comment-system.md) | 기술 블로그를 직접 만들어보자 #10 — 대댓글, 게스트 댓글, 그리고 스팸 막기 | DRAFT |
| [2026-10-31-build-my-blog-11-search-likes-dashboard.md](./2026-10-31-build-my-blog-11-search-likes-dashboard.md) | 기술 블로그를 직접 만들어보자 #11 — 검색, 좋아요, 그리고 숫자가 맞는 대시보드 | DRAFT |
| [2026-10-31-build-my-blog-12-ai-writing-pipeline.md](./2026-10-31-build-my-blog-12-ai-writing-pipeline.md) | 기술 블로그를 직접 만들어보자 #12 — AI로 명세서와 글 초안 쓰기, 그리고 API 키 없이 테스트하기 | DRAFT (실사용 결과 보강 후 발행 — T087) |
| [2026-12-04-build-my-blog-13-seo-og-image-accessibility.md](./2026-12-04-build-my-blog-13-seo-og-image-accessibility.md) | 기술 블로그를 직접 만들어보자 #13 — 검색에 잘 보이고, 누구나 읽을 수 있는 블로그 만들기 (SEO · OG 이미지 · 접근성) | DRAFT |
| [2026-12-04-build-my-blog-14-deploy-prep-ci-security-audit.md](./2026-12-04-build-my-blog-14-deploy-prep-ci-security-audit.md) | 기술 블로그를 직접 만들어보자 #14 — 배포 전에 꼭 해봐야 할 것들: 안 켜지는 서버, 위조되는 IP, 치명적 취약점 | DRAFT |
| [2026-12-09-build-my-blog-15-security-hardening.md](./2026-12-09-build-my-blog-15-security-hardening.md) | 기술 블로그를 직접 만들어보자 #15 — 내 블로그를 직접 공격해 보고 구멍을 막은 기록 (보안 점검) | DRAFT |
| [2026-12-24-build-my-blog-16-expert-review.md](./2026-12-24-build-my-blog-16-expert-review.md) | 기술 블로그를 직접 만들어보자 #16 — 까다로운 리뷰어에게 두 번 혼나고 고친 것들 | DRAFT |
| [2027-01-01-build-my-blog-17-account-withdrawal-privacy.md](./2027-01-01-build-my-blog-17-account-withdrawal-privacy.md) | 기술 블로그를 직접 만들어보자 #17 — 회원 탈퇴는 '삭제'가 아니었다 (탈퇴 기능과 개인정보처리방침) | DRAFT |
| [2027-01-02-build-my-blog-18-design-system-redesign.md](./2027-01-02-build-my-blog-18-design-system-redesign.md) | 기술 블로그를 직접 만들어보자 #18 — 디자인 감각이 없어서 공식 문서를 읽었다 | DRAFT |
