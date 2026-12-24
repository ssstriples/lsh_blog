# 02. 백엔드 배포 (Railway)

> 관련: **T097** · 소요 40분 · 선행: [01번](./01-production-db-and-secrets.md) · 비용: 월 $5부터 (Hobby 플랜, 사용량 과금)
> ⚠️ 호스팅 화면의 메뉴 이름은 바뀔 수 있습니다. 아래는 개념 순서를 따라가세요.

## 먼저 알아둘 것

- 백엔드 폴더는 `backend/` 입니다. 모노레포(한 저장소에 프론트+백엔드)이므로 **Root Directory를 `backend`로 지정**해야 합니다.
- 이미 코드에 반영된 것: `pnpm build`(= prisma generate + tsc + tsc-alias), `pnpm start`(= `node dist/server.js`),
  `pnpm db:deploy`(= prisma migrate deploy), 프록시 신뢰 설정(`trust proxy`), stdout 로그.
- 대체 호스팅(Render, Fly.io 등)도 **같은 명령/환경변수**로 동작합니다. 아래 값만 옮겨 쓰세요.

## 1단계. 프로젝트 만들기

1. <https://railway.com> 가입(GitHub 로그인) → **New Project → Deploy from GitHub repo → `lsh_blog`**
2. 생성된 서비스를 열고 **Settings**에서:

| 항목 | 값 |
|---|---|
| Root Directory | `backend` |
| Build Command | `pnpm build` |
| Start Command | `pnpm start` |
| Pre-deploy Command (있다면) | `pnpm db:deploy` — 배포 직전에 새 마이그레이션을 자동 적용 |
| Healthcheck Path | `/health` |
| Watch Paths (있다면) | `/backend/**` — 프론트만 바뀐 커밋에는 백엔드를 재배포하지 않음 |

> Pre-deploy 항목이 없는 플랜/화면이면: 새 마이그레이션이 생길 때마다 [01번 2단계](./01-production-db-and-secrets.md)의
> 로컬 명령을 직접 실행하면 됩니다.
> `prisma` CLI는 devDependencies라서, 빌드/배포 단계에서 devDependencies 설치가 꺼져 있으면 `prisma: not found`가 납니다 → 막혔을 때 표 참고.

## 2단계. 환경변수 입력 (Variables 탭)

