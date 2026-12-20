import * as React from "react";
import { BookmarkIcon, ChevronLeftIcon, MessageSquareIcon, Share2Icon, ThumbsUpIcon } from "lucide-react";
import { ArticleReader } from "@/components/ui/article-reader";
import { Button } from "@/components/ui/button";
import { NextUp } from "@/components/ui/next-up";
import { Toc } from "@/components/ui/toc";
import { useReaderLayout } from "@/components/ui/reader-context";
import type { DemoProps } from "../types";
import { ARTICLE_TITLE, ArticleBody, ArticleByline, Hero, NEXT, NextThumb } from "./article-reader.sample";

const HEADER = 48;

/** 互动栏: 普通 Button. 从阅读页上下文知道自己在右栏 (竖排) 还是底栏 (横排) */
function Rail() {
  const narrow = useReaderLayout()?.layout === "narrow";
  const [liked, setLiked] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const items = [
    { icon: ThumbsUpIcon, label: "赞", count: 128 + (liked ? 1 : 0), on: liked, toggle: () => setLiked((v) => !v) },
    { icon: BookmarkIcon, label: "收藏", count: 46 + (saved ? 1 : 0), on: saved, toggle: () => setSaved((v) => !v) },
    { icon: MessageSquareIcon, label: "评论", count: 23 },
    { icon: Share2Icon, label: "分享" },
  ];
  return (
    <>
      {items.map(({ icon: Icon, label, count, on, toggle }) => (
        <Button
          key={label}
          variant="ghost"
          size="sm"
          aria-pressed={toggle ? on : undefined}
          aria-label={count != null ? `${label} ${count}` : label}
          onClick={toggle}
          className={narrow ? "gap-1.5 px-2 text-muted-foreground aria-pressed:text-foreground" : "h-auto flex-col gap-1 px-2 py-2 text-xs font-normal text-muted-foreground aria-pressed:text-foreground"}
        >
          <Icon className={on ? "fill-current" : undefined} aria-hidden />
          <span aria-hidden>{count ?? label}</span>
        </Button>
      ))}
    </>
  );
}

/** 信息流里点开一篇文章: 内部滚动容器 + 48px 粘顶页头; 拖宽度看三栏变手机布局 (按容器宽度, 不按视口) */
export default function ArticleReaderDemo({ values, onEvent }: DemoProps) {
  const pane = React.useRef<HTMLDivElement>(null);
  const width = Number(values.width);
  const [layout, setLayout] = React.useState<"wide" | "narrow">("wide");
  const [actual, setActual] = React.useState(width);
  React.useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setActual(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="flex h-full w-full justify-center bg-muted/40">
      <div ref={pane} className="relative h-[680px] w-full overflow-y-auto border-x bg-background scrollbar-thin" style={{ maxWidth: width }}>
        <div className="sticky top-0 z-30 flex items-center gap-2 border-b bg-background/90 px-3 backdrop-blur" style={{ height: HEADER }}>
          <Button variant="ghost" size="icon-sm" aria-label="返回信息流">
            <ChevronLeftIcon />
          </Button>
          <span className="truncate text-sm text-muted-foreground">信息流 · 价格观察</span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
            {actual}px · {layout === "wide" ? "三栏" : "手机布局"}
          </span>
        </div>
        <ArticleReader
          title={ARTICLE_TITLE}
          byline={
            <ArticleByline
              action={
                <Button variant="outline" size="sm" onClick={() => onEvent?.("已在群里 @ 价格观察")}>
                  在群里 @ 它
                </Button>
              }
            />
          }
          hero={<Hero />}
          heroCaption="题图: DDR5 内存条"
          toc={values.toc ? <Toc hash={false} /> : undefined}
          rail={values.rail ? <Rail /> : undefined}
          progress={Boolean(values.progress)}
          measure={Number(values.measure)}
          breakpoint={Number(values.breakpoint)}
          scrollContainer={pane}
          offset={HEADER}
          onLayoutChange={setLayout}
          footer={
            <NextUp
              title={NEXT.title}
              summary={NEXT.summary}
              meta={NEXT.meta}
              thumb={<NextThumb />}
              onEnter={(via) => onEvent?.(via === "pull" ? `拉动进入: ${NEXT.title}` : `进入: ${NEXT.title}`)}
              pullToEnter
            />
          }
        >
          <ArticleBody />
        </ArticleReader>
      </div>
    </div>
  );
}
