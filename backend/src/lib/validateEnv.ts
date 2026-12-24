/**
 * 서버 시작 시 필수 환경변수가 모두 설정되어 있는지 검증합니다.
 * 하나라도 누락되면 서버를 아예 시작하지 않고 즉시 종료시켜,
 * "배포는 됐는데 런타임에 갑자기 죽는" 상황을 방지합니다.
 */
const REQUIRED_ENV_VARS = [
  "PORT",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "CORS_ORIGIN",
  "DATABASE_URL",
] as const;

/**
 * 선택 환경변수 — 없어도 서버는 뜨지만 해당 기능만 꺼진다 (시작 시 경고로 알려준다).
 * - ANTHROPIC_API_KEY: AI 초안 생성(/api/admin/ai/*), AI 명세서 파이프라인 CLI
 */
const OPTIONAL_ENV_VARS: { key: string; feature: string }[] = [
  { key: "ANTHROPIC_API_KEY", feature: "AI 초안 생성 / AI 명세서 파이프라인" },
];

const MIN_SECRET_LENGTH = 32;
/** 예시 파일/문서에서 복사해 온 채로 남은 값을 잡아내기 위한 흔적 */
const PLACEHOLDER_PATTERN = /change.?me|your[-_ ]|example|placeholder|<.*>|secret.?here|todo/i;

/**
 * 🔐 값의 "품질" 검증 — 있기만 하면 통과시키지 않는다.
 * 운영(NODE_ENV=production)에서는 위반 시 기동을 중단하고, 개발에서는 경고만 한다 (로컬이 막히지 않도록).
 */
function collectSecurityProblems(): string[] {
  const problems: string[] = [];
  const { JWT_ACCESS_SECRET: access, JWT_REFRESH_SECRET: refresh, CORS_ORIGIN: cors, INTERNAL_API_SECRET: internal } = process.env;

  for (const [key, value] of [["JWT_ACCESS_SECRET", access], ["JWT_REFRESH_SECRET", refresh]] as const) {
    if (!value) continue; // 누락은 아래 필수 검증이 처리
    if (value.length < MIN_SECRET_LENGTH) problems.push(`${key}가 너무 짧습니다 (최소 ${MIN_SECRET_LENGTH}자, 권장: 32바이트 랜덤 hex 64자).`);
    if (PLACEHOLDER_PATTERN.test(value)) problems.push(`${key}가 예시/기본값처럼 보입니다. 새로 생성한 랜덤 값을 쓰세요.`);
  }
  if (access && refresh && access === refresh) {
    problems.push("JWT_ACCESS_SECRET과 JWT_REFRESH_SECRET이 같습니다. 서로 다른 값이어야 한쪽이 유출돼도 다른 토큰을 위조할 수 없습니다.");
  }

  if (cors) {
    const origins = cors.split(",").map((o) => o.trim()).filter(Boolean);
    if (origins.length === 0 || origins.includes("*")) problems.push('CORS_ORIGIN에 "*" 또는 빈 값을 쓸 수 없습니다. 프론트 주소를 명시하세요.');
    const insecure = origins.filter((o) => !/^https:\/\//.test(o) && !/^http:\/\/localhost(:\d+)?$/.test(o));
    if (insecure.length > 0) problems.push(`CORS_ORIGIN에 https가 아닌 출처가 있습니다: ${insecure.join(", ")}`);
  }

  // 로그인 Rate Limit이 "방문자 IP" 기준으로 동작하려면 Next 서버와 공유하는 비밀값이 필요하다 (lib/clientIp.ts)
  if (!internal) {
    problems.push("INTERNAL_API_SECRET이 없습니다. 없으면 로그인 Rate Limit이 모든 방문자를 같은 IP(Next 서버)로 취급합니다. 프론트(frontend)에도 같은 값을 넣으세요.");
  } else if (internal.length < MIN_SECRET_LENGTH) {
    problems.push(`INTERNAL_API_SECRET이 너무 짧습니다 (최소 ${MIN_SECRET_LENGTH}자).`);
  }

  return problems;
}

export function validateEnv(): void {
  for (const { key, feature } of OPTIONAL_ENV_VARS) {
    if (!process.env[key]) {
      // eslint-disable-next-line no-console
      console.warn(`⚠️  선택 환경변수 ${key}가 없어 "${feature}" 기능이 비활성화됩니다.`);
    }
  }

  const problems = collectSecurityProblems();
  if (problems.length > 0) {
    const isProduction = process.env.NODE_ENV === "production";
    // eslint-disable-next-line no-console
    (isProduction ? console.error : console.warn)(
      `${isProduction ? "❌" : "⚠️ "} 환경변수 보안 점검 ${isProduction ? "실패" : "경고 (운영에서는 기동이 중단됩니다)"}:\n` + problems.map((p) => `   - ${p}`).join("\n"),
    );
    if (isProduction) process.exit(1);
  }

  // 운영에서만 필수: 기본값(backend/uploads)은 코드 폴더 안이라 재배포·재설치 때 이미지가 함께 지워질 수 있다 (lib/uploadStorage.ts)
  const required: string[] = [...REQUIRED_ENV_VARS, ...(process.env.NODE_ENV === "production" ? ["UPLOAD_DIR"] : [])];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    // eslint-disable-next-line no-console
    console.error(
      `❌ 필수 환경변수가 설정되지 않았습니다: ${missing.join(", ")}\n` +
        `   .env 파일을 확인하거나 .env.example을 참고해 값을 채워주세요.`,
    );
    process.exit(1);
  }
}
