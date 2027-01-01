/** 서버에서 sanitize + 코드 하이라이팅까지 완료된 HTML을 그대로 렌더링한다 (`lib/renderPostContent.ts` 참고). */
export function PostContent({ html }: { html: string }) {
  return (
    <article
      className="post-content prose prose-neutral dark:prose-invert prose-headings:scroll-mt-20 prose-pre:bg-transparent prose-pre:p-0 prose-code:before:content-none prose-code:after:content-none prose-a:text-primary prose-a:underline-offset-4 max-w-none break-words"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
