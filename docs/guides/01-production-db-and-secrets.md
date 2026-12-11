# 01. 운영 DB · 비밀키 준비

> 관련: T097 준비 단계 · 소요 20분 · 선행 조건 없음

## 왜 따로 준비하나?

- 지금 개발용 DB에는 **테스트 계정 50여 개와 테스트 글/댓글**이 쌓여 있습니다 (`p5-…@test.local`, `디버그` 등).
  이걸 그대로 운영하면 회원 목록·사이트맵·RSS에 테스트 데이터가 노출됩니다.
- 개발용 JWT 비밀키는 이미 로컬/로그에 존재했으므로, **운영용은 새로 만들어야** 합니다.
  (비밀키가 같으면 개발 환경에서 만든 토큰이 운영에서도 통과합니다.)

## 1단계. 운영 DB 만들기 (권장: 새 DB)

현재 쓰는 Prisma Postgres(클라우드, `lsh_blog`, ap-northeast-1) 기준입니다.

1. Prisma Console(<https://console.prisma.io>)에 로그인
2. 프로젝트에서 **새 데이터베이스(또는 새 프로젝트) 생성** — 이름 예: `lsh_blog_prod`, 리전은 개발용과 같은 `ap-northeast-1`
3. 연결 문자열(`postgres://…`)을 복사 → **메모장 등 임시 위치**에만 보관 (저장소·채팅에 붙여넣지 않기)

> 대안: 개발 DB를 그대로 쓰고 테스트 데이터를 지우는 방법도 있지만, 외래키 순서 때문에 지우기가 번거롭고 실수 위험이 큽니다.
> 새 DB를 만드는 쪽이 훨씬 안전하고 빠릅니다.

## 2단계. 운영 DB에 테이블 만들기

로컬 터미널에서 **일회성으로** 마이그레이션을 적용합니다. (Railway가 배포 때마다 자동으로도 실행하게 할 예정이지만,
첫 연결 확인을 로컬에서 해두면 문제 원인 분리가 쉽습니다.)

```bash
cd backend

# Windows(Git Bash) — 운영 DB 주소를 "이 명령에만" 넘긴다 (.env는 건드리지 않음)
DATABASE_URL='postgres://여기에-운영-연결문자열' pnpm exec prisma migrate deploy
```

성공하면 `All migrations have been successfully applied.` 가 나옵니다.

> `migrate deploy` vs `migrate dev`: `deploy`는 **이미 만들어진 마이그레이션 파일을 적용만** 합니다(운영용).
> `dev`는 새 마이그레이션을 만들 수 있어서 운영 DB에 쓰면 안 됩니다.

## 3단계. 운영용 비밀키 생성

```bash
# JWT 비밀키 2개 (서로 달라야 함) — 각각 한 번씩 실행해서 나온 값을 따로 보관
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# NextAuth(AUTH_SECRET)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 4) 백엔드↔프론트 내부 호출 비밀값 (INTERNAL_API_SECRET) — 백엔드와 프론트에 **같은 값**을 넣는다
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| 용도 | 넣을 곳 |
|---|---|
| 첫 번째 값 → `JWT_ACCESS_SECRET` | Railway (백엔드) |
| 두 번째 값 → `JWT_REFRESH_SECRET` | Railway (백엔드) |
| 세 번째 값 → `AUTH_SECRET` | Vercel (프론트) |

## 4단계. 준비물 체크리스트

모두 [02번 가이드](./02-deploy-backend-railway.md)에서 쓰입니다.

- [ ] 운영 `DATABASE_URL`
- [ ] 운영 `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- [ ] 운영 `INTERNAL_API_SECRET` (백엔드·프론트 **같은 값**, 32자 이상)
- [ ] 운영 `AUTH_SECRET`
- [ ] Cloudinary 3종 값 (로컬 `backend/.env`에서 복사 — 직접 열어서)
- [ ] GitHub 저장소가 최신으로 push되어 있음 (`git push`)

## 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| `Error: P1001 Can't reach database server` | 연결 문자열 오타, 또는 DB가 아직 준비 중. 콘솔에서 DB 상태 확인 후 재시도 |
| `P3009 … failed migrations` | 이전에 중간에 실패한 마이그레이션 기록. 새 빈 DB로 다시 시작하는 게 가장 간단 |
| `migrate deploy` 후에도 테이블이 없음 | `DATABASE_URL`이 다른 DB를 가리킴 — 명령 앞에 붙인 값을 다시 확인 |
