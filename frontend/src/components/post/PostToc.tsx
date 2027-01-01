import type { TocItem } from "@/types/post";

export function PostToc({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;

  const minLevel = Math.min(...items.map((item) => item.level));

  return (
    <nav
      aria-label="목차"
      className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-56 shrink-0 self-start overflow-y-auto lg:block"
    >
      <p className="text-foreground mb-2 text-sm font-medium">목차</p>
      <ul className="text-muted-foreground flex flex-col border-l text-sm">
        {items.map((item) => (
          <li key={item.id} style={{ paddingLeft: `${(item.level - minLevel) * 0.75 + 0.75}rem` }}>
            <a href={`#${item.id}`} className="hover:text-foreground line-clamp-2 py-1">
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
