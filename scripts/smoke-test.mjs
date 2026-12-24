#!/usr/bin/env node
/**
 * 배포 후 스모크 테스트 (T101) — 실서버에 대해 핵심 플로우(로그인/글 작성/댓글/검색/좋아요/SEO)를 한 번에 점검한다.
 *
 * 사용법 (Node 22+, 의존성 없음):
 *   SMOKE_API_URL=https://api.example.com \
 *   SMOKE_WEB_URL=https://blog.example.com \
 *   SMOKE_EMAIL=smoke@example.com SMOKE_PASSWORD='...' \
 *   node scripts/smoke-test.mjs
 *
 * - SMOKE_EMAIL/SMOKE_PASSWORD: "테스트 전용" 일반 회원 계정(관리자 아님). 먼저 /signup 에서 가입해 둔다.
 * - 이 스크립트가 만드는 글/댓글은 제목에 [smoke-test]가 붙고, 끝에 스스로 삭제(소프트 삭제)한다.
 * - SMOKE_EMAIL을 생략하면 로그인이 필요 없는 "읽기 전용" 점검만 수행한다.
 * - 종료 코드: 모두 통과 0, 하나라도 실패 1 (CI/배포 후 훅에서 쓸 수 있다)
 */
const API = (process.env.SMOKE_API_URL ?? "http://localhost:4100").replace(/\/$/, "");
const WEB = (process.env.SMOKE_WEB_URL ?? "http://localhost:3000").replace(/\/$/, "");
const EMAIL = process.env.SMOKE_EMAIL;
const PASSWORD = process.env.SMOKE_PASSWORD;

let pass = 0;
let fail = 0;
function check(name, cond, detail = "") {
  if (cond) {
    pass++;
    console.log(`  ✅ ${name}`);
  } else {
    fail++;
    console.log(`  ❌ ${name}${detail ? ` — ${String(detail).slice(0, 200)}` : ""}`);
  }
}

async function api(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, headers: res.headers };
}

