#!/usr/bin/env node
/**
 * 카테고리 만들기 (관리자 전용 API 호출) — 아직 관리자 화면에 카테고리 관리 UI가 없어서 만든 보조 스크립트.
 *
 * 사용법 (Node 22+):
 *   ADMIN_API_URL=https://api.example.com \
 *   ADMIN_EMAIL=내관리자@example.com ADMIN_PASSWORD='...' \
 *   node scripts/admin-create-category.mjs "프로젝트 회고" "개발 환경" "백엔드"
 *
 * - 인자로 준 이름마다 카테고리를 하나씩 만든다. 이미 있으면 서버가 에러를 돌려주고, 그 줄만 실패로 표시된다.
 * - slug는 서버가 이름에서 자동 생성한다(한글 이름은 한글 그대로 슬러그가 된다). URL을 영문으로 쓰고 싶으면 "이름=slug" 형태로 쓴다 (예: "백엔드=backend").
 * - 비밀번호는 셸 히스토리에 남지 않게 환경변수로만 받는다.
 */
const API = (process.env.ADMIN_API_URL ?? "http://localhost:4100").replace(/\/$/, "");
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
const names = process.argv.slice(2);

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || names.length === 0) {
  console.error('사용법: ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/admin-create-category.mjs "이름" ["이름=slug" ...]');
  process.exit(1);
}

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

const login = await call("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
const token = login.json?.data?.accessToken;
if (!token) {
  console.error(`로그인 실패 (${login.status}): ${login.json?.message ?? "알 수 없는 오류"}`);
  process.exit(1);
}

let failed = 0;
for (const [index, arg] of names.entries()) {
  const [name, slug] = arg.split("=");
  const res = await call("POST", "/api/admin/categories", { name, ...(slug ? { slug } : {}), sortOrder: index }, token);
  if (res.status === 201 || res.status === 200) {
    console.log(`✅ ${name} → /category/${res.json?.data?.slug}`);
  } else {
    failed++;
    console.log(`❌ ${name} (${res.status}): ${res.json?.message ?? "실패"}`);
  }
}
process.exit(failed ? 1 : 0);
