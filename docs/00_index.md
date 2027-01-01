# 📚 lsh_blog 기술 문서 인덱스

> 기술 블로그 프로젝트 문서 목록. onggi-shop 문서 체계를 참고하여 구성.

## 문서 목록

| 파일 | 내용 | 상태 |
|------|------|------|
| [../요구사항명세.md](../요구사항명세.md) | 전체 진행 방향 및 요약 | ✅ 작성 |
| [../README.md](../README.md) | **프로젝트 소개·로컬 실행·사용 가이드·문서 지도** (저장소 첫 화면) | ✅ 작성 |
| [../tasks.md](../tasks.md) | 전체 구현 태스크 목록 (Phase 0~9) | ✅ 작성 |
| [01_requirements_draft.md](./01_requirements_draft.md) | 개략 요구조건 명세서 (초안) | ✅ 작성 |
| [02_tech_spec_detail.md](./02_tech_spec_detail.md) | 상세 기술 명세서 (초안) | ✅ 작성 |
| [03_db_schema_erd.md](./03_db_schema_erd.md) | DB ERD (User/Post/Category/Tag/Comment) | ✅ 작성 |
| [04_api_endpoints.md](./04_api_endpoints.md) | API 엔드포인트 목록 | ✅ 작성 |
| [05_ai_writing_pipeline.md](./05_ai_writing_pipeline.md) | AI 명세서 작성 자동화 파이프라인 | ✅ 작성 |
| [06_pages_wireframe.md](./06_pages_wireframe.md) | 페이지 와이어프레임 | ✅ 작성 |
| [guides/README.md](./guides/README.md) | **사용자 작업 가이드** — 배포·도메인·API 키 등 본인이 직접 해야 할 일 (9편: 배포 8 + 운영·로드맵 1) | ✅ 작성 |
| [dev-log/README.md](./dev-log/README.md) | 태스크별 상세 개발 이력 로그 | 🟡 진행 중 |
| [../content/posts/README.md](../content/posts/README.md) | 블로그 발행용 게시글 원고 (Markdown) | 🟡 진행 중 |

## 진행 현황

| Phase | 내용 | 상태 |
|-------|------|------|
| Phase 0 | 프로젝트 초기 세팅 | ✅ 완료 |
| Phase 1 | DB 스키마 설계 | ✅ 완료 |
| Phase 2 | 인증 시스템 (백엔드 + 프론트엔드 NextAuth) | ✅ 완료 |
| Phase 3 | 게시글 시스템 (CRUD API + 목록/상세 + 작성/수정 에디터 + 모더레이션) | ✅ 완료 |
| Phase 4 | 댓글 시스템 (대댓글 트리 + 게스트 댓글 + 모더레이션) | ✅ 완료 |
| Phase 5 | 검색 & 좋아요 & 관리자 대시보드/회원 관리 | ✅ 완료 |
| Phase 6 | AI 명세서 파이프라인 | 🟡 구현 완료 — T087(실제 키로 실행 후 사용기 발행) 남음 |
| Phase 7 | SEO & 마무리 UI (메타/OG/sitemap/RSS/JSON-LD, 반응형·접근성·Lighthouse) | ✅ 완료 |
| Phase 8 | 배포 & CI/CD | 🟡 코드·설정 준비 완료(CI/보안 감사/스모크 도구) — 실제 배포는 [guides/](./guides/README.md) 따라 진행 |
| Phase 9 | 보안 점검 후속 조치 (2026-12-09 전체 점검 → T102~T120: 로그인 Rate Limit 방문자별 분리·HTML sanitize 강화·오픈 리다이렉트·보안 헤더/CSP·리프레시 토큰 회전/폐기 등) | ✅ 구현·검증 완료 — T118(시크릿 교체 판단, 사용자)·T120(선택) 남음. [dev-log](./dev-log/2026-12-09_phase9_security-hardening.md) |
| Phase 10 | 전체 비평 2회와 후속 수정 (T121~T128: 세션 유지·글 유실 방지·한글 주소·답글 깊이 상한·읽기/모바일 화면) | ✅ 구현·검증 완료 — T128(후속) 남음. [dev-log](./dev-log/2026-12-24_phase10_full-review-fixes.md) |
| Phase 12 | 회원 탈퇴와 약관 (T132~T134: 회원 탈퇴·개인정보처리방침·이용약관·semver 패치) | ✅ 구현·검증 완료 — 약관 검토와 문의 이메일 입력(사용자) 남음. [dev-log](./dev-log/2027-01-01_phase12_account-withdrawal-legal.md) |
| Phase 13 | 디자인 개편 (T135~T137: 공통 스타일·목록형 홈·글 상세와 댓글) | ✅ 구현 완료 — 로그인해야 보이는 화면의 눈 확인 남음. [dev-log](./dev-log/2027-01-02_phase13_design-system-redesign.md) |
