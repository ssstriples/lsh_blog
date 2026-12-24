# Phase 11: 이미지 저장소를 서버 디스크로 전환 (T130)

> 관련 태스크: `T130`, `T130-S` (구현·검증 완료), `T131`(후속·선택)
> 작업일: 2026-12-24
> 결과물 위치:
> - 저장: `backend/src/lib/uploadStorage.ts`, `backend/src/services/uploadService.ts`, `backend/src/server.ts`, `backend/src/lib/validateEnv.ts`
> - 제공: `backend/src/routes/uploadRoutes.ts`, `backend/src/app.ts`, `frontend/next.config.ts`
> - 검증: `backend/src/schemas/postSchema.ts`, `scripts/security-test.mjs`
> - 삭제: `backend/src/lib/cloudinary.ts`

---

## 1. 목표

블로그를 윈도우 PC에서 직접 운영하기로 하면서([가이드 10](../guides/10-self-host-windows-desktop.md)), 외부 서비스인 Cloudinary에 맡기던 이미지도 그 PC의 디스크에 저장한다.

작업 전에 개발 DB를 확인했더니 글 42개 중 Cloudinary 이미지를 쓰는 글이 0개였다. 옮길 데이터가 없으므로 두 방식을 함께 지원하지 않고 Cloudinary를 완전히 제거했다.

## 2. 패키지

| 패키지 | 변화 | 이유 |
|---|---|---|
| `cloudinary` | 제거 | 더 이상 쓰지 않음 |

추가한 것은 없다. 저장은 Node 기본 `fs`, 제공은 Express에 들어 있는 `express.static`으로 충분하다.

```bash
cd backend
pnpm remove cloudinary
```

---

## 3. 핵심 설계 결정과 코드

### 3-1. 글에는 도메인 없는 주소를 저장한다

업로드 API는 `/uploads/2026/12/<UUID>.png`를 돌려준다. `https://api.example.com/uploads/…`처럼 도메인을 넣으면 주소를 바꾸는 날 이미 쓴 글의 이미지가 모두 깨진다.

브라우저는 이 경로를 **프론트 주소**로 요청하고, Next가 백엔드로 전달한다.

```ts
// frontend/next.config.ts
async rewrites() {
  return [{ source: "/uploads/:path*", destination: `${uploadsOrigin}/uploads/:path*` }];
},
```

같은 도메인이 되면서 함께 단순해진 것:

- CSP `img-src`에서 외부 도메인을 뺐다 (`'self'`로 충분)
- `next/image` 허용 목록이 `localPatterns: [{ pathname: "/uploads/**", search: "" }]` 하나가 됐다
- helmet의 `Cross-Origin-Resource-Policy: same-origin`을 풀 필요가 없다

⚠️ `rewrites`의 목적지는 빌드할 때 굳는다. 백엔드 주소를 바꾸면 프론트를 다시 빌드해야 한다.

### 3-2. 남이 올린 파일을 우리 도메인에서 연다는 것

Cloudinary를 쓸 때는 이상한 파일이 올라가도 남의 도메인에서 열렸다. 이제는 블로그와 같은 도메인이라, HTML이 섞여 들어가 실행되면 로그인 세션까지 위험하다. 그래서 네 겹으로 막는다.

| 단계 | 방법 |
|---|---|
| 받을 때 | 파일 내용의 첫 바이트로 이미지인지 확인(기존), 확인된 뒤에만 디스크에 기록 |
| 이름 | 클라이언트 파일명은 버리고 UUID + **내용으로 정한 확장자** → `.html`로 저장될 수 없음 |
| 줄 때 | `nosniff` + `Content-Security-Policy: default-src 'none'; sandbox` |
| 글에 쓸 때 | 썸네일은 업로드 API가 만드는 주소와 정확히 같은 모양만 허용 (`..`, `//evil`, 다른 확장자 거부) |

### 3-3. 이미지는 전역 Rate Limit보다 먼저 처리한다

이미지 요청은 Next 서버를 거쳐 오므로 백엔드에는 모든 방문자가 **같은 IP**로 보인다. 전역 한도(15분 300회)를 적용하면 방문자 전체가 이미지 300장을 나눠 쓰게 된다. 그래서 `/uploads`를 한도보다 앞에 두었고, 없는 이미지의 404도 그 자리에서 끝낸다.

### 3-4. 디스크가 가득 차기 전에 업로드만 막는다

회원 가입이 열려 있어 누구나 업로드할 수 있다. 이미지와 PostgreSQL이 같은 디스크를 쓰면, 디스크가 가득 찼을 때 DB까지 멈춘다. 여유가 1GB(작은 디스크는 전체의 10%) 아래면 업로드를 507로 거절한다.

```ts
const { bavail, blocks, bsize } = await fs.statfs(dir);
if (bavail * bsize < Math.min(MIN_FREE_BYTES, blocks * bsize * 0.1)) {
  throw new AppError("서버 저장 공간이 부족해 …", 507);
}
```

### 3-5. 잘못된 설정은 기동할 때 드러나게 한다

- 운영에서 `UPLOAD_DIR`이 없으면 기동하지 않는다. 기본값(`backend/uploads`)은 코드 폴더 안이라 재설치 때 이미지가 함께 지워질 수 있기 때문이다.
- 기동할 때 폴더에 빈 파일을 실제로 썼다가 지운다. 윈도우의 `fs.access(W_OK)`는 폴더 권한(ACL)을 확인하지 않아 믿을 수 없다.

---

## 4. 트러블슈팅

### 새 테스트가 실패했는데 기능은 정상
- 증상: `업로드한 주소는 썸네일·본문에 쓸 수 있음` 실패. 응답은 201이고 썸네일 주소도 맞았다.
- 원인: 글 생성 응답에는 본문(`content`)이 없는데 테스트가 거기서 본문을 찾았다.
- 해결: 저장된 글을 `/api/posts/:id/edit`로 다시 읽어 비교하도록 테스트를 수정.

---

## 5. 검증 결과

| 항목 | 결과 |
|---|---|
| 백엔드·프론트 `tsc`, 변경한 프론트 파일 `eslint` | 통과 |
| 백엔드·프론트 운영 빌드 | 통과 |
| `smoke-test.mjs` | 35/35 |
| `security-test.mjs` | 전체 실행 87/88 → 위 테스트를 고친 뒤 업로드 구간만 재실행해 10/10 |
| 브라우저 (운영 빌드) | 목록 썸네일, 본문 이미지 표시 확인. 콘솔 오류 없음 |
| `UPLOAD_DIR` 누락(운영) / 쓸 수 없는 경로 | 둘 다 이유를 출력하고 기동 중단 |

## 6. 남은 검증 항목

- [ ] 디스크 여유 부족 시 507 응답 — 코드로만 확인했다. 실제로 디스크를 채워 보지는 않았다
- [ ] 운영 PC에서 LocalService 계정의 `C:\srv\uploads` 쓰기 권한
- [ ] Cloudflare Tunnel을 거친 업로드와 이미지 표시
- [ ] 에디터 화면의 업로드 버튼으로 직접 올리기 — API로만 확인했다
- [ ] **T131** 글에서 쓰지 않는 이미지 정리

## 7. 배운 점

- 외부 저장소를 없애면 저장 코드보다 **그 서비스가 대신해 주던 일**(다른 도메인으로 격리, 용량 관리, 백업)을 챙기는 것이 더 큰 작업이다.
- 프록시를 거치는 요청은 IP가 하나로 합쳐진다. 새 경로를 만들 때마다 Rate Limit이 누구 기준으로 세는지 확인해야 한다.
