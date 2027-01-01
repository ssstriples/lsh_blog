# 08. 오픈 전 체크리스트 (관리자 · 카테고리 · 콘텐츠)

> 관련: 운영 시작 · 소요 1시간 · 선행: [03번](./03-deploy-frontend-vercel.md) 완료

## 1. 관리자 계정 만들기

관리자는 **회원가입 후 DB에서 role을 직접 승격**하는 방식입니다 (설계상 의도 — 화면에서 관리자로 가입하는 경로는 없음).

1. 운영 사이트 `/signup`에서 **본인 계정 가입** (강한 비밀번호)
2. 운영 DB에서 승격 (둘 중 하나):

**방법 A — Prisma Studio (화면으로)**
```bash
cd backend
DATABASE_URL='postgres://운영-연결문자열' pnpm exec prisma studio
# 브라우저가 열리면 User 테이블 → 내 행의 role을 ADMIN으로 변경 → Save
```

**방법 B — SQL**
```sql
UPDATE users SET role = 'ADMIN' WHERE email = '내이메일@example.com';
```

3. **로그아웃 후 다시 로그인** (role은 로그인 시 토큰에 담기므로 재로그인해야 반영) → 헤더 드롭다운에 "관리자"가 보이면 성공

> 관리자는 최소한으로: 본인 1개만. 정지/모더레이션은 `/admin/users`에서.

## 2. 카테고리 만들기

현재 **카테고리 관리 화면은 없고 API만** 있습니다. 보조 스크립트를 사용하세요.

```bash
ADMIN_API_URL=https://api.example.com \
ADMIN_EMAIL=내이메일@example.com ADMIN_PASSWORD='...' \
node scripts/admin-create-category.mjs "프로젝트 회고" "개발 환경" "백엔드=backend" "프론트엔드=frontend"
```

- `이름=slug` 형태로 URL을 영문으로 지정할 수 있습니다 (생략하면 이름이 그대로 슬러그).
- 이름 변경/삭제는 API(`PATCH/DELETE /api/admin/categories/:id`)로 해야 합니다 — 자주 필요해지면 관리자 화면을 만드는 것을 추천합니다(→ 후속 개선 후보).
- 글쓰기 화면의 카테고리 선택에 바로 나타납니다.

## 3. 첫 콘텐츠 발행

`content/posts/`에 시리즈 원고 13편이 **DRAFT**로 준비되어 있습니다. 발행은 의도적으로 수동입니다.

1. 관리자(또는 일반) 계정으로 `/posts/new`
2. 원고 `.md`의 frontmatter(`title`, `tags`, `summary`)를 참고해 제목·태그·카테고리 입력
3. 본문은 마크다운이므로 에디터에 그대로 붙여넣으면 서식이 일부만 반영될 수 있습니다 →
   **코드블록, 표, 제목 단계**를 눈으로 확인하며 다듬기 (에디터의 코드블록 언어 선택 사용)
4. 썸네일 업로드(선택) → **발행하기**
5. 시리즈 순서대로(#1 → #13) 시간차를 두고 올리면 RSS/검색 노출에 유리합니다 (하루 1~2편)

> 원고 속 링크(`./2026-…md` 같은 상대 경로)는 블로그에서 동작하지 않습니다. 발행 시 해당 글의 실제 URL(`/posts/<slug>`)로 바꾸세요.
> 원고에 **개인 정보·이메일·내부 주소**가 섞여 있지 않은지 발행 전에 한 번 읽어보세요.

## 4. 보안 마지막 점검

- [ ] `/privacy`, `/terms` 내용을 직접 읽고 시행일을 실제 공개일로 수정, 문의 이메일이 표시되는지 확인
- [ ] 운영 JWT/AUTH 비밀키가 개발과 **다른 값**
- [ ] 백엔드·프론트의 `INTERNAL_API_SECRET`이 **같은 값** (없으면 로그인 한도가 전 방문자 공유)
- [ ] 운영 DB에 `prisma migrate deploy` 적용 (`refresh_tokens` 테이블) — 배포 이전 로그인 사용자는 1회 재로그인
- [ ] 배포 후 `SEC_API_URL=… SEC_WEB_URL=… SEC_READONLY=1 node scripts/security-test.mjs` (운영은 읽기 전용: 보안 헤더·CORS) 통과
- [ ] 개발/스테이징에서 `node scripts/security-test.mjs` 전체 통과 (테스트 계정을 만들므로 운영 DB에서는 실행하지 않는다)
- [ ] `CORS_ORIGIN`에 필요한 주소만 있음 (`localhost` 없음)
- [ ] 운영 DB에 테스트 계정/글이 없음 (새 DB를 만들었다면 OK)
- [ ] Railway/Vercel/Cloudinary/Anthropic 계정에 **2단계 인증** 켬
- [ ] Anthropic·Cloudinary 대시보드에 사용량 알림/한도 설정
- [ ] GitHub: Secret scanning, Dependabot alerts 켬 ([04번](./04-github-actions-first-run.md))
- [ ] 개발 중 임시로 만든 관리자 계정이 운영 DB에 없음

## 5. 아직 사람이 확인해야 하는 접근성 항목 (선택)

자동 도구(axe-core, Lighthouse)는 통과했지만, 아래는 사람이 해봐야 합니다.

- [ ] 키보드만으로 로그인 → 글쓰기 → 발행 (Tab / Enter / Esc)
- [ ] 스크린리더(Windows 내레이터 `Win+Ctrl+Enter`)로 홈·글 상세 읽기
- [ ] 브라우저 확대 200%에서 레이아웃 깨짐 없음

## 6. 정기 운영

| 주기 | 할 일 |
|---|---|
| 매주 | Dependabot PR 확인·머지 (CI 초록일 때), Security Audit 결과 확인 |
| 매월 | Railway/Anthropic 사용 비용 확인, `/admin/comments`에서 스팸 정리 |
| 분기 | `pnpm audit` 수동 확인, 비밀키 교체 필요 여부 검토, Search Console 색인 현황 |

## 후속 개선 후보 (필수 아님)

- 관리자 카테고리 관리 화면
- 본문 마크다운 붙여넣기 → 에디터 변환
- 관리자 테이블의 모바일 레이아웃(현재는 표가 가로 스크롤)
- 에러 모니터링(Sentry 등)