async function web(path, init) {
  return fetch(WEB + path, { redirect: "manual", ...init });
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

console.log(`API: ${API}\nWEB: ${WEB}\n계정: ${EMAIL ?? "(없음 — 읽기 전용 점검)"}`);

await section("서버 상태", async () => {
  const health = await fetch(API + "/health");
  const body = await health.json().catch(() => null);
  check("백엔드 /health 200 + DB 연결", health.status === 200 && body?.db === "connected", JSON.stringify(body));
  const home = await web("/");
  check("프론트 홈 200", home.status === 200, home.status);
});

await section("공개 API (비로그인)", async () => {
  const list = await api("GET", "/api/posts?page=1&limit=5");
  check("글 목록 200", list.status === 200 && Array.isArray(list.json?.data?.posts), list.status);
  check("카테고리 200", (await api("GET", "/api/categories")).status === 200);
  check("태그 200", (await api("GET", "/api/tags")).status === 200);
  check("검색 200", (await api("GET", "/api/search?q=a")).status === 200);
  check("검색어 없음 → 400", (await api("GET", "/api/search")).status === 400);
  check("비로그인 글쓰기 → 401", (await api("POST", "/api/posts", { body: { title: "x", content: "y" } })).status === 401);
  check("비로그인 관리자 API → 401", (await api("GET", "/api/admin/dashboard")).status === 401);
});

await section("SEO / 공개 페이지", async () => {
  const robots = await web("/robots.txt");
  const robotsText = await robots.text();
  check("robots.txt 200 + Sitemap 줄", robots.status === 200 && /Sitemap:\s*https?:\/\//.test(robotsText));
  const siteHost = new URL(WEB).host;
  const sitemap = await web("/sitemap.xml");
  const sitemapText = await sitemap.text();
  check("sitemap.xml 200", sitemap.status === 200 && sitemapText.includes("<urlset"));
  if (WEB.startsWith("https://")) {
    check(
      `sitemap/robots가 실제 도메인(${siteHost})을 가리킴 — localhost면 NEXT_PUBLIC_SITE_URL 확인`,
      !sitemapText.includes("localhost") && !robotsText.includes("localhost"),
    );
  }
  const rss = await web("/rss.xml");
  check("rss.xml 200 + RSS 형식", rss.status === 200 && (await rss.text()).includes("<rss"));
  const og = await web("/opengraph-image");
  check("OG 기본 이미지 image/png", og.status === 200 && og.headers.get("content-type") === "image/png");
  check("없는 글 → 404", (await web("/posts/smoke-not-exist-zzz")).status === 404);
  check("비로그인 /admin 접근 차단(리다이렉트)", [302, 303, 307, 308].includes((await web("/admin")).status));
  check("비로그인 /my/posts 접근 차단(리다이렉트)", [302, 303, 307, 308].includes((await web("/my/posts")).status));

  const firstPost = (await api("GET", "/api/posts?page=1&limit=1")).json?.data?.posts?.[0];
  if (firstPost) {
    const page = await web(`/posts/${encodeURIComponent(firstPost.slug)}`);
    const html = await page.text();
    check("글 상세 200", page.status === 200, page.status);
    check("상세에 og:title / canonical / JSON-LD 포함", html.includes('property="og:title"') && html.includes('rel="canonical"') && html.includes("application/ld+json"));
    const ogPost = await web(`/posts/${encodeURIComponent(firstPost.slug)}/opengraph-image`);
    check("글별 OG 이미지 image/png", ogPost.status === 200 && ogPost.headers.get("content-type") === "image/png");
  } else {
    console.log("  ℹ️ 공개된 글이 아직 없어 상세/OG 점검은 건너뜀 — 글을 발행한 뒤 다시 실행하세요");
  }
});

if (EMAIL && PASSWORD) {
  await section("로그인 → 글 작성 → 댓글 → 좋아요 → 삭제", async () => {
    const login = await api("POST", "/api/auth/login", { body: { email: EMAIL, password: PASSWORD } });
    check("로그인 200", login.status === 200, JSON.stringify(login.json));
    const token = login.json?.data?.accessToken;
    if (!token) return;
    check("잘못된 비밀번호 → 401", (await api("POST", "/api/auth/login", { body: { email: EMAIL, password: "wrong-password-!" } })).status === 401);

    const stamp = Date.now();
    const create = await api("POST", "/api/posts", {
      token,
      body: {
        title: `[smoke-test] ${stamp}`,
        content: "<p>스모크 테스트 본문 smokeneedle</p><script>alert(1)</script>",
        status: "PUBLISHED",
        tags: ["smoke-test"],
      },
    });
    check("글 작성 201", create.status === 201, JSON.stringify(create.json));
    const post = create.json?.data;
    if (!post) return;

    // 생성 응답에는 본문이 없다 — 상세를 다시 조회해 저장된 본문을 검사해야 한다
    const detail = await api("GET", `/api/posts/${post.slug}`);
    check("상세 조회 200", detail.status === 200);
    const content = detail.json?.data?.content;
    check("본문의 <script>가 제거됨(XSS sanitize)", typeof content === "string" && content.includes("smokeneedle") && !/<script/i.test(content), content);
    check("조회 기록 200", (await api("POST", `/api/posts/${post.id}/view`)).status === 200);

    const member = await api("POST", `/api/posts/${post.id}/comments`, { token, body: { content: "회원 댓글" } });
    check("회원 댓글 201", member.status === 201, JSON.stringify(member.json));
    const guest = await api("POST", `/api/posts/${post.id}/comments`, { body: { content: "게스트 댓글", guestName: "손님", guestPassword: "smoke1234" } });
    check("게스트 댓글 201", guest.status === 201, JSON.stringify(guest.json));
    const tree = await api("GET", `/api/posts/${post.id}/comments`);
    check("댓글 목록 2개", tree.json?.data?.totalCount === 2, JSON.stringify(tree.json).slice(0, 120));
    if (guest.json?.data?.id) {
      const del = await api("POST", `/api/comments/${guest.json.data.id}/guest-delete`, { body: { password: "smoke1234" } });
      check("게스트 댓글 비밀번호 삭제 200", del.status === 200, del.status);
    }

    const like = await api("POST", `/api/posts/${post.id}/like`);
    check("좋아요 200 + guestId 쿠키 발급", like.status === 200 && (like.headers.get("set-cookie") ?? "").includes("guestId="), like.headers.get("set-cookie"));
    const cookie = (like.headers.get("set-cookie") ?? "").split(";")[0];
    await api("POST", `/api/posts/${post.id}/like`, { headers: { Cookie: cookie } }); // 원복

    // 검색 인덱싱은 즉시 반영된다 (ILIKE)
    const search = await api("GET", `/api/search?q=${encodeURIComponent("smokeneedle")}`);
    check("검색에 방금 쓴 글이 나옴", search.json?.data?.posts?.some((p) => p.id === post.id), JSON.stringify(search.json).slice(0, 150));

    // 프론트 렌더링 (ISR 60초 — 처음 요청이면 즉시 생성된다)
    const page = await web(`/posts/${post.slug}`);
    check("프론트 글 상세 200", page.status === 200, page.status);

    const mine = await api("GET", "/api/users/me/posts?limit=5", { token });
    check("내 글 목록 200", mine.status === 200);

    check("글 삭제 200", (await api("DELETE", `/api/posts/${post.id}`, { token })).status === 200);
    check("삭제 후 상세 404", (await api("GET", `/api/posts/${post.slug}`)).status === 404);
  });
} else {
  console.log("\nℹ️ SMOKE_EMAIL/SMOKE_PASSWORD가 없어 로그인 이후 플로우는 건너뜁니다.");
}

console.log(`\n결과: 통과 ${pass} / 실패 ${fail}`);
process.exit(fail > 0 ? 1 : 0);
