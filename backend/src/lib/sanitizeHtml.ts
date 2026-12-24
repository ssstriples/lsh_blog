import DOMPurify from "isomorphic-dompurify";

/**
 * 게시글 본문(HTML) sanitize — 백엔드(저장 시)와 프론트엔드(렌더 시)가 **같은 규칙**을 쓴다.
 * ⚠️ 이 파일은 `frontend/src/lib/sanitizeHtml.ts`와 내용이 같아야 한다 (scripts/security-test.mjs가 일치 여부를 검사한다).
 *
 * 회원가입이 열려 있어 모든 회원의 글은 "신뢰할 수 없는 입력"이다. 스크립트 실행(XSS)뿐 아니라 **화면을 속이는 공격**도 막는다:
 * - iframe/object/embed: 외부 페이지(피싱 폼)를 글 안에 끼워 넣을 수 있다 → 금지. (에디터에 iframe 기능이 없다. 영상 임베드가 필요해지면
 *   허용 도메인 목록을 두고 hook에서 src를 검사하는 방식으로 추가한다.)
 * - form/input/button 등: 가짜 로그인 폼 → 금지
 * - style 속성: `position:fixed; inset:0` 으로 글이 화면 전체를 덮어 클릭을 가로챈다(클릭재킹) → 정렬/너비 몇 가지 속성만 허용
 * - class 속성: 사이트 CSS에 이미 있는 `fixed inset-0 z-50` 같은 클래스를 빌려 style 없이도 같은 덮개를 만들 수 있다 → 코드 블록 언어 표시만 허용
 * - target="_blank" 링크: 새 창이 `window.opener`로 원래 탭을 조작(reverse tabnabbing) → rel="noopener noreferrer" 강제
 */
const FORBID_TAGS = [
  "iframe", "frame", "frameset", "object", "embed", "applet",
  "form", "input", "button", "textarea", "select", "option", "label",
  "style", "link", "meta", "base", "svg", "math",
];
const FORBID_ATTR = ["formaction", "action", "srcdoc", "ping"];

/** TipTap이 만드는 인라인 스타일만 남긴다: 문단 정렬(text-align), 표 열 너비(width/min-width) */
const ALLOWED_STYLE_PROPERTIES: Record<string, RegExp> = {
  "text-align": /^(left|right|center|justify)$/,
  width: /^\d{1,4}(\.\d{1,2})?(px|%)$/,
  "min-width": /^\d{1,4}(\.\d{1,2})?(px|%)$/,
};

/** 에디터(TipTap)가 만드는 class는 코드 블록의 `language-xxx`뿐이다 */
const ALLOWED_CLASS = /^language-[\w-]+$/;

function filterClass(value: string): string {
  return value
    .split(/\s+/)
    .filter((name) => ALLOWED_CLASS.test(name))
    .join(" ");
}

function filterStyle(style: string): string {
  return style
    .split(";")
    .map((declaration) => declaration.trim())
    .filter(Boolean)
    .map((declaration) => {
      const index = declaration.indexOf(":");
      if (index === -1) return null;
      const property = declaration.slice(0, index).trim().toLowerCase();
      const value = declaration.slice(index + 1).trim().toLowerCase();
      return ALLOWED_STYLE_PROPERTIES[property]?.test(value) ? `${property}: ${value}` : null;
    })
    .filter((declaration): declaration is string => declaration !== null)
    .join("; ");
}

/** DOM 라이브러리 타입(Element) 없이도 컴파일되도록 hook이 쓰는 메서드만 구조적으로 선언한다 (백엔드 tsconfig에는 DOM lib이 없다) */
interface HookNode {
  nodeType: number;
  tagName: string;
  hasAttribute(name: string): boolean;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

let hooksInstalled = false;

function installHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;

  DOMPurify.addHook("afterSanitizeAttributes", ((node: HookNode) => {
    if (node.nodeType !== 1) return;

    if (node.hasAttribute("style")) {
      const filtered = filterStyle(node.getAttribute("style") ?? "");
      if (filtered) node.setAttribute("style", filtered);
      else node.removeAttribute("style");
    }

    if (node.hasAttribute("class")) {
      const filtered = filterClass(node.getAttribute("class") ?? "");
      if (filtered) node.setAttribute("class", filtered);
      else node.removeAttribute("class");
    }

    if (node.tagName === "A") {
      // 외부로 나가는 링크는 항상 noopener noreferrer — target이 없어도 붙여서 나쁠 것이 없다
      if (node.hasAttribute("target") || /^https?:/i.test(node.getAttribute("href") ?? "")) {
        node.setAttribute("rel", "noopener noreferrer");
      }
      if (node.hasAttribute("target") && node.getAttribute("target") !== "_blank") node.removeAttribute("target");
    }
  }) as never);
}

/** 게시글 본문(HTML)의 위험 요소를 제거한다. */
export function sanitizePostHtml(html: string): string {
  installHooks();
  return DOMPurify.sanitize(html, {
    FORBID_TAGS,
    FORBID_ATTR,
    // TipTap이 생성하는 마크업을 허용하기 위한 확장 속성 (class 값은 위 hook이 다시 거른다)
    ADD_ATTR: ["target", "rel", "class", "data-language"],
  });
}