[README의 백엔드 표](./README.md#환경변수-한눈에-보기)를 보고 입력합니다. 최소 구성:

```
NODE_ENV=production
DATABASE_URL=<01번에서 만든 운영 DB>
JWT_ACCESS_SECRET=<운영용 새 값>
JWT_REFRESH_SECRET=<운영용 새 값, 위와 다름>
INTERNAL_API_SECRET=<01번 가이드에서 만든 값 — Vercel(프론트)에도 똑같이 넣는다. 없으면 운영 서버가 기동하지 않는다>
CORS_ORIGIN=https://임시-또는-최종-프론트-주소
UPLOAD_DIR=/data/uploads
```

- ⚠️ **`UPLOAD_DIR`에는 볼륨(Volume)이 꼭 필요합니다.** 서비스에 볼륨을 추가하고 마운트 경로를 `/data`로 지정하세요. 볼륨이 없으면 재배포할 때마다 업로드한 이미지가 **모두 사라집니다.**

- `PORT`는 **넣지 않습니다** (Railway가 주입). 앱은 주입된 값을 그대로 씁니다.
- `CORS_ORIGIN`은 프론트 주소를 아직 모르면 **일단 임시 값**(예: `https://example.com`)으로 두고,
  [03번](./03-deploy-frontend-vercel.md)에서 프론트 주소가 정해지면 **바꾼 뒤 백엔드를 재배포**하세요.
  주소 끝에 `/`를 붙이지 않습니다. 여러 개는 쉼표로: `https://a.com,https://www.a.com`
- 도메인 연결 전이라면 임시로 `GUEST_COOKIE_SAMESITE=none` 추가 ([05번](./05-custom-domain-https.md) 참고).

## 3단계. 공개 주소 만들기

**Settings → Networking → Generate Domain** → `https://xxxx.up.railway.app` 같은 주소가 생깁니다.
이 주소가 프론트의 `NEXT_PUBLIC_API_URL` 값입니다 (`https://` 포함, 끝에 `/` 없음).

## 4단계. 동작 확인

```bash
curl https://xxxx.up.railway.app/health
# → {"success":true,"message":"OK","db":"connected"}
```

`db":"connected"`가 나오면 서버와 운영 DB 연결까지 성공입니다. Deployments 탭의 로그에서 아래 줄이 보이면 정상입니다.

```
🚀 서버가 http://localhost:<PORT> 에서 실행 중입니다.
```

(`ANTHROPIC_API_KEY` 경고는 정상입니다 — [07번](./07-anthropic-key-and-first-post.md)에서 설정)

## 5단계. 보안 확인 (1분)

```bash
# 허용하지 않은 출처의 CORS 요청은 CORS 허용 헤더가 응답에 없어야 한다
curl -s -D - -o /dev/null -X OPTIONS https://xxxx.up.railway.app/api/posts \
  -H "Origin: https://evil.example" -H "Access-Control-Request-Method: GET" | grep -i "access-control-allow-origin"
# → 아무것도 출력되지 않으면 정상 (출력되면 CORS_ORIGIN 설정 확인)
```

## 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| 배포 로그에 `❌ 필수 환경변수가 설정되지 않았습니다: …` | Variables에 해당 키 누락. 오타 주의 |
| `prisma: command not found` (빌드/Pre-deploy) | devDependencies가 설치되지 않음. 빌드 환경의 `NODE_ENV`가 `production`으로 빌드 단계에 적용된 경우 → 빌드 단계에서는 `NODE_ENV`를 빼거나, `NPM_CONFIG_PRODUCTION=false`(또는 호스팅의 "install dev dependencies" 옵션)를 사용 |
| `Cannot find module '@/…'` | `pnpm start` 대신 옛 명령(`node -r tsconfig-paths/register dist/server.js`)을 쓰고 있음 → Start Command를 `pnpm start`로 |
| Healthcheck 실패로 계속 재시작 | `/health`가 DB 연결을 확인하므로 `DATABASE_URL` 오류일 가능성이 가장 큼. 로그 확인 |
| 모든 사용자가 갑자기 429(Too Many Requests) | `trust proxy`가 0이라 프록시 IP를 공유 중. `TRUST_PROXY_HOPS=1` 확인 |
| 로그인은 되는데 프론트에서 CORS 에러 | `CORS_ORIGIN`에 프론트 주소가 정확히(프로토콜 포함, 끝 `/` 없음) 들어 있는지 → 수정 후 **재배포** |
| 이미지 업로드 실패 | 볼륨이 `/data`에 연결됐는지, 볼륨 여유 공간이 있는지 확인. 5MB/jpeg·png·webp·gif 제한 |
| 재배포 후 이미지가 모두 깨짐 | 볼륨 없이 배포함 → 2단계의 `UPLOAD_DIR` 설명대로 볼륨 추가 후 이미지를 다시 업로드 |

## 비용·운영 메모

- 서버가 항상 켜져 있는 구조라 사용량만큼 과금됩니다. 대시보드의 Usage에서 월 예상 비용을 가끔 확인하세요.
- 로그는 Railway 화면에서 보며, 파일로는 저장하지 않습니다.

---

## 💸 무료 대안: Render Free

> 비용 0원으로 시작하고 싶을 때의 선택지입니다. 아래 조건은 2026-12-11에 공식 문서로 확인한 내용이며 **무료 정책은 자주 바뀝니다** — 가입 전에 [Render 무료 플랜 문서](https://render.com/docs/free)를 한 번 더 보세요.
> 앱 코드는 수정할 필요가 없고, 위 1~5단계의 **명령·환경변수를 그대로** 쓰며 화면만 Render로 바뀝니다.

### 무료 플랜의 제약 (먼저 읽기)

| 제약 | 영향 |
|---|---|
| **15분간 요청이 없으면 슬립** | 다음 첫 요청이 깨어나는 데 약 1분 걸립니다. 그동안 방문자는 로딩 화면을 봅니다. 프론트(Next.js)가 서버 쪽에서 백엔드를 호출하는 구간(ISR/SSR)도 이때 타임아웃이 날 수 있으니 **배포 후 반드시 직접 확인**하세요. |
| 월 750 인스턴스 시간 | 슬립 중에는 소모되지 않습니다. 한도를 넘으면 그 달 말까지 서비스가 정지됩니다. 슬립을 막으려고 24시간 깨워 두면 한 달(약 720~744시간)에 거의 딱 맞아 여유가 없습니다. |
| 무료 Postgres는 30일 뒤 만료 | **Render의 무료 DB는 쓰지 마세요.** [01번](./01-production-db-and-secrets.md)에서 만든 Prisma Postgres를 그대로 `DATABASE_URL`에 넣습니다. |
| 재시작·로컬 파일 휘발 | **업로드한 이미지가 재시작·재배포 때 사라집니다.** 이미지를 서버 디스크에 저장하므로 무료 플랜은 이미지 없는 시험용으로만 쓰세요. |
| Pre-deploy Command, 셸 접속 불가 | 아래 3번처럼 빌드 명령에 마이그레이션을 붙이거나, 로컬에서 직접 실행합니다. |

### 설정 순서

1. <https://render.com> 가입(GitHub 로그인) → **New → Web Service → `lsh_blog` 저장소 연결**
2. 설정값:

| 항목 | 값 |
|---|---|
| Language | Node |
| Root Directory | `backend` |
| Instance Type | **Free** |
| Build Command | `pnpm install --prod=false && pnpm build && pnpm db:deploy` |
| Start Command | `pnpm start` |
| Health Check Path | `/health` |

3. **빌드 명령에 `pnpm db:deploy`를 붙인 이유**: 무료 플랜에는 Railway의 Pre-deploy Command 같은 기능이 없어서, 빌드 때 마이그레이션을 같이 적용합니다. 빌드 서버에서 `DATABASE_URL`이 보여야 하므로 환경변수를 먼저 입력해 두세요. 부담스러우면 `&& pnpm db:deploy`를 빼고 새 마이그레이션이 생길 때마다 [01번 2단계](./01-production-db-and-secrets.md)의 로컬 명령을 실행해도 됩니다.
4. **`pnpm install --prod=false`를 쓰는 이유**: Render는 환경변수를 빌드에도 적용합니다. `NODE_ENV=production`이면 `prisma`(devDependencies)가 설치되지 않아 `prisma: command not found`가 납니다.
5. **Environment Variables**: [2단계](#2단계-환경변수-입력-variables-탭)와 같은 목록을 입력합니다. `PORT`는 Render가 주입하므로(기본 10000) 넣지 않습니다.
6. 배포가 끝나면 `https://서비스이름.onrender.com` 주소가 생깁니다 → 이 값이 프론트의 `NEXT_PUBLIC_API_URL`입니다. 이후 [4단계](#4단계-동작-확인), [5단계](#5단계-보안-확인-1분)와 동일하게 확인합니다.

### 슬립 완화 (선택)

UptimeRobot 같은 무료 모니터링 서비스로 `https://서비스이름.onrender.com/health`를 **10~14분 간격**으로 호출하면 슬립을 피할 수 있습니다. 대신 위의 750시간 한도에 거의 맞닿으므로, 이 서비스가 **워크스페이스의 유일한 무료 웹 서비스**일 때만 권장합니다. 슬립을 감수할 수 있다면 핑 없이 쓰는 편이 안전합니다.

### 이 방식에서 확인이 필요한 것 (아직 검증하지 못함)

- [ ] 커스텀 도메인(`api.example.com`)을 무료 인스턴스에 연결할 수 있는지 — [05번 3단계](./05-custom-domain-https.md)를 Render의 Custom Domains 화면으로 대체해 진행하고, 안 되면 게스트 좋아요가 Safari에서 안 되는 한계가 남습니다.
- [ ] Render 프록시 뒤에서 클라이언트 IP가 올바르게 잡히는지 — 모든 사용자가 갑자기 429가 나거나 반대로 Rate Limit이 전혀 안 걸리면 `TRUST_PROXY_HOPS` 값을 조정합니다([막혔을 때](#막혔을-때) 표 참고).
- [ ] 슬립에서 깨어나는 동안 프론트 페이지가 타임아웃 없이 뜨는지 ([06번 스모크 테스트](./06-post-deploy-smoke-test.md)를 슬립 상태에서 한 번 더 실행)

### Railway Free 플랜은?

2026-12-11 기준 Railway에도 카드 없는 Free 플랜(월 $5 사용량 포함)이 있지만, **컨테이너 서비스에는 커스텀 도메인을 못 붙입니다.** 05번의 `api.example.com` 구성을 쓸 수 없어서 이 프로젝트에는 Render Free나 Railway Hobby($5/월)가 더 맞습니다.
