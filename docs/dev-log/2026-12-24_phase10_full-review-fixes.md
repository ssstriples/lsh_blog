# Phase 10: 전체 비평 2회와 후속 수정 (T121~T128)

> 관련 태스크: `T121`~`T127` (구현·검증 완료), `T128`(후속)
> 작업일: 2026-12-24
> 결과물 위치:
> - 세션/로그인: `frontend/src/lib/{auth,api}.ts`, `frontend/src/proxy.ts`, `frontend/src/components/layout/{session-guard,providers}.tsx`, `frontend/src/app/login/page.tsx`
> - 에디터: `frontend/src/components/write/PostEditor.tsx`, `frontend/src/store/draftStore.ts`, `frontend/src/hooks/usePostMutations.ts`
> - 읽기 화면: `frontend/src/app/globals.css`, `frontend/src/lib/renderPostContent.ts`, `frontend/src/components/post/*`, `frontend/src/components/common/Pagination.tsx`, `frontend/src/app/{not-found,error}.tsx`
> - 백엔드: `backend/src/services/{refreshTokenService,commentService,postService,tagService}.ts`, `backend/src/middlewares/authMiddleware.ts`, `backend/src/lib/{slug,sanitizeHtml}.ts`, `backend/src/schemas/postSchema.ts`
> - 검증: `scripts/security-test.mjs`, `scripts/smoke-test.mjs`, `.github/workflows/ci.yml`

---

## 1. 목표

배포 전에 프로젝트 전체를 디자인·로직·보안·사용자 편의성 관점에서 까다롭게 비평받고 고친다.
작성자가 아닌 별도 에이전트 2명(로직·보안 / 디자인·편의성)이 읽기 전용으로 검토하고, 지적은 **코드로 사실인지 확인한 뒤** 반영했다. 이 과정을 **2회만** 진행했다.

| 회차 | 로직·보안 | 디자인·편의성 | 성격 |
|---|---|---|---|
| 1차 | 15건 | 15건 | 기존 코드의 문제 |
| 2차 | 5건 | 10건 | 1차 수정이 만든 문제와 남은 문제 (2건은 두 리뷰어가 겹침) |

지적 45건 전체와 처리 결과는 [비평 지적 목록](./2026-12-24_phase10_review-findings.md)에 따로 정리했다.

## 2. 설치 패키지

없음. 의존성은 그대로다.

---

## 3. 핵심 설계 결정과 코드

### 3-1. 토큰은 "저장할 수 있는 곳"에서만 미리 갱신한다 (T121)

**문제**: Access Token은 15분짜리인데 화면이 가진 토큰은 갱신되지 않아, 15분 넘게 글을 쓰면 저장이 401로 실패했다.

**결정**: 브라우저가 4분마다 세션을 다시 읽고(`refetchInterval`), 서버는 만료 5분 전부터 갱신한다. 단, NextAuth 인스턴스를 둘로 나눴다.

```ts
// frontend/src/lib/auth.ts
export const { handlers, auth } = NextAuth(createAuthConfig(REFRESH_LEEWAY_MS)); // 라우트·proxy: 쿠키 저장 가능
export const { auth: readSession } = NextAuth(createAuthConfig(0));              // 서버 컴포넌트·액션: 저장 불가
```

**왜 나눴나**: 서버 컴포넌트와 서버 액션에서는 NextAuth가 쿠키를 다시 쓰지 못한다. 거기서 1회용 리프레시 토큰을 회전하면 새 토큰은 버려지고, 브라우저에 남은 옛 토큰은 10초 뒤 "재사용"으로 감지되어 로그아웃된다. 글을 저장할 때마다 서버 액션(`revalidatePostPages`)이 실행되므로 하나로 두면 실제로 자주 터질 구조였다.

갱신 결과는 `ok / rejected(401) / unavailable(네트워크·5xx)`로 나눠, 서버가 잠깐 내려간 것만으로 로그아웃되지 않게 했다.

### 3-2. 세션 조회 실패는 로그아웃이 아니다 (T121)

next-auth의 `useSession()`은 `/api/auth/session` 요청이 한 번만 실패해도 세션을 `null`로 바꾸고, 그 뒤에는 폴링도 탭 복귀도 다시 묻지 않는다(`next-auth/react.js`의 `_getSession`에서 확인).

- `SessionGuard`가 직접 다시 물어 "200 + null"(진짜 로그아웃)과 "응답 없음"을 구분하고, 로그인 상태면 `getSession()`으로 Provider를 되살린다.
- 에디터는 세션이 아니라 **마지막으로 확인된 사용자 id**로 원고 키를 만든다. 세션이 사라져도 자동저장은 계속된다.

### 3-3. 원고 복원은 처음 한 번만 (T122)

1차에서 "복원 여부를 고르기 전에는 입력을 막는" `inert`를 넣었는데, 2차 비평이 회귀를 찾았다. 저장이 성공하면 서버가 새 `post`를 내려주고, 복원 검사 effect가 `initialSnapshot`에 의존해 다시 실행되면서 **아직 지워지지 않은 옛 자동저장본**을 띄우고 편집기를 잠갔다. "불러오기"를 누르면 방금 쓴 글이 옛 글로 돌아갔다.

```ts
if (saved && toSnapshot(saved) !== lastSnapshotRef.current) setRestoreCandidate(saved);
// ...
}, [draftKey]); // initialSnapshot에 의존하지 않는다
```

### 3-4. 저장이 끝난 뒤의 실패는 저장 실패가 아니다 (T122)

`useMutation`의 `onSuccess`에서 던진 예외는 mutation 실패로 처리된다. 캐시 무효화가 실패하면 저장은 됐는데 "실패"로 보이고, 새 글에서 다시 누르면 글이 두 개 생겼다. 무효화만 `try/catch`로 감싸고 "공개 페이지 반영이 늦을 수 있다"고 알린다.

