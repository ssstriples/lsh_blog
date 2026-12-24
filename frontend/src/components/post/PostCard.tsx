import Link from "next/link";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/formatDate";
import type { PostSummary } from "@/types/post";

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link href={`/posts/${post.slug}`} className="block h-full">
      <Card className="h-full transition-shadow hover:shadow-md">
        {post.thumbnailUrl && (
          <div className="relative aspect-video w-full overflow-hidden">
            <Image
              src={post.thumbnailUrl}
              alt={post.title}
              fill
              sizes="(min-width: 768px) 33vw, 100vw"
              className="object-cover"
            />
          </div>
        )}
        <CardHeader>
          <CardTitle className="line-clamp-2 text-lg font-semibold">{post.title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
            <span>{post.author.name}</span>
            {post.publishedAt && (
              <>
                <span aria-hidden>·</span>
                <span className="whitespace-nowrap">{formatDate(post.publishedAt)}</span>
              </>
            )}
          </div>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map(({ tag }) => (
                <Badge key={tag.id} variant="outline">
                  #{tag.name}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
