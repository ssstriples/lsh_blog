#!/usr/bin/env node
/**
 * 보안 회귀 테스트 (T119) — Phase 9에서 고친 항목이 계속 막혀 있는지 실서버/로컬 서버에 대해 점검한다.
 *
 * 사용법 (Node 22+, 의존성 없음):
 *   SEC_API_URL=http://localhost:4100 \
 *   SEC_WEB_URL=http://localhost:3000 \          # 선택: 프론트 보안 헤더 점검
 *   SEC_INTERNAL_SECRET='백엔드 INTERNAL_API_SECRET 값' \  # 선택: 로그인 Rate Limit의 "방문자 IP 분리" 점검
 *   node scripts/security-test.mjs
 *
 * ⚠️ 주의
 * - 테스트용 회원/게시글을 실제로 만든다(이메일 `sectest-…@example.com`, 제목 `[sectest]`). 게시글은 끝에 스스로 삭제(소프트 삭제)하지만
 *   회원 행과, 탈퇴 점검이 만든 공개 글 1개(`[sectest] withdraw` — 탈퇴한 회원의 글은 남는 것이 정상)는 남는다. **개발/스테이징 DB에서 실행**하고, 운영에서는 읽기 전용 항목(헤더·CORS)만 돌리려면 SEC_READONLY=1 을 쓴다.
 * - 리프레시 토큰 재사용 감지 점검은 유예 시간(10초)을 기다린다 → 전체 약 20~30초.
 * - "비밀값 없는 헤더 위조" 점검은 이 PC의 **실제 IP** 로그인 한도(15분)를 일부러 소진시킨다. 로컬 서버에서 실행했다면 직후 15분간
 *   같은 PC에서의 로그인이 429가 된다(서버를 재시작하면 메모리 한도가 초기화된다). 운영/공용 서버에서는 SEC_SKIP_SPOOF=1 로 건너뛴다.
 * - 종료 코드: 모두 통과 0, 하나라도 실패 1
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const API = (process.env.SEC_API_URL ?? "http://localhost:4100").replace(/\/$/, "");
const WEB = process.env.SEC_WEB_URL?.replace(/\/$/, "");
const SECRET = process.env.SEC_INTERNAL_SECRET;
const READONLY = process.env.SEC_READONLY === "1";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

let pass = 0;
let fail = 0;
let skipped = 0;
function check(name, cond, detail = "") {
  if (cond) {
    pass++;
    console.log(`  ✅ ${name}`);
  } else {
    fail++;
    console.log(`  ❌ ${name}${detail ? ` — ${String(detail).slice(0, 240)}` : ""}`);
  }
}
function skip(name, why) {
  skipped++;
  console.log(`  ⏭️  ${name} — ${why}`);
}
async function section(title, fn) {
  console.log(`\n▶ ${title}`);
  try {
    await fn();
  } catch (err) {
    fail++;
    console.log(`  ❌ 예외 발생: ${err instanceof Error ? err.message : err}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = () => Math.random().toString(36).slice(2, 10);
let ipCounter = Math.floor(Math.random() * 60000);
/** 테스트마다 서로 다른 "방문자 IP" (비밀 헤더를 보낼 때만 백엔드가 신뢰한다) */
const nextIp = () => {
  ipCounter++;
  return `10.${(ipCounter >> 8) & 255}.${ipCounter & 255}.${1 + (ipCounter % 250)}`;
};

