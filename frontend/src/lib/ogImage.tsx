import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * ImageResponse(satori)는 기본 폰트에 한글이 없어 제목이 □□□로 나온다.
 * 한글 폰트 파일 전체(수 MB)는 ImageResponse 번들 상한(500KB)을 넘으므로, Google Fonts CSS API의 `text=` 파라미터로
 * **이미지에 실제로 쓰는 글자만** 담긴 서브셋 폰트를 받아온다. 실패하면 null — 호출부가 라틴 문자만으로 대체한다.
 */
async function loadKoreanFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(cssUrl, { cache: "force-cache" })).text();
    // satori는 woff2를 읽지 못한다 — truetype/opentype 주소만 사용
    const fontUrl = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!fontUrl) return null;
    const res = await fetch(fontUrl, { cache: "force-cache" });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** 한글 폰트를 못 받았을 때 쓸 수 있는지 — 기본 폰트로 그릴 수 있는 문자만 있으면 true */
const isLatinOnly = (text: string) => /^[\x20-\x7E]*$/.test(text);

interface OgCardOptions {
  title?: string;
  /** 제목 아래 한 줄 (예: "작성자 · 2026년 10월 31일") */
  meta?: string;
  tags?: string[];
}

/** 블로그 공통 OG 카드 — 사이트 기본 이미지와 게시글별 이미지가 같은 레이아웃을 쓴다 */
export async function renderOgCard({ title, meta, tags = [] }: OgCardOptions) {
  const hostname = new URL(SITE_URL).host;
  const shownTags = tags.slice(0, 4).map((tag) => `#${tag}`);
  const allText = [SITE_NAME, hostname, title, meta, ...shownTags].filter(Boolean).join(" ");

  const font = await loadKoreanFont(allText);
  // 폰트가 없으면 한글 부분은 그리지 않는다 (□ 대신 사이트 이름만 보이는 카드)
  const usable = (text?: string) => (text && (font || isLatinOnly(text)) ? text : undefined);
  const safeTitle = usable(title);
  const safeMeta = usable(meta);
  const safeTags = shownTags.filter((tag) => usable(tag));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "linear-gradient(135deg, #0b0b0b 0%, #1c2a3f 100%)",
        color: "#f0efec",
        fontFamily: font ? "Noto Sans KR" : undefined,
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, color: "#9fb7d9" }}
      >
        <div style={{ width: 14, height: 14, borderRadius: 7, background: "#3987e5" }} />
        {SITE_NAME}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            fontSize: safeTitle && safeTitle.length > 40 ? 56 : 68,
            fontWeight: 700,
            lineHeight: 1.25,
            lineClamp: 3,
            display: "block",
          }}
        >
          {safeTitle ?? SITE_NAME}
        </div>
        {safeMeta && <div style={{ fontSize: 30, color: "#c3c2b7" }}>{safeMeta}</div>}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", gap: 12 }}>
          {safeTags.map((tag) => (
            <div
              key={tag}
              style={{
                fontSize: 26,
                padding: "6px 18px",
                borderRadius: 999,
                border: "2px solid #3a4a63",
                color: "#c3c2b7",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 26, color: "#898781" }}>{hostname}</div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: font
        ? [{ name: "Noto Sans KR", data: font, weight: 700, style: "normal" }]
        : undefined,
    },
  );
}
