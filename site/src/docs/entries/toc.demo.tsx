import * as React from "react";
import { Toc, type TocHashAdapter } from "@/components/ui/toc";
import type { DemoProps } from "../types";
import { ARTICLE_TITLE, ArticleBody, ArticleByline, SECTIONS } from "./article-reader.sample";

/**
 * 文档站自己用 hash 做路由 (#/biz/toc), 所以目录的 "hash" 写在路由后面的查询里: #/biz/toc?toc=prices.
 * 普通页面不用给, 默认就是 location.hash.
 */
const DOCS_HASH: TocHashAdapter = {
  read: () => new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("toc"),
  write: (id) => {
    const [path, query = ""] = window.location.hash.split("?");
    const q = new URLSearchParams(query);
    q.set("toc", id);
    window.history.replaceState(window.history.state, "", `${path}?${q}`);
  },
};

/** 长文 + 右侧粘顶目录: 滚动时高亮跟随, 点击跳到那一节且 48px 粘顶页头不遮标题 */
export default function TocDemo({ values, onEvent }: DemoProps) {
  const pane = React.useRef<HTMLDivElement>(null);
  const article = React.useRef<HTMLDivElement>(null);
  const offset = Number(values.offset);
  const drawer = values.variant === "drawer";
  const deep = String(values.deepLink);
  const toc = (
    <Toc
      key={`${values.source}-${deep}`}
      {...(values.source === "items" ? { items: SECTIONS.map((s) => ({ ...s })) } : { source: article, levels: [2] })}
      scrollContainer={pane}
      offset={offset}
      variant={drawer ? "drawer" : "rail"}
      hash={DOCS_HASH}
      initialId={deep === "hash" ? undefined : deep || null}
      onActiveChange={(id) => values.log && id && onEvent?.(`当前节: ${SECTIONS.find((s) => s.id === id)?.label ?? id}`)}
    />
  );
  return (
    <div ref={pane} className="relative h-[600px] w-full overflow-y-auto bg-background scrollbar-thin">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b bg-background/90 px-4 backdrop-blur" style={{ height: offset }}>
        <span className="truncate text-sm font-medium">{ARTICLE_TITLE}</span>
        {drawer ? <div className="ml-auto shrink-0">{toc}</div> : null}
      </header>
      <div className="mx-auto grid max-w-[960px] grid-cols-[minmax(0,680px)] justify-center gap-12 px-5 pt-8 pb-24 md:grid-cols-[minmax(0,680px)_180px]">
        <div className="min-w-0">
          <h1 className="mb-4 text-[28px] leading-tight font-semibold tracking-tight">{ARTICLE_TITLE}</h1>
          <ArticleByline />
          <div ref={article} className="mt-8">
            <ArticleBody />
          </div>
        </div>
        {!drawer ? (
          <div className="hidden md:block">
            <div className="sticky" style={{ top: offset + 24 }}>
              {toc}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
