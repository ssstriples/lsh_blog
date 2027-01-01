# Phase 12: 회원 탈퇴와 개인정보처리방침·이용약관 (T132~T134)

> 관련 태스크: `T132`~`T134-S`
> 작업일: 2027-01-01
> 결과물 위치:
> - 백엔드: `backend/src/services/accountService.ts`, `backend/src/controllers/accountController.ts`, `backend/src/routes/userRoutes.ts`, `backend/src/middlewares/authRateLimiter.ts`
> - 프론트: `frontend/src/app/my/account/`, `frontend/src/components/account/`, `frontend/src/lib/actions/withdrawAccount.ts`, `frontend/src/app/{privacy,terms}/`, `frontend/src/components/layout/footer.tsx`
> - 검증: `scripts/security-test.mjs`
> - 설계: [`docs/superpowers/specs/2027-01-01-account-withdrawal-design.md`](../superpowers/specs/2027-01-01-account-withdrawal-design.md)

---

## 1. 목표

회원가입을 누구나 할 수 있게 열어 둔 채 공개한다. 이메일을 수집하는데 탈퇴 방법과 처리방침이 없었으므로 공개 전에 만든다.

## 2. 설치 패키지

새로 설치한 패키지는 없다. `pnpm.overrides`로 간접 의존성의 버전만 올렸다.

| 위치 | 추가한 값 | 이유 |
|---|---|---|
| `backend/package.json` | `"semver@7": "^7.8.6"` | `jsonwebtoken` 아래의 ReDoS 취약점(moderate) |
| `frontend/package.json` | `"semver@6": "^6.3.2"`, `"semver@7": "^7.8.6"` | `next → styled-jsx → @babel/core` 아래의 같은 취약점 |

메이저 버전별로 따로 지정했다. `"semver": "^7.8.6"` 하나로 쓰면 6.x를 기대하는 `@babel/core`까지 7.x로 바뀐다.

## 3. 핵심 설계 결정

### 3-1. 계정 행은 남기고 개인정보만 지운다

글·댓글이 `authorId`/`userId`로 계정을 참조하고, 탈퇴한 회원의 공개 글은 남기기로 했다(사용자 결정). 그래서 행을 삭제하지 않고 익명화한다.

```ts
data: {
  email: `withdrawn-${userId}@deleted.invalid`,
  name: WITHDRAWN_USER_NAME, // "탈퇴한 회원"
  password: null,
  provider: null,
  providerId: null,
  deletedAt: now,
}
```

- 이름을 DB에서 바꾸면 글·댓글·검색·RSS·OG 이미지가 모두 같은 값을 읽으므로 화면마다 분기할 필요가 없다.
- `email`은 unique라 비울 수 없다. `.invalid`는 실제로 존재할 수 없도록 예약된 최상위 도메인이라 남의 주소와 겹치지 않는다.
- 원래 이메일이 비워져 재가입할 수 있다. 새 계정이므로 예전 글과 연결되지 않는다.
- 기존 `deletedAt` 컬럼을 그대로 써서 **마이그레이션이 필요 없다**.

### 3-2. 비공개 글은 함께 삭제한다

작성자가 사라지면 아무도 볼 수 없는 글이라 남길 이유가 없다. 기존 글 삭제와 같은 소프트 삭제를 쓴다.

### 3-3. 비밀번호가 틀리면 401이 아니라 400

프론트의 `apiFetch`는 401을 "토큰이 낡았다"로 보고 새 토큰으로 다시 요청한다. 비밀번호 오류를 401로 주면 같은 요청이 한 번 더 갈 수 있다.

### 3-4. 탈퇴와 캐시 삭제를 서버 액션 하나로 묶는다

글 상세는 ISR로 캐시되어 작성자 이름이 HTML에 박혀 있다. 브라우저가 탈퇴 API를 부른 뒤 캐시를 따로 지우면, 그사이 탭이 닫히거나 세션이 끊겼을 때 예전 닉네임이 계속 남는다. 그래서 `withdrawAccount` 서버 액션이 탈퇴 → 캐시 무효화를 이어서 처리한다.

### 3-5. 막아 둔 것

| 대상 | 처리 | 이유 |
|---|---|---|
| 관리자 | 403 | 실수로 관리자가 사라지는 것 방지 |
| 정지 계정 | 403 | 탈퇴 후 같은 이메일로 재가입해 정지를 피하는 것 방지 |
| 비밀번호 대입 | 계정당 15분에 실패 10회 | 탈취한 Access Token으로 비밀번호를 알아내는 것 방지 |
| 동시에 두 번 탈퇴 | 두 번째는 401 | `deletedAt: null` 조건부 업데이트 |

### 3-6. 처리방침은 코드에서 확인한 사실만 적는다

수집 항목을 스키마·쿠키·로그 코드에서 확인해 적었다. 삭제한 글이 DB에 남을 수 있다는 점, Cloudinary 이미지가 자동으로 지워지지 않는다는 점, 로그인 시도 이메일이 로그에 남는다는 점도 그대로 밝혔다.
저장소가 공개되어 있어 문의 이메일은 코드에 적지 않고 `NEXT_PUBLIC_CONTACT_EMAIL`로 받는다.

## 4. 트러블슈팅

### 수정 스크립트가 실행되지 않았는데 타입체크가 통과함

- **증상**: Python으로 파일을 수정한 뒤 `tsc`가 통과했는데, `git status`에는 바뀐 파일이 없었다.
- **원인**: PC에 Python이 없고, `python` 명령은 Microsoft Store로 안내하는 빈 실행 파일이었다. 오류 없이 `Python`만 출력하고 끝나서 수정 전 코드로 타입체크가 통과했다.
- **해결**: Node 스크립트로 다시 적용하고 `git status`로 바뀐 파일을 확인한 뒤 검사했다.

## 5. 검증

```bash
pnpm -C backend build && pnpm -C frontend lint && pnpm -C frontend build
SEC_API_URL=http://localhost:4101 SEC_WEB_URL=http://localhost:3000 SEC_INTERNAL_SECRET=... node scripts/security-test.mjs
# 결과: ✅ 92 통과 / ❌ 0 실패  (78 → 92)
```

브라우저로 확인한 것: 틀린 비밀번호 안내, 탈퇴 후 로그아웃과 홈 이동, 이 브라우저의 본인 원고만 삭제, 캐시된 글·작성자 페이지·RSS에서 예전 닉네임 제거, 모바일 폭(375px)에서 처리방침 화면이 넘치지 않음.

## 6. 남은 검증 항목

- [ ] 처리방침·이용약관 내용 검토와 시행일 수정 (사용자) — 법률 검토를 받은 문서가 아니다
- [ ] Vercel에 `NEXT_PUBLIC_CONTACT_EMAIL` 입력 후 표시 확인 (사용자)
- [ ] 실제 Vercel 환경에서 탈퇴 후 캐시가 지워지는지 확인
- [ ] 관리자 계정의 탈퇴 차단(403)은 코드로만 확인 — 로컬 관리자 계정으로 시험하지 않음

## 7. 배운 점

- 탈퇴는 "행 삭제"가 아니라 "무엇을 지우고 무엇을 남길지"를 정하는 일이다.
- 캐시가 있으면 DB에서 지운 것만으로는 화면에서 사라지지 않는다.
- 검사가 통과했다면, 그 검사가 바뀐 코드를 본 것인지도 확인해야 한다.
