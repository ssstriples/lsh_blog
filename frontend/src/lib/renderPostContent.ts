import { sanitizePostHtml } from "@/lib/sanitizeHtml";
import { createHighlighter } from "shiki";
import type { TocItem } from "@/types/post";

function decodeEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "").trim();
}

/** 한글을 보존하는 헤딩 slug 생성 (backend `postService.ts`의 태그 slug 생성 방식과 동일한 접근) */
function slugifyHeading(text: string, index: number): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-가-힣]/g, "");
  return base ? `${base}-${index}` : `heading-${index}`;
}

/** 본문 헤딩에 anchor용 id를 부여하고, 목차(TOC) 목록을 함께 추출한다. */
function injectHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  let index = 0;

  const result = html.replace(
    /<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (match, level: string, attrs: string, inner: string) => {
      const text = stripTags(inner);
      if (!text) return match;

      const id = slugifyHeading(text, index++);
      toc.push({ id, text, level: Number(level) });

      const cleanedAttrs = attrs.replace(/\sid="[^"]*"/g, "");
      return `<h${level}${cleanedAttrs} id="${id}">${inner}</h${level}>`;
    },
  );

  return { html: result, toc };
}

let highlighterPromise: ReturnType<typeof createHighlighter> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: [
        "javascript",
        "typescript",
        "jsx",
        "tsx",
        "json",
        "bash",
        "css",
        "html",
        "sql",
        "python",
        "yaml",
        "markdown",
        "plaintext",
      ],
    });
  }
  return highlighterPromise;
}

/** `<pre><code class="language-xxx">...</code></pre>` 코드 블록을 Shiki로 하이라이팅한다. */
async function highlightCodeBlocks(html: string): Promise<string> {
  const highlighter = await getHighlighter();
  const codeBlockPattern = /<pre>\s*<code(?:\s+class="language-([\w-]*)")?[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/g;

  const matches = [...html.matchAll(codeBlockPattern)];
  if (matches.length === 0) return html;

  let result = html;
  for (const match of matches) {
    const [full, lang, rawCode] = match;
    const code = decodeEntities(rawCode);
    const loadedLangs = highlighter.getLoadedLanguages();
    const resolvedLang = lang && loadedLangs.includes(lang) ? lang : "plaintext";

    const highlighted = highlighter.codeToHtml(code, {
      lang: resolvedLang,
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
      // github-dark의 주석 색은 배경과 대비가 3:1이라 읽기 어렵다 (편집기의 다크 주석 색과 같은 값으로 교체)
      colorReplacements: { "github-dark": { "#6a737d": "#8b949e" } },
    });

    // 문자열로 넘기면 코드 안의 `$&`, `$'` 등이 치환 패턴으로 해석되어 본문이 깨진다 → 함수로 넘긴다
    result = result.replace(full, () => highlighted);
  }

  return result;
}

/** 넓은 표가 휴대폰에서 페이지 전체를 옆으로 밀지 않도록 표만 따로 스크롤되게 감싼다 (tabIndex: 키보드로도 스크롤) */
function wrapTables(html: string): string {
  return html
    .replace(/<table\b/g, '<div class="table-scroll" tabindex="0" role="region" aria-label="표"><table')
    .replace(/<\/table>/g, "</table></div>");
}

/** 게시글 본문(HTML)을 렌더링용으로 가공한다: sanitize → 헤딩 id/TOC 추출 → 표 감싸기 → 코드 하이라이팅. */
export async function renderPostContent(rawHtml: string): Promise<{ html: string; toc: TocItem[] }> {
  // 백엔드 저장 시와 같은 규칙으로 렌더 직전에 한 번 더 sanitize (이미 저장된 옛 글·DB 직접 수정 대비)
  const sanitized = sanitizePostHtml(rawHtml);
  const { html: withIds, toc } = injectHeadingIds(sanitized);
  const highlighted = await highlightCodeBlocks(wrapTables(withIds));

  return { html: highlighted, toc };
}
