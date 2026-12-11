# 04. GitHub Actions 첫 실행 확인

> 관련: T098·T099 (워크플로우 파일은 작성 완료) · 소요 15분 · 비용 무료(공개 저장소는 무제한, 비공개는 월 무료 분량 내)

## 현재 상태

- `.github/workflows/ci.yml` — push/PR마다 백엔드(타입체크+빌드), 프론트(린트+타입체크+빌드)
- `.github/workflows/security-audit.yml` — 의존성 파일 변경 시 + **매주 월요일 09:00 KST** `pnpm audit --prod --audit-level=high`
- `.github/dependabot.yml` — 매주 월요일 의존성 업데이트 PR (백엔드/프론트), 매월 Actions 버전
- 로컬에서 같은 명령을 모두 통과시켜 두었습니다. **GitHub에서의 첫 실행만 아직 확인하지 못했습니다** (push가 필요하기 때문).

## 1단계. 올리기

```bash
git add .github scripts docs tasks.md backend frontend content
git status          # .env* 가 목록에 없는지 한 번 더 확인!
git commit -m "Phase 7·8 준비: SEO·접근성·CI·배포 설정"
git push
```

## 2단계. 결과 확인

저장소 → **Actions** 탭:

| 워크플로우 | 기대 결과 |
|---|---|
| CI → `Backend` / `Frontend` | 둘 다 초록 체크 (각 2~4분) |
| Security Audit → `backend` / `frontend` | 초록 체크. 빨간 X면 로그의 패키지명·`Patched versions`를 확인 |

## 3단계. 저장소 보안 설정 켜기 (Settings)

| 위치 | 켤 것 | 이유 |
|---|---|---|
| Code security → **Dependabot alerts / security updates** | ✅ | 새로 공개된 취약점을 메일·PR로 알려줌 |
| Code security → **Secret scanning + Push protection** | ✅ | API 키를 실수로 push하면 차단 |
| Branches → main **Branch protection rule** | ✅ "Require status checks to pass" → `Backend`, `Frontend` 선택 | CI가 깨진 코드가 main에 들어가는 것 방지 (혼자라면 선택) |

## 자주 나오는 실패와 해결

| 증상 | 원인 / 해결 |
|---|---|
| `ERR_PNPM_OUTDATED_LOCKFILE` | `package.json`만 고치고 `pnpm-lock.yaml`을 커밋하지 않음 → 해당 폴더에서 `pnpm install` 후 lock 파일 커밋 |
| Frontend 빌드 실패: 환경변수 관련 | CI는 더미 환경변수로 빌드합니다(`ci.yml` 하단). 코드에 **새 필수 환경변수**를 추가했다면 `ci.yml`의 `env:`에도 더미 값 추가 |
| Security Audit 실패 | 새 취약점 공개. `pnpm audit --prod` 로 확인 → `pnpm update <패키지>` 또는 `package.json`의 `pnpm.overrides`로 패치 버전 강제 (이번에 backend/frontend에 쓴 방식 — [dev-log](../dev-log/2026-12-04_phase8_deploy-prep-ci-security.md) 참고) |
| Dependabot PR이 너무 많음 | `dependabot.yml`의 `open-pull-requests-limit`을 줄이거나 `interval: monthly`로 변경 |
