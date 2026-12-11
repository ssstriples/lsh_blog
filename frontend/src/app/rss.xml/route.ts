import { getFeedPosts } from "@/lib/posts";
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/lib/site";

/** /rss.xml — RSS 2.0 피드 (최신 공개 글 20개). 1시간마다 다시 생성한다. */
export const revalidate = 3600;

const FEED_SIZE = 20;

/** XML 특수문자 이스케이프 — 제목/요약에 &, <, " 등이 있으면 피드 전체가 깨진다 */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  // 빌드 시점처럼 API에 닿지 못하면 빈 피드로 응답하고, 다음 재생성(revalidate) 때 다시 시도한다
  const posts = await getFeedPosts(FEED_SIZE, revalidate).catch((err) => {
    console.warn(`[rss] 게시글 조회 실패 — 빈 피드로 생성합니다: ${String(err)}`);
    return [];
  });

  const items = posts
    .map((post) => {
      const url = absoluteUrl(`/posts/${post.slug}`);
      const categories = post.tags
        .map(({ tag }) => `<category>${escapeXml(tag.name)}</category>`)
        .join("");
      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(post.excerpt)}</description>
      <dc:creator>${escapeXml(post.author.name)}</dc:creator>
      <pubDate>${new Date(post.publishedAt ?? post.createdAt).toUTCString()}</pubDate>${categories}
    </item>`;
    })
    .join("");

  const lastBuild = posts[0]
    ? new Date(posts[0].updatedAt).toUTCString()
    : new Date(0).toUTCString();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${absoluteUrl("/")}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>ko-KR</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${absoluteUrl("/rss.xml")}" rel="self" type="application/rss+xml" />${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
