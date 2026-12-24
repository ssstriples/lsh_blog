# 10. 윈도우 데스크탑에서 직접 운영하기 (자체 호스팅)

> Railway/Vercel/클라우드 DB 대신 **내 윈도우 PC에 PostgreSQL·백엔드·프론트를 모두 설치**해 운영하는 방법입니다.
> [01](./01-production-db-and-secrets.md)·[02](./02-deploy-backend-railway.md)·[03](./03-deploy-frontend-vercel.md)·[05](./05-custom-domain-https.md)번을 대체합니다. 06·08·09번은 그대로 씁니다.
> 작성일: 2026-12-24 · 상태: **계획 문서** — 아래 명령은 아직 실제로 실행해 검증하지 않았습니다.

## 0. 브랜치 구분

| 브랜치 | 용도 | 이미지 저장 |
|---|---|---|
| `main` | 클라우드 배포 (Vercel + Railway) | Cloudinary |
| **`desktop`** (이 문서) | 윈도우 데스크탑 배포 | PC 디스크 (`UPLOAD_DIR`) |

- **공통 기능은 `main`에서 개발**하고 `desktop`으로 가져옵니다. 데스크탑에만 필요한 수정은 `desktop`에서 합니다.
- ⚠️ **`desktop`을 `main`에 합치지 마세요.** 클라우드 배포에서 이미지가 사라지고 Cloudinary 연동이 제거됩니다.
- 브랜치를 바꾸면 패키지가 다르므로 `backend`에서 `pnpm install`을 다시 실행합니다.

`main`의 새 기능을 가져올 때(노트북에서 한 줄씩):

```powershell
git switch desktop
git merge main
git push origin desktop
```

이미지 업로드, `next.config.ts`, `validateEnv.ts`에서 충돌이 나면 `desktop` 쪽 내용을 유지합니다.

## 1. 한눈에 보기

```
방문자 ──HTTPS──▶ Cloudflare ──터널──▶ [윈도우 데스크탑]
                                        cloudflared (서비스)
                                         ├─ blog.example.com ─▶ Next.js    localhost:3000 (서비스)
                                         └─ api.example.com  ─▶ Express    localhost:4100 (서비스)
                                                                   └─────▶ PostgreSQL localhost:5432 (서비스)
```

