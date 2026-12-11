# 07. Anthropic API 키 설정 + AI 파이프라인으로 첫 글 발행

> 관련: **T087** (파이프라인 구현은 완료, 실제 키로 실행해 사용기를 발행하는 일만 남음) · 소요 1~2시간 · 비용: API 사용량 과금

## 왜 이 단계가 남았나

구현은 mock 서버로 33건 검증했지만, **진짜 API 키가 없어서 실제 모델 응답으로는 한 번도 실행하지 못했습니다.**
첫 콘텐츠로 올릴 "AI 파이프라인 사용기"는 실제 결과물이 있어야 쓸 수 있습니다.

## 1단계. API 키 발급

1. <https://console.anthropic.com> 가입 → **Billing**에서 크레딧 충전(소액으로 시작 가능) → **API Keys → Create Key**
2. 키는 **한 번만 보여줍니다.** 바로 복사해 안전한 곳에 보관. 채팅·커밋에 붙여넣지 않기
3. (권장) Console에서 **월 사용 한도(Spend limit)** 를 낮게 설정 (예: $10)

## 2단계. 키 넣기

| 용도 | 넣을 곳 |
|---|---|
| 로컬에서 CLI 실행 | `backend/.env`에 `ANTHROPIC_API_KEY=sk-ant-...` 한 줄 추가 (직접 편집) |
| 운영 서버의 "AI 초안 생성" 버튼 | Railway Variables에 같은 키 추가 → 재배포 |

백엔드를 재시작했을 때 시작 로그의 `ANTHROPIC_API_KEY가 없어…` 경고가 **사라지면** 인식된 것입니다.

## 3단계. 1~2단계 문서 생성 (CLI)

```bash
cd backend

# 비용 없이 프롬프트가 어떻게 만들어지는지 먼저 확인 (API 호출 안 함)
pnpm ai:pipeline requirements --topic first-post --idea "AI로 명세서를 만들어 블로그 글까지 쓰는 파이프라인 사용기" --dry-run

# 실제 실행 → docs/generated/YYYY-MM-DD_first-post_requirements.md
pnpm ai:pipeline requirements --topic first-post --idea "AI로 명세서를 만들어 블로그 글까지 쓰는 파이프라인 사용기"

# 결과 파일을 읽고 고친 뒤 (status를 REVIEWED로 변경) 다음 단계
pnpm ai:pipeline tech-spec --topic first-post
```

- 이미 파일이 있으면 덮어쓰지 않습니다 (`--force`로 덮어쓰기).
- 파일 맨 위 frontmatter에 모델과 **토큰 사용량**이 기록됩니다 → 사용기에 비용으로 인용 가능.
- 자세한 옵션: [`docs/generated/README.md`](../generated/README.md)

## 4단계. 3단계(블로그 초안) — 에디터 버튼

1. **관리자 계정**으로 로그인 → `/posts/new`
2. 우측의 **"AI 초안 생성"** 버튼 → 주제/참고 자료(위에서 검토한 요구조건·기술 명세서 내용)를 붙여넣고 생성
3. 미리보기 확인 → **"에디터에 넣기"** → 직접 읽고 사실관계 수정 (AI가 만든 숫자·코드는 반드시 검증)
4. 이 버튼은 성공 기준 **1시간 10회** 제한이 있습니다 (비용 보호).

## 5단계. 사용기 보강 후 발행 (T087 마무리)

`content/posts/2026-10-31-build-my-blog-12-ai-writing-pipeline.md`(현재 DRAFT)에 아래를 보강하세요.

- 실제로 넣은 아이디어 한 줄, 1·2단계 결과에서 **사람이 고친 부분**(AI가 틀린 곳)
- 토큰/비용 숫자, 걸린 시간
- 만족/불만족 포인트

그 다음 관리자 에디터에서 글을 만들어 붙여넣고 **발행** (원고 파일의 `status: DRAFT`는 파일 자체의 상태 표시이므로 발행 후 `PUBLISHED`로 바꿔 두면 헷갈리지 않습니다). 마지막으로 `tasks.md`의 T087을 `[x]`로 바꾸세요.

## 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| 버튼 클릭 시 503 "AI 기능이 비활성화" | 서버에 `ANTHROPIC_API_KEY`가 없음 (재배포 필요) |
| 401 (invalid x-api-key) | 키 오타/폐기됨 → 새 키 발급 |
| 429 | 한도 초과(서버 Rate Limit 또는 Anthropic 측). 잠시 후 재시도 |
| 422 "모델이 응답을 거절" | 입력 내용이 정책에 걸림 → 참고 자료에서 민감한 내용 제거 |
| 502 응답 잘림 | 입력/출력이 너무 김 → 참고 자료를 줄여 재시도 |
| 413 | 참고 자료가 1MB 초과 |