### 3-5. 백엔드 (T123)

- **답글 깊이 상한 5단계**: 끝없이 이어 달면 재귀 트리가 깊어져 댓글 조회가 멈출 수 있었다. 상한을 넘는 답글은 거부하지 않고 바로 위 댓글의 형제로 붙인다(사용자에게는 답글이 그대로 달린다).
- **`optionalAuth`**: 토큰이 있는데 무효하면 401. 전에는 조용히 비회원으로 취급해 만료된 회원에게 "닉네임을 입력하세요"가 나왔다.
- **토큰 회전**: 폐기와 발급을 한 트랜잭션으로 묶고, 10초 유예는 체인에 살아 있는 토큰이 있을 때만 준다(회전 직후 로그아웃하면 옛 토큰으로 되살릴 수 있었다).
- **조회 기록**: `viewCount`만 올리고 `updatedAt`은 그대로(전에는 조회할 때마다 사이트맵의 수정일이 바뀌었다).
- **sanitize**: `class`는 `language-*`만 허용. 사이트의 Tailwind 클래스(`fixed inset-0`)를 빌려 화면을 덮는 링크를 만들 수 있었다.

### 3-6. 프록시의 404를 믿지 않는다 (T124)

상세 페이지가 `generateStaticParams`로 실제 ISR이 되면서, 앞단 프록시가 준 404도 "없는 글"로 캐시될 수 있게 됐다. `apiFetch`는 우리 응답 형식(`success: false`)이 아니면 502로 다룬다. ISR은 오류가 나면 기존 페이지를 유지한다.

---

## 4. 트러블슈팅

### 한글 태그·카테고리 페이지가 항상 비어 있음
- 원인: `params.slug`는 퍼센트 인코딩된 채로 온다. 그대로 다시 인코딩해 API를 호출해 이중 인코딩됐다.
- 해결: 페이지에서 한 번 풀고(`safeDecode`), 링크를 만들 때만 인코딩한다.

### 로그인 실패 문구가 `Configuration`
- 원인: Auth.js는 `authorize()`의 일반 `Error`를 숨긴다. 코드 주석의 "메시지가 그대로 전달된다"는 설명이 틀렸다.
- 해결: `CredentialsSignin`을 상속해 `code`로 이유를 전달하고 화면이 문구로 바꾼다.

### 글꼴이 적용되지 않음
- 원인: `--font-sans: var(--font-sans)`가 자기 자신을 가리켰다.
- 해결: Geist 변수와 운영체제별 한글 글꼴을 직접 나열했다.

### 코드 블록에 `$'`가 있으면 본문이 깨짐
- 원인: `String.replace`의 두 번째 인자가 문자열이면 `$'`를 치환 패턴으로 해석한다.
- 해결: `replace(full, () => highlighted)`.

### CI 타입체크가 깨끗한 환경에서 실패
- 에러: `error TS2304: Cannot find name 'PageProps'`
- 원인: `PageProps`/`LayoutProps`는 Next가 생성하는 전역 타입이라, `.next`가 없는 CI에는 없다.
- 해결: `pnpm exec next typegen && pnpm exec tsc --noEmit`

### 새 보안 테스트가 429로 실패
- 원인: 스모크 테스트 직후 1분 안에 실행해 댓글 한도(IP당 10회/분)를 나눠 썼다. 게다가 실패하면 바로 빠져나가 **테스트 글이 공개 상태로 남았다**.
- 해결: 요청 수를 줄이고, 실패해도 글 삭제까지 진행하게 했다.

---

## 5. 검증

- [x] backend/frontend `tsc`, `eslint`, 양쪽 운영 빌드 통과
- [x] `smoke-test.mjs` 35/35, `security-test.mjs` 78/78 (로컬, 컴파일된 백엔드 + `next start`)
- [x] 브라우저: 로그인 실패 문구 3종(비밀번호 오류·한도 초과·서버 연결 실패)
- [x] 브라우저: 자동저장 → 추가 입력 → 임시저장 후 잠기지 않고 최신 내용 유지
- [x] 브라우저: 세션 조회 실패 중에도 자동저장되고, 복구되면 로그인 상태도 돌아옴
- [x] 브라우저 375px: 편집기·홈·404·표와 코드가 있는 글에서 가로 넘침 없음

### 남은 검증 항목
- [ ] 정지된 계정의 로그인 문구 (코드만 확인)
- [ ] 15분을 실제로 기다리는 토큰 자동 갱신 (코드와 짧은 실패·복구만 확인)
- [ ] 실제 iPhone에서 댓글 입력 시 확대되지 않는지
- [ ] 관리자 화면과 AI 초안 버튼은 관리자 계정으로 확인하지 못함
- [ ] CI 수정은 push 후 GitHub에서 확인

### 하지 않기로 한 것 (T128)
- 새 글 탭 두 개가 같은 원고 보관함(`<사용자>:new`)을 공유하는 문제: 보관 방식을 바꿔야 해서 출시 후로 미뤘다.
- 댓글 목록 페이지 나누기, 발행/비공개 버튼 확인창, 카드 안 태그 링크

## 6. 배운 점

- **고친 코드도 비평받아야 한다.** 2차 지적 중 가장 위험한 것은 1차에서 원고를 보호하려고 넣은 잠금이 만든 문제였다.
- **라이브러리가 실패를 어떻게 표현하는지 확인한다.** next-auth는 "모름"과 "로그아웃"을 둘 다 `null`로 표현한다.
- **테스트도 뒷정리까지가 테스트다.** 중간에 빠져나가는 `return` 하나가 공개 글을 남겼다.