| 구성 | 선택 | 이유 |
|---|---|---|
| DB | **PostgreSQL 17** (윈도우용 설치 파일) | Prisma 스키마·마이그레이션·`@prisma/adapter-pg`가 모두 PostgreSQL 전용. MySQL/MSSQL로 바꾸면 마이그레이션을 새로 만들어야 하고 얻는 것이 없음 |
| 이미지 | **PC 디스크** (`C:\srv\uploads`) | 외부 서비스와 키가 필요 없음. 대신 백업을 직접 해야 함([§8](#8-운영)) |
| 앱 실행 | Node 22 + **NSSM**(윈도우 서비스로 등록) | 로그인하지 않아도 부팅 시 자동 시작, 죽으면 자동 재시작, 로그 파일 저장 |
| 외부 공개 | **Cloudflare Tunnel** | 공유기 포트를 열지 않고, 집 IP가 노출되지 않으며, HTTPS가 자동. 유동 IP여도 됨 |
| 백업 | `pg_dump` + 작업 스케줄러 | 클라우드 DB의 자동 백업이 없어지므로 직접 해야 함 |

선택하지 않은 방법:

- **Docker Desktop**: 기본적으로 사용자 로그인 뒤에 실행되고 WSL2 메모리를 추가로 씁니다. 앱 3개를 PC 한 대에서 돌리는 데는 이점이 적습니다.
- **공유기 포트포워딩 + Caddy**: 집 IP 노출, 유동 IP 대응(DDNS), 통신사의 포트 차단/공유 IP 문제를 직접 풀어야 합니다.
- **프론트만 Vercel에 두기**: PC가 꺼져도 캐시된 페이지 일부는 보이지만 관리할 곳이 둘로 늘어납니다. PC를 자주 끄게 된다면 다시 고려하세요.

### PC로 옮겨도 외부에 남는 것

| 서비스 | 용도 | 비고 |
|---|---|---|
| 도메인 | 고정 주소 | 연 1~2만 원대. Cloudflare에 등록되어 있어야 함 |
| Anthropic API | AI 초안 | 선택 |

## 2. 시작 전 확인

### 운영할 PC

개발용 노트북이 아닌 **별도의 윈도우 컴퓨터**에서 운영합니다. 이 문서의 설치·빌드·서비스 등록 명령은 모두 **그 컴퓨터에서** 실행합니다. 먼저 아래로 상태를 확인하세요.

CPU, RAM(GB), 윈도우 버전:

```powershell
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors | Format-List; Get-CimInstance Win32_ComputerSystem | Select-Object @{n='RAM_GB';e={[math]::Round($_.TotalPhysicalMemory/1GB)}} | Format-List; (Get-CimInstance Win32_OperatingSystem).Caption
```

드라이브별 여유 공간(GB)과 실제 디스크 개수:

```powershell
Get-Volume | Where-Object DriveLetter | Select-Object DriveLetter, @{n='FreeGB';e={[math]::Round($_.SizeRemaining/1GB)}} | Format-Table; Get-PhysicalDisk | Select-Object FriendlyName, MediaType, HealthStatus | Format-Table
```

절전 설정(`현재 AC 전원 설정 색인`이 `0x00000000`이면 꺼져 있음):

```powershell
powercfg /q SCHEME_CURRENT SUB_SLEEP STANDBYIDLE
```

이미 설치된 프로그램:

```powershell
Get-Command git, node, pnpm, nssm, cloudflared -ErrorAction SilentlyContinue | Select-Object Name, Version, Source | Format-Table; Get-Service *postgres*, *mysql*, *MSSQL* | Select-Object Name, Status | Format-Table
```

3000, 4100, 5432 포트를 이미 쓰는 프로그램(아무것도 안 나오면 정상):

```powershell
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object LocalPort -in 3000, 4100, 5432
```

| 항목 | 권장 | 맞지 않으면 |
|---|---|---|
| RAM | 8GB 이상 (다른 작업도 함께 하면 16GB) | 빌드할 때 다른 프로그램 종료 |
| 디스크 | SSD, 여유 30GB 이상 | 공간 정리 또는 디스크 추가 |
| 디스크 개수 | 2개면 백업을 다른 디스크에 저장 가능 | 1개면 외장 디스크나 클라우드에 백업 필수 (C:와 D:로 나뉘어 있어도 같은 디스크일 수 있음) |
| 절전 | 끔 | `powercfg /change standby-timeout-ac 0` |
| 윈도우 | 10/11 64비트, 보안 업데이트가 되는 버전 | 윈도우 10은 지원 종료 상태이므로 11 권장 |

권장 수치는 개인 블로그 규모를 가정한 어림값입니다.

### 감수해야 하는 것

- PC가 꺼지거나, 재부팅 중이거나, 집 인터넷이 끊기면 **블로그도 멈춥니다.**
- 백업, 윈도우 업데이트, PostgreSQL 보안 업데이트가 내 책임이 됩니다.
- 회원 이메일과 비밀번호 해시가 내 PC에 저장됩니다. 디스크 암호화(BitLocker)를 권장합니다.

## 3. 자체 호스팅용 코드 수정 (완료)

기존 코드는 Vercel + Railway를 전제로 했습니다. 달라지는 3건은 2026-12-24에 수정했습니다. 이 수정은 `desktop` 브랜치에만 있습니다.

| # | 위치 | 이전 문제 | 지금 동작 | 설정할 것 |
|---|---|---|---|---|
| 1 | `frontend/src/lib/internalApi.ts` | 방문자가 써 보낸 IP 헤더를 믿어 IP별 로그인 시도 제한을 우회할 수 있었음 | Vercel이 아니면 Cloudflare가 덮어쓰는 `CF-Connecting-IP`만 믿음 | 없음 (자동 구분). 운영 컴퓨터에 `VERCEL` 환경변수를 만들지 말 것 |
| 2 | `frontend/src/lib/api.ts` | Next 서버가 같은 PC의 백엔드를 부를 때도 인터넷을 한 바퀴 돎 | `INTERNAL_API_URL`이 있으면 그 주소로 바로 호출. 브라우저는 계속 공개 주소 사용 | 프론트 `.env.local`에 `INTERNAL_API_URL` ([§5](#5-환경변수와-빌드)) |
| 3 | `backend/src/lib/uploadStorage.ts`, `services/uploadService.ts`, `frontend/next.config.ts` | 이미지를 Cloudinary(외부 서비스)에 저장 | `UPLOAD_DIR` 폴더에 저장하고 `/uploads/…` 주소로 제공. 디스크 여유가 1GB 아래로 내려가면 DB를 지키기 위해 업로드만 거절 | 백엔드 `.env`에 `UPLOAD_DIR` ([§5](#5-환경변수와-빌드)) + 폴더 권한([§6-1](#6-1-백엔드-서비스)) |

1·2번은 가짜 백엔드를 붙인 운영 빌드로 확인했습니다: 위조한 헤더는 무시되고, 로그인과 빌드 중 호출은 내부 주소로 가며, 내부 주소는 브라우저용 파일에 들어가지 않습니다. 실제 Cloudflare를 거친 확인은 [§7](#7-동작-확인)에서 합니다.

백엔드의 `TRUST_PROXY_HOPS`는 운영 기본값 `1`이 이 구조(앞단 프록시 1개)와 맞으므로 수정하지 않습니다.

## 4. 설치

운영할 컴퓨터의 **관리자 권한 PowerShell**에서 진행합니다.

### 4-0. Git, Node.js 22, pnpm

이미 있으면 건너뜁니다.

```powershell
winget install --id Git.Git --exact
```

```powershell
winget install --id OpenJS.NodeJS.22 --exact
```

PowerShell을 새로 연 다음:

```powershell
npm install -g pnpm@10.33.0
```

> `pnpm` 실행 시 "스크립트를 실행할 수 없습니다" 오류가 나면 `pnpm.cmd`로 바꿔 입력하세요.

### 4-1. PostgreSQL

```powershell
winget install --id PostgreSQL.PostgreSQL.17 --exact --interactive
```

- `--interactive`를 빼면 관리자 비밀번호를 직접 정하는 화면이 나오지 않습니다. **반드시 붙이세요.**
- 포트는 `5432`, Stack Builder는 설치하지 않아도 됩니다.

블로그 전용 계정과 DB를 만듭니다. 앱이 최고 관리자(`postgres`) 계정을 쓰지 않게 하기 위해서입니다.

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createuser.exe" -U postgres --pwprompt lsh_blog
```

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres --owner=lsh_blog --encoding=UTF8 --template=template0 lsh_blog
```

이 PC 안에서만 접속되게 제한합니다.

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "ALTER SYSTEM SET listen_addresses = 'localhost'"
```

```powershell
Restart-Service postgresql-x64-17
```

> `lsh_blog` 비밀번호는 영문+숫자로만 길게 만드세요. `@ : / #` 등이 들어가면 `DATABASE_URL`에서 따로 변환해야 합니다.

### 4-2. NSSM, cloudflared

```powershell
winget install --id NSSM.NSSM --exact
```

```powershell
winget install --id Cloudflare.cloudflared --exact
```

설치 후 PowerShell을 새로 열어야 명령이 인식됩니다.

### 4-3. 운영용 코드 폴더

개발은 노트북에서 하고, 운영 컴퓨터는 GitHub의 **`desktop` 브랜치**를 받기만 합니다. 노트북에서 push하지 않은 변경은 운영에 반영되지 않습니다.

```powershell
git clone --branch desktop https://github.com/ssstriples/lsh_blog.git C:\srv\lsh_blog
```

```powershell
New-Item -ItemType Directory -Force C:\srv\logs, C:\srv\backup, C:\srv\uploads
```

## 5. 환경변수와 빌드

비밀키는 [01번 3단계](./01-production-db-and-secrets.md#3단계-운영용-비밀키-생성)의 명령으로 **새로** 만들고, 파일은 운영 컴퓨터에서 직접 작성합니다. 노트북의 개발용 `.env`를 통째로 복사하지 마세요.

`C:\srv\lsh_blog\backend\.env`

| 키 | 값 |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `4100` |
| `DATABASE_URL` | `postgresql://lsh_blog:<비밀번호>@localhost:5432/lsh_blog` (로컬이라 `sslmode` 불필요) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | 서로 다른 새 값 |
| `INTERNAL_API_SECRET` | 새 값 (프론트와 동일) |
| `CORS_ORIGIN` | `https://blog.example.com` |
| `UPLOAD_DIR` | `C:/srv/uploads` — 이미지 저장 폴더. 운영에서는 필수. 새 버전을 받을 때 건드리지 않도록 코드 폴더 밖에 둡니다 |
| `ANTHROPIC_API_KEY` | 선택 |

`C:\srv\lsh_blog\frontend\.env.local`

| 키 | 값 |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.example.com` (브라우저가 쓰는 주소) |
| `INTERNAL_API_URL` | `http://localhost:4100` (Next 서버가 쓰는 주소, 끝에 `/` 없이) |
| `NEXT_PUBLIC_SITE_URL` | `https://blog.example.com` |
| `AUTH_URL` | `https://blog.example.com` — **Vercel과 달리 필수.** 없으면 NextAuth가 호스트를 신뢰하지 않아 로그인이 실패 |
| `AUTH_SECRET` | 새 값 |
| `INTERNAL_API_SECRET` | 백엔드와 동일 |

백엔드를 빌드하고 테이블을 만듭니다. (프론트는 백엔드가 켜져 있어야 사이트맵이 채워지므로 [§6-3](#6-3-프론트-빌드--서비스-등록)에서 빌드)

```powershell
Set-Location C:\srv\lsh_blog\backend
```

```powershell
pnpm install --frozen-lockfile --package-import-method=copy
```

```powershell
pnpm build
```

```powershell
pnpm db:deploy
```

> `--package-import-method=copy`: pnpm은 보통 내 사용자 폴더의 저장소를 하드링크로 연결하는데, 그러면 파일 권한도 따라와 §6의 서비스 계정(LocalService)이 읽지 못할 수 있습니다. 복사로 설치하면 `C:\srv`의 권한을 따릅니다.

### 기존 클라우드 DB 데이터는?

- **새로 시작(권장)**: 위의 `db:deploy`로 끝입니다. 지금 DB에는 테스트 계정과 글이 많습니다([01번](./01-production-db-and-secrets.md) 참고).
- **옮겨야 할 글이 있다면**: `db:deploy` 대신 **빈 DB**에 `pg_dump --format=custom` → `pg_restore --no-owner --no-privileges`로 복원합니다. 마이그레이션 기록도 함께 옮겨집니다. `pg_dump`는 클라우드 DB와 같거나 더 높은 버전이어야 하니, 먼저 클라우드에서 `SELECT version()`을 확인하세요.

## 6. 서비스 등록과 공개

### 6-1. 백엔드 서비스

웹에 공개되는 프로그램이므로 기본값인 최고 권한(LocalSystem) 대신 **LocalService** 계정으로 실행합니다.

```powershell
nssm install lsh-api "C:\Program Files\nodejs\node.exe" "dist\server.js"
nssm set lsh-api AppDirectory "C:\srv\lsh_blog\backend"
nssm set lsh-api AppStdout "C:\srv\logs\api.log"
nssm set lsh-api AppStderr "C:\srv\logs\api.log"
nssm set lsh-api AppRotateFiles 1
nssm set lsh-api AppRotateOnline 1
nssm set lsh-api AppRotateBytes 10485760
nssm set lsh-api DependOnService postgresql-x64-17
sc.exe config lsh-api obj= "NT AUTHORITY\LocalService"
icacls C:\srv\lsh_blog /grant "*S-1-5-19:(OI)(CI)RX"
icacls C:\srv\logs /grant "*S-1-5-19:(OI)(CI)M"
icacls C:\srv\uploads /grant "*S-1-5-19:(OI)(CI)M"
nssm start lsh-api
```

```powershell
Invoke-RestMethod http://localhost:4100/health
```

`db : connected`가 나오면 PostgreSQL까지 연결된 것입니다. 운영 모드는 로그를 화면(stdout)으로만 내보내므로 위의 `AppStdout` 설정이 없으면 로그가 남지 않습니다.

> 윈도우 방화벽이 Node 허용 여부를 물으면 **취소**하세요. 터널은 PC 안에서 접속하므로 외부 허용이 필요 없습니다.

### 6-2. Cloudflare Tunnel

1. 도메인을 Cloudflare에 추가하고 구입처의 네임서버를 Cloudflare 것으로 변경
2. Cloudflare 대시보드 → **Networking → Tunnels** → 터널 생성 → Windows 선택 → 표시되는 설치 명령을 관리자 터미널에서 실행 (토큰이 들어 있으니 공유 금지)
3. 만든 터널의 **Routes → Add route → Published application**에서 두 개 등록:

| 주소 | Service URL |
|---|---|
| `blog.example.com` | `http://localhost:3000` |
| `api.example.com` | `http://localhost:4100` |

4. `https://api.example.com/health`가 열리는지 확인

> Rocket Loader는 켜지 마세요. 외부 스크립트를 막는 이 사이트의 CSP와 충돌합니다. `INTERNAL_API_URL`을 빠뜨리면 봇 차단 기능이 Next 서버의 API 호출을 막을 수 있습니다.

### 6-3. 프론트 빌드 + 서비스 등록

```powershell
Set-Location C:\srv\lsh_blog\frontend
```

```powershell
pnpm install --frozen-lockfile --package-import-method=copy
```

```powershell
pnpm build
```

```powershell
nssm install lsh-web "C:\Program Files\nodejs\node.exe" "node_modules\next\dist\bin\next start -H 127.0.0.1 -p 3000"
nssm set lsh-web AppDirectory "C:\srv\lsh_blog\frontend"
nssm set lsh-web AppEnvironmentExtra NODE_ENV=production
nssm set lsh-web AppStdout "C:\srv\logs\web.log"
nssm set lsh-web AppStderr "C:\srv\logs\web.log"
nssm set lsh-web AppRotateFiles 1
nssm set lsh-web AppRotateOnline 1
nssm set lsh-web AppRotateBytes 10485760
sc.exe config lsh-web obj= "NT AUTHORITY\LocalService"
icacls C:\srv\lsh_blog\frontend\.next /grant "*S-1-5-19:(OI)(CI)M"
nssm start lsh-web
```

`.next`에만 쓰기 권한을 주는 이유는 글 페이지 캐시(ISR)가 이 폴더에 저장되기 때문입니다.

## 7. 동작 확인

- [ ] `https://blog.example.com`에서 가입 → 로그인 → 글쓰기 → 이미지 업로드
- [ ] [06번 스모크 테스트](./06-post-deploy-smoke-test.md)를 새 주소로 실행
- [ ] **방문자 IP 구분**: 노트북(집 와이파이)과 휴대폰(LTE)으로 `https://api.example.com/api/posts`를 각각 열었을 때 응답 헤더 `RateLimit-Remaining`이 따로 줄어드는지. 같이 줄면 `TRUST_PROXY_HOPS` 재확인
- [ ] 같은 공유기의 다른 기기에서 `http://<PC의 내부 IP>:4100`과 `:5432`가 **열리지 않는지**
- [ ] PC를 재부팅하고 **로그인하지 않은 상태**에서 휴대폰으로 접속되는지
- [ ] [08번](./08-launch-checklist.md)대로 관리자 계정 승격, 카테고리 생성

## 8. 운영

### 매일 자동 백업

비밀번호는 스크립트에 적지 않고 `%APPDATA%\postgresql\pgpass.conf`에 한 줄로 둡니다.

```
localhost:5432:lsh_blog:lsh_blog:<비밀번호>
```

`C:\srv\backup.ps1`:

```powershell
$ErrorActionPreference = 'Stop'
$dir  = 'C:\srv\backup'
$file = Join-Path $dir ("lsh_blog_{0:yyyy-MM-dd}.dump" -f (Get-Date))
& 'C:\Program Files\PostgreSQL\17\bin\pg_dump.exe' -w -h localhost -U lsh_blog -d lsh_blog --format=custom --file=$file
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed: $LASTEXITCODE" }
# 이미지는 DB 덤프에 들어 있지 않으므로 따로 복사한다 (새 파일만, 원본에서 지워져도 백업은 유지)
robocopy C:\srv\uploads "$dir\uploads" /E /NP /NFL /NDL /NJH
if ($LASTEXITCODE -ge 8) { throw "robocopy failed: $LASTEXITCODE" }
Get-ChildItem $dir -Filter 'lsh_blog_*.dump' | Where-Object LastWriteTime -lt (Get-Date).AddDays(-14) | Remove-Item
exit 0  # robocopy는 정상일 때도 1~7을 돌려준다
```

작업 스케줄러에서 매일 새벽에 실행되도록 등록합니다. `pgpass.conf`를 만든 **같은 사용자**로, "사용자의 로그온 여부에 관계없이 실행"을 선택하세요.

- DB와 이미지는 **둘 다** 있어야 복구됩니다. DB만 되살리면 글의 이미지가 모두 깨집니다.
- 백업 파일은 **PC 밖에도** 보관합니다(외장 디스크, 암호화한 클라우드 저장소). 회원 정보가 들어 있으니 암호화하세요.
- 월 1회는 빈 DB에 `pg_restore`로 복원해 봅니다.

### 새 버전 배포

작업 중 수 분간 접속이 끊깁니다. 노트북에서 `desktop`을 push한 뒤, 운영 컴퓨터의 관리자 PowerShell에서 한 줄씩 실행하고, 오류가 나면 거기서 멈추세요.

```powershell
C:\srv\backup.ps1
nssm stop lsh-web
nssm stop lsh-api
Set-Location C:\srv\lsh_blog
git pull --ff-only
Set-Location backend
pnpm install --frozen-lockfile --package-import-method=copy
pnpm build
pnpm db:deploy
nssm start lsh-api
Set-Location ..\frontend
pnpm install --frozen-lockfile --package-import-method=copy
pnpm build
icacls .next /grant "*S-1-5-19:(OI)(CI)M"
nssm start lsh-web
```

### PC 관리

| 항목 | 설정 |
|---|---|
| 정전 후 자동 켜짐 | BIOS의 "Restore on AC Power Loss"(이름은 제조사마다 다름)를 On |
| 윈도우 업데이트 | 사용 시간 설정으로 새벽에만 재부팅. 서비스는 자동으로 다시 시작됨 |
| 장애 알림 | UptimeRobot 등으로 `https://api.example.com/health` 감시 |
| 보안 업데이트 | 월 1회 PostgreSQL 17.x, Node 22.x, cloudflared 업데이트 확인 |

### 막혔을 때

| 증상 | 먼저 볼 곳 |
|---|---|
| Cloudflare 502 | `Get-Service lsh-api, lsh-web, postgresql-x64-17, cloudflared` |
| 백엔드가 계속 재시작 | `C:\srv\logs\api.log` — 환경변수 검증 실패 이유가 출력됨 |
| 로그인 실패 + 로그에 `UntrustedHost` | 프론트 `AUTH_URL` 누락 |
| 브라우저 CORS 에러 | `CORS_ORIGIN`이 주소와 정확히 같은지(끝 `/` 없이) → `nssm restart lsh-api` |
| 주소를 바꿨는데 그대로 | `NEXT_PUBLIC_*`와 이미지 전달 주소(`INTERNAL_API_URL`)는 빌드에 박힘 → 프론트 재빌드 |
| 시작할 때 "업로드 폴더에 쓸 수 없습니다" | `UPLOAD_DIR` 경로 오타 또는 §6-1의 `icacls C:\srv\uploads` 누락 |
| 글은 보이는데 이미지만 깨짐 | `C:\srv\uploads`에 파일이 있는지 → 있으면 `http://localhost:4100/uploads/…`로 직접 열어 확인 |

## 9. (선택) 나중에 해 볼 만한 것

- **안 쓰는 이미지 정리**: 글에서 지웠거나 올리기만 하고 저장하지 않은 이미지가 `C:\srv\uploads`에 남습니다. 용량이 문제가 되면 DB에 없는 파일을 찾아 지우는 스크립트를 만듭니다.
- **PostgreSQL 메모리 설정**: 기본값으로 시작하고, 느려졌을 때 `shared_buffers`(예: 1GB)를 조정합니다.
- **배포 스크립트화**: 위 배포 순서를 실패 시 중단하는 `.ps1` 하나로 묶습니다.

## 진행 순서 요약

- [ ] 운영할 컴퓨터에서 §2 확인 명령 실행
- [ ] 도메인 준비 + Cloudflare 등록
- [x] §3 코드 수정 3건 (`desktop` 브랜치)
- [ ] §4 설치 → §5 환경변수·백엔드 빌드 → §6 서비스·터널·프론트
- [ ] §7 확인 → §8 백업 등록과 복원 연습 → 공개

참고: [Cloudflare HTTP 헤더](https://developers.cloudflare.com/fundamentals/reference/http-headers/) · [Cloudflare Tunnel 만들기](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)