async function api(method, path, { token, body, headers = {}, ip, internal = true, raw } = {}) {
  const h = {
    ...(body !== undefined && !raw ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(SECRET && internal ? { "X-Internal-Secret": SECRET, "X-Client-IP": ip ?? nextIp() } : {}),
    ...headers,
  };
  const res = await fetch(API + path, {
    method,
    headers: h,
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, headers: res.headers };
}

const PASSWORD = "Sectest!2345";
async function newUser() {
  const email = `sectest-${rand()}@example.com`;
  const signup = await api("POST", "/api/auth/signup", { body: { email, password: PASSWORD, name: `st${rand().slice(0, 6)}` } });
  const login = await api("POST", "/api/auth/login", { body: { email, password: PASSWORD } });
  return { email, signup, login, token: login.json?.data?.accessToken, refreshToken: login.json?.data?.refreshToken };
}
const refreshWith = (rt, extra = {}) => api("POST", "/api/auth/refresh", { headers: { Cookie: `refreshToken=${rt}` }, ...extra });

console.log(`API=${API}${WEB ? `  WEB=${WEB}` : ""}${SECRET ? "  (내부 호출 비밀값 있음)" : "  (내부 호출 비밀값 없음)"}${READONLY ? "  [읽기 전용]" : ""}`);

// ────────────────────────────────────────────────────────────────
await section("정적 점검 — 코드 일치/위험 설정", async () => {
  const be = readFileSync(join(ROOT, "backend/src/lib/sanitizeHtml.ts"), "utf8").replace(/\r\n/g, "\n");
  const fe = readFileSync(join(ROOT, "frontend/src/lib/sanitizeHtml.ts"), "utf8").replace(/\r\n/g, "\n");
  check("백엔드/프론트 sanitizeHtml.ts 내용 일치 (규칙이 어긋나면 한쪽만 뚫린다)", be === fe);
  const render = readFileSync(join(ROOT, "frontend/src/lib/renderPostContent.ts"), "utf8");
  check("프론트 렌더가 공용 sanitizePostHtml을 사용", render.includes("sanitizePostHtml("));
  check("프론트 렌더에 iframe/style 허용 설정이 남아 있지 않음", !/ADD_TAGS|ADD_ATTR[^\n]*style/.test(render));
});

// ────────────────────────────────────────────────────────────────
await section("보안 헤더·CORS", async () => {
  const health = await api("GET", "/health", { internal: false });
  check("백엔드 /health 200", health.status === 200);
  check("백엔드 helmet: X-Content-Type-Options=nosniff", health.headers.get("x-content-type-options") === "nosniff");
  check("백엔드: X-Powered-By 노출 없음", !health.headers.get("x-powered-by"));

  const evil = await fetch(API + "/health", { headers: { Origin: "https://evil.example" } });
  check("허용되지 않은 Origin → CORS 허용 헤더 없음", !evil.headers.get("access-control-allow-origin"));
  check("허용되지 않은 Origin이 500 에러로 처리되지 않음 (로그 오염 방지)", evil.status < 500, evil.status);

  if (!WEB) return skip("프론트 보안 헤더", "SEC_WEB_URL 없음");
  const page = await fetch(WEB + "/", { redirect: "manual" });
  const csp = page.headers.get("content-security-policy") ?? page.headers.get("content-security-policy-report-only") ?? "";
  check("프론트 CSP 존재", csp.length > 0);
  check("CSP frame-ancestors 'none' (클릭재킹 차단)", csp.includes("frame-ancestors 'none'"));
  check("CSP frame-src 'none' (본문 iframe 차단)", csp.includes("frame-src 'none'"));
  check("CSP object-src 'none'", csp.includes("object-src 'none'"));
  check("CSP base-uri/form-action 제한", csp.includes("base-uri 'self'") && csp.includes("form-action 'self'"));
  check("X-Frame-Options=DENY", page.headers.get("x-frame-options") === "DENY");
  check("X-Content-Type-Options=nosniff", page.headers.get("x-content-type-options") === "nosniff");
  check("Referrer-Policy 설정", Boolean(page.headers.get("referrer-policy")));
  check("Permissions-Policy 설정", Boolean(page.headers.get("permissions-policy")));
  check("X-Powered-By 제거", !page.headers.get("x-powered-by"));
});

if (READONLY) {
  console.log(`\n읽기 전용 모드 — 이후 항목 생략. 결과: ✅ ${pass} / ❌ ${fail} / ⏭️ ${skipped}`);
  process.exit(fail > 0 ? 1 : 0);
}

// ────────────────────────────────────────────────────────────────
await section("로그인 Rate Limit — 방문자별 분리 (T102)", async () => {
  const victim = await newUser();
  check("테스트 계정 가입/로그인 성공", Boolean(victim.token), JSON.stringify(victim.login.json));

  // ① 같은 IP가 서로 다른 이메일을 계속 찔러보는 경우 → IP 한도(10회)에서 429
  const attackerIp = nextIp();
  let last;
  for (let i = 0; i < 11; i++) {
    last = await api("POST", "/api/auth/login", { body: { email: `nobody-${rand()}@example.com`, password: "wrong-Pass1!" }, ip: attackerIp });
  }
  if (SECRET) {
    check("한 IP가 11번 실패 → 429", last.status === 429, last.status);
    const other = await api("POST", "/api/auth/login", { body: { email: victim.email, password: PASSWORD } }); // 다른 방문자 IP
    check("다른 방문자의 정상 로그인은 영향 없음 (전체 로그인 차단 방지)", other.status === 200, other.status);
  } else {
    skip("IP 분리 점검", "SEC_INTERNAL_SECRET 없음 — 모든 요청이 같은 IP로 보인다");
  }

  // ② 비밀값 없이 X-Client-IP를 위조해도 신뢰하지 않는다 → IP를 바꿔도 같은 버킷
  if (process.env.SEC_SKIP_SPOOF === "1") {
    skip("헤더 위조 점검", "SEC_SKIP_SPOOF=1");
  } else {
    let spoofLast;
    for (let i = 0; i < 12; i++) {
      spoofLast = await api("POST", "/api/auth/login", {
        body: { email: `nobody-${rand()}@example.com`, password: "wrong-Pass1!" },
        internal: false,
        headers: { "X-Client-IP": nextIp(), "X-Forwarded-For": nextIp() },
      });
    }
    check("비밀값 없는 X-Client-IP / X-Forwarded-For 위조로 한도를 우회할 수 없음 → 429", spoofLast.status === 429, spoofLast.status);
  }

  // ③ 계정 단위 한도 — IP를 바꿔가며(분산) 한 계정을 대입
  if (SECRET) {
    const target = await newUser();
    let acct;
    for (let i = 0; i < 11; i++) {
      acct = await api("POST", "/api/auth/login", { body: { email: target.email, password: "wrong-Pass1!" } }); // 매번 새 IP
    }
    check("IP를 바꿔도 같은 계정 11번 실패 → 429 (분산 대입 차단)", acct.status === 429, acct.status);
  } else {
    skip("계정 단위 한도", "SEC_INTERNAL_SECRET 없음");
  }
});

// ────────────────────────────────────────────────────────────────
await section("로그인 응답 정보 노출 (T108)", async () => {
  const user = await newUser();
  const wrong = await api("POST", "/api/auth/login", { body: { email: user.email, password: "wrong-Pass1!" } });
  const missing = await api("POST", "/api/auth/login", { body: { email: `nobody-${rand()}@example.com`, password: "wrong-Pass1!" } });
  check("틀린 비밀번호 / 없는 이메일이 같은 상태·메시지", wrong.status === 401 && missing.status === 401 && wrong.json?.message === missing.json?.message);

  // 응답 시간 — 유효한 더미 해시 덕분에 없는 계정도 bcrypt 시간(수십~수백 ms)이 걸려야 한다
  const t0 = Date.now();
  await api("POST", "/api/auth/login", { body: { email: `nobody-${rand()}@example.com`, password: "wrong-Pass1!" } });
  const missingMs = Date.now() - t0;
  check(`없는 이메일 로그인이 bcrypt 시간만큼 걸림 (${missingMs}ms ≥ 50ms) — 타이밍으로 계정 존재 여부 추측 불가`, missingMs >= 50, `${missingMs}ms`);
});

// ────────────────────────────────────────────────────────────────
await section("리프레시 토큰 폐기·회전·재사용 감지 (T106)", async () => {
  const u = await newUser();
  const t1 = u.refreshToken;
  check("로그인 응답에 refreshToken 포함", typeof t1 === "string" && t1.split(".").length === 3);

  const r1 = await refreshWith(t1);
  const t2 = r1.json?.data?.refreshToken;
  check("refresh 성공 + 새 refreshToken 발급(회전)", r1.status === 200 && typeof t2 === "string" && t2 !== t1, r1.status);
  check("새 accessToken 발급", typeof r1.json?.data?.accessToken === "string");

  const graceReuse = await refreshWith(t1);
  check("회전 직후(유예 시간 안) 같은 토큰 동시 사용은 정상 경쟁으로 허용", graceReuse.status === 200, graceReuse.status);
  const t3 = graceReuse.json?.data?.refreshToken;

  // 로그아웃 → 즉시 갱신 불가 (유예가 로그아웃에는 적용되면 안 된다)
  const v = await newUser();
  const out = await api("POST", "/api/auth/logout", { body: { refreshToken: v.refreshToken } });
  check("로그아웃 200", out.status === 200);
  const afterLogout = await refreshWith(v.refreshToken);
  check("로그아웃한 refreshToken은 즉시 거부 (탈취 토큰 7일 유효 문제 해결)", afterLogout.status === 401, afterLogout.status);

  // 회전 직후 로그아웃 — 유예 시간 안이라도 체인이 끊겼으면 옛 토큰으로 되살릴 수 없다
  const w = await newUser();
  const rotated = (await refreshWith(w.refreshToken)).json?.data?.refreshToken;
  await api("POST", "/api/auth/logout", { body: { refreshToken: rotated } });
  const revived = await refreshWith(w.refreshToken);
  check("회전 직후 로그아웃하면 유예 시간 안의 옛 토큰도 거부 → 401", revived.status === 401, revived.status);

  const noTokenLogout = await api("POST", "/api/auth/logout", { body: {} });
  check("토큰 없는 로그아웃도 에러 없이 200 (Access Token 만료 후에도 로그아웃 가능)", noTokenLogout.status === 200);

  // 재사용 감지 — 유예(10초) 이후에 옛 토큰이 다시 오면 체인 전체 폐기
  console.log("  … 유예 시간(10초) 대기 중");
  await sleep(11000);
  const reuse = await refreshWith(t1);
  check("유예 시간이 지난 옛 토큰 재사용 → 401", reuse.status === 401, reuse.status);
  const afterReuse = await refreshWith(t3 ?? t2);
  check("재사용 감지 시 같은 체인의 최신 토큰도 폐기 → 401 (탈취자·정상 사용자 모두 재로그인)", afterReuse.status === 401, afterReuse.status);

  // 변조/무관 토큰
  check("서명이 틀린 토큰 거부", (await refreshWith(t1.slice(0, -4) + "AAAA")).status === 401);
  check("쿠키 없는 refresh 거부", (await api("POST", "/api/auth/refresh")).status === 401);
});

// ────────────────────────────────────────────────────────────────
await section("게시글 HTML sanitize — 저장/조회 (T103)", async () => {
  const u = await newUser();
  const payload = [
    "<p>안전한 문단</p>",
    '<p style="text-align: center">가운데 정렬</p>',
    '<iframe src="https://evil.example/login"></iframe>',
    '<div style="position:fixed;inset:0;z-index:9999;background:#fff">덮개</div>',
    '<form action="https://evil.example"><input name="pw"><button>로그인</button></form>',
    '<a href="https://example.com" target="_blank">외부 링크</a>',
    '<a href="javascript:alert(1)">js 링크</a>',
    '<img src="x" onerror="alert(1)">',
    "<script>alert(1)</script>",
    '<pre><code class="language-ts">const a = 1;</code></pre>',
    '<a href="https://evil.example/login" class="fixed inset-0 z-50">class 덮개</a>',
  ].join("");
  const slug = `sectest-${rand()}`;
  const created = await api("POST", "/api/posts", { token: u.token, body: { title: "[sectest] sanitize", slug, content: payload, status: "PUBLISHED" } });
  check("게시글 생성 201", created.status === 201, JSON.stringify(created.json));

  const got = await api("GET", `/api/posts/${slug}`, { internal: false });
  const html = got.json?.data?.content ?? "";
  check("iframe 제거", !/<iframe/i.test(html));
  check("position:fixed 오버레이 스타일 제거", !/position\s*:/i.test(html));
  check("사이트 CSS class를 빌린 오버레이 제거 (class는 language-*만 허용)", !/inset-0/.test(html));
  check("form/input/button 제거", !/<(form|input|button)/i.test(html));
  check("script 제거", !/<script/i.test(html));
  check("onerror 제거", !/onerror/i.test(html));
  check("javascript: 링크 제거", !/javascript:/i.test(html));
  check('target="_blank" 링크에 rel="noopener noreferrer" 강제', /target="_blank"[^>]*rel="noopener noreferrer"|rel="noopener noreferrer"[^>]*target="_blank"/.test(html));
  check("정상 서식(정렬 style, 코드 블록, 문단)은 유지", html.includes("text-align: center") && html.includes('class="language-ts"') && html.includes("안전한 문단"));

  // 수정 경로도 같은 sanitize를 거친다
  const patched = await api("PATCH", `/api/posts/${created.json?.data?.id}`, { token: u.token, body: { content: '<p style="position:absolute">x</p><iframe src="https://evil.example"></iframe>' } });
  check("수정(PATCH) 경로도 sanitize", patched.status === 200);
  const again = (await api("GET", `/api/posts/${slug}`, { internal: false })).json?.data?.content ?? "";
  check("수정 후에도 위험 요소 없음", !/<iframe|position/i.test(again));

  await api("DELETE", `/api/posts/${created.json?.data?.id}`, { token: u.token });
});

// ────────────────────────────────────────────────────────────────
await section("입력 검증 (T109 · T111)", async () => {
  const u = await newUser();
  const base = { title: "[sectest] validation", content: "<p>x</p>" };
  const post = (extra) => api("POST", "/api/posts", { token: u.token, body: { ...base, ...extra } });

  check("썸네일: 외부 임의 URL 거부 (400)", (await post({ thumbnailUrl: "https://evil.example/pixel.png" })).status === 400);
  check("썸네일: 다른 Cloudinary 계정 URL 거부 (400)", (await post({ thumbnailUrl: "https://res.cloudinary.com/someone-else-xyz/image/upload/a.png" })).status === 400);
  check("썸네일: http 거부 (400)", (await post({ thumbnailUrl: "http://res.cloudinary.com/x/a.png" })).status === 400);
  check("썸네일: javascript: 거부 (400)", (await post({ thumbnailUrl: "javascript:alert(1)" })).status === 400);
  check("태그 31자 거부 (400)", (await post({ tags: ["a".repeat(31)] })).status === 400);
  check("예약 슬러그 'feed' 거부 (400)", (await post({ slug: "feed" })).status === 400);
  check("슬러그 101자 거부 (400)", (await post({ slug: "a".repeat(101) })).status === 400);
  check("존재하지 않는 categoryId → 400 (500 아님)", (await post({ categoryId: "cjld2cjxh0000qzrmn831i7rn" })).status === 400);

  // 자동 생성 slug도 예약어·길이 규칙을 지킨다
  for (const [name, title] of [["예약어(New)", "New"], ["긴 제목(200자)", "a".repeat(200)]]) {
    const auto = await post({ title });
    const autoSlug = auto.json?.data?.slug ?? "";
    check(`자동 생성 slug: ${name} → 예약어가 아니고 100자 이내`, auto.status === 201 && autoSlug !== "new" && autoSlug.length <= 100, autoSlug);
    if (auto.status === 201) await api("DELETE", `/api/posts/${auto.json.data.id}`, { token: u.token });
  }

  // 태그 slug 충돌이 500을 내지 않는다 ("C#"과 "C" → 둘 다 slug "c")
  const a = rand();
  const clash = await post({ tags: [`${a}C#`, `${a}C`, "😀", "🙂"], slug: `sectest-${rand()}` });
  check("slug가 겹치는/비어버리는 태그 이름도 500 없이 생성", clash.status === 201, JSON.stringify(clash.json));
  if (clash.status === 201) await api("DELETE", `/api/posts/${clash.json.data.id}`, { token: u.token });

  const gdel = await api("POST", "/api/comments/x/guest-delete", { body: { password: "a".repeat(101) } });
  check("게스트 삭제 비밀번호 101자 거부 (400)", gdel.status === 400, gdel.status);
});

// ────────────────────────────────────────────────────────────────
await section("댓글·조회·태그 — 전체 비평 후속 (Phase 10)", async () => {
  const u = await newUser();
  const tag = `sectest${rand()}`;
  const created = await api("POST", "/api/posts", { token: u.token, body: { title: "[sectest] comments", content: "<p>x</p>", slug: `sectest-${rand()}`, tags: [tag] } });
  const id = created.json?.data?.id;
  const slug = created.json?.data?.slug;
  const hasTag = async () => (await api("GET", "/api/tags")).json?.data?.find((t) => t.name === tag);
  check("임시저장 글에만 쓰인 태그는 공개되지 않음", (await hasTag()) === undefined);
  await api("PATCH", `/api/posts/${id}/status`, { token: u.token, body: { status: "PUBLISHED" } });
  check("발행하면 태그와 postCount가 내려옴", (await hasTag())?.postCount === 1);

  const badToken = await api("POST", `/api/posts/${id}/comments`, { token: "expired.or.invalid", body: { content: "x" } });
  check("무효 토큰 댓글 → 401 (조용히 게스트로 취급하지 않음)", badToken.status === 401, badToken.status);

  // 답글을 7번 이어 달아도 트리는 5단계를 넘지 않는다
  // (댓글 한도가 IP당 10회/분이라, 스모크 테스트 직후 1분 안에 실행하면 429로 실패할 수 있다)
  let parentId;
  for (let i = 0; i < 7; i++) {
    const c = await api("POST", `/api/posts/${id}/comments`, { token: u.token, body: { content: `답글 ${i}`, parentId } });
    if (c.status !== 201) {
      check("답글 작성 201", false, JSON.stringify(c.json));
      break; // 아래의 글 삭제까지는 반드시 진행한다 — 테스트 글이 공개 상태로 남지 않도록
    }
    parentId = c.json.data.id;
  }
  const depthOf = (nodes) => (nodes.length === 0 ? -1 : 1 + Math.max(...nodes.map((n) => depthOf(n.replies))));
  const tree = (await api("GET", `/api/posts/${id}/comments`)).json?.data;
  check("답글 깊이 상한 5단계, 댓글 7개 모두 유지", depthOf(tree?.comments ?? []) === 5 && tree?.totalCount === 7, `${depthOf(tree?.comments ?? [])} / ${tree?.totalCount}`);

  const before = (await api("GET", `/api/posts/${slug}`)).json?.data;
  await api("POST", `/api/posts/${id}/view`);
  const after = (await api("GET", `/api/posts/${slug}`)).json?.data;
  check("조회 기록은 viewCount만 올리고 updatedAt은 그대로", after?.viewCount === before?.viewCount + 1 && after?.updatedAt === before?.updatedAt, `${before?.viewCount}→${after?.viewCount}`);

  check("목록 검색어 101자 거부 (400)", (await api("GET", `/api/posts?q=${"a".repeat(101)}`)).status === 400);
  await api("DELETE", `/api/posts/${id}`, { token: u.token });
});

// ────────────────────────────────────────────────────────────────
await section("업로드 — 파일 내용 검증 (T107)", async () => {
  const u = await newUser();
  const boundary = "----sectest" + rand();
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="evil.png"\r\nContent-Type: image/png\r\n\r\n`),
    Buffer.from("<html><script>alert(1)</script></html> 이것은 PNG가 아닙니다"),
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  const res = await api("POST", "/api/posts/upload-image", { token: u.token, raw: body, body: true, headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` } });
  check("MIME만 image/png로 속인 HTML 파일 → 400 (Cloudinary로 전달되지 않음)", res.status === 400, `${res.status} ${JSON.stringify(res.json)}`);
  const noAuth = await api("POST", "/api/posts/upload-image", { raw: body, body: true, headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` } });
  check("비로그인 업로드 401", noAuth.status === 401);
});

// ────────────────────────────────────────────────────────────────
await section("검색 와일드카드·Rate Limit (T112)", async () => {
  const all = await api("GET", "/api/posts?limit=1", { internal: false });
  const total = all.json?.data?.pagination?.totalCount ?? 0;
  const pct = await api("GET", "/api/search?q=%25", { ip: nextIp() });
  check(`검색어 "%"가 모든 글(${total}건)에 매치되지 않음 (리터럴 검색)`, total === 0 || pct.json?.data?.pagination?.totalCount < total, JSON.stringify(pct.json?.data?.pagination));
  const us = await api("GET", "/api/search?q=_", { ip: nextIp() });
  check('검색어 "_"가 모든 글에 매치되지 않음', total === 0 || us.json?.data?.pagination?.totalCount < total, JSON.stringify(us.json?.data?.pagination));

  // 전용 한도 (분당 30회, IP 기준)
  const ip = nextIp();
  let last;
  for (let i = 0; i < 32; i++) last = await api("GET", "/api/search?q=test", { ip });
  if (SECRET) check("검색 31번째부터 429 (분당 30회)", last.status === 429, last.status);
  else skip("검색 Rate Limit", "SEC_INTERNAL_SECRET 없음 — 같은 IP 버킷이 이미 소진됐을 수 있다");
});

// ────────────────────────────────────────────────────────────────
await section("인가 — 관리자 라우트·소유권", async () => {
  const u = await newUser();
  check("일반 회원이 /api/admin/dashboard → 403", (await api("GET", "/api/admin/dashboard", { token: u.token })).status === 403);
  check("비로그인 /api/admin/users → 401", (await api("GET", "/api/admin/users")).status === 401);
  check("일반 회원이 AI 초안 → 403", (await api("POST", "/api/admin/ai/draft", { token: u.token, body: { idea: "테스트 글감입니다" } })).status === 403);

  const other = await newUser();
  const mine = await api("POST", "/api/posts", { token: u.token, body: { title: "[sectest] owner", content: "<p>x</p>", slug: `sectest-${rand()}` } });
  const id = mine.json?.data?.id;
  check("남의 글 수정 → 403", (await api("PATCH", `/api/posts/${id}`, { token: other.token, body: { title: "hijack" } })).status === 403);
  check("남의 DRAFT 조회(/:id/edit) → 403", (await api("GET", `/api/posts/${id}/edit`, { token: other.token })).status === 403);
  await api("DELETE", `/api/posts/${id}`, { token: u.token });
  check("삭제된 글은 작성자도 다시 수정할 수 없음 → 404", (await api("PATCH", `/api/posts/${id}`, { token: u.token, body: { title: "revive" } })).status === 404);
});

// ────────────────────────────────────────────────────────────────
await section("회원 탈퇴 (T132)", async () => {
  const u = await newUser();
  const slug = `sectest-${rand()}`;
  const publicPost = (await api("POST", "/api/posts", { token: u.token, body: { title: "[sectest] withdraw", content: "<p>x</p>", slug, status: "PUBLISHED" } })).json?.data;
  const draft = (await api("POST", "/api/posts", { token: u.token, body: { title: "[sectest] draft", content: "<p>x</p>", slug: `sectest-${rand()}` } })).json?.data;
  await api("POST", `/api/posts/${publicPost?.id}/comments`, { token: u.token, body: { content: "[sectest] 남는 댓글" } });

  const withdraw = (password, token = u.token) => api("DELETE", "/api/users/me", { token, body: { password } });
  check("비로그인 탈퇴 → 401", (await withdraw(PASSWORD, null)).status === 401);
  check("비밀번호 없이 탈퇴 → 400", (await withdraw("")).status === 400);
  check("틀린 비밀번호로 탈퇴 → 400", (await withdraw("Wrong!2345")).status === 400);

  const done = await withdraw(PASSWORD);
  check("올바른 비밀번호로 탈퇴 → 200 + 공개 글 주소만 반환", done.status === 200 && JSON.stringify(done.json?.data?.slugs) === JSON.stringify([slug]), JSON.stringify(done.json));
  check("두 번째 탈퇴 요청 → 401", (await withdraw(PASSWORD)).status === 401);
  check("남은 Access Token으로 글 작성 → 401", (await api("POST", "/api/posts", { token: u.token, body: { title: "x", content: "<p>x</p>" } })).status === 401);
  check("남은 Access Token으로 본인 글 수정 → 401", (await api("PATCH", `/api/posts/${publicPost?.id}`, { token: u.token, body: { title: "x" } })).status === 401);
  check("탈퇴 후 토큰 갱신 → 401", (await refreshWith(u.refreshToken)).status === 401);
  check("탈퇴한 계정으로 로그인 → 401", (await api("POST", "/api/auth/login", { body: { email: u.email, password: PASSWORD } })).status === 401);

  const post = await api("GET", `/api/posts/${slug}`);
  check('공개 글은 남고 작성자가 "탈퇴한 회원"', post.json?.data?.author?.name === "탈퇴한 회원", JSON.stringify(post.json?.data?.author));
  const comments = await api("GET", `/api/posts/${publicPost?.id}/comments`);
  const comment = comments.json?.data?.comments?.[0];
  check('댓글은 남고 작성자가 "탈퇴한 회원"', comment?.content === "[sectest] 남는 댓글" && comment?.author?.name === "탈퇴한 회원", JSON.stringify(comment));
  check("글·댓글 응답에 이메일 없음", !JSON.stringify([post.json, comments.json]).includes(u.email));
  const mine = await api("GET", "/api/users/me/posts", { token: u.token });
  check("비공개 글은 삭제되고 공개 글만 남음", mine.status === 200 && Boolean(draft?.id) && mine.json?.data?.pagination?.totalCount === 1, JSON.stringify(mine.json?.data?.pagination));

  const again = await api("POST", "/api/auth/signup", { body: { email: u.email, password: PASSWORD, name: "again" } });
  check("같은 이메일로 재가입 가능 (201, 새 계정)", again.status === 201 && again.json?.data?.id !== u.signup.json?.data?.id, again.status);
});

console.log(`\n결과: ✅ ${pass} 통과 / ❌ ${fail} 실패${skipped ? ` / ⏭️ ${skipped} 건너뜀` : ""}`);
process.exit(fail > 0 ? 1 : 0);
