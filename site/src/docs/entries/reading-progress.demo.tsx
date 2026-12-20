import * as React from "react";
import { ChevronLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReadingProgress } from "@/components/ui/reading-progress";
import type { DemoProps } from "../types";
import { ARTICLE_TITLE, ArticleBody, ArticleByline } from "./article-reader.sample";

const HEADER = 48;

/** 阅读页内部滚动容器里的长文: 页头底边一条细线, 读到哪走到哪; 切成短文看「短于一屏」的处理 */
export default function ReadingProgressDemo({ values }: DemoProps) {
  const pane = React.useRef<HTMLDivElement>(null);
  const article = React.useRef<HTMLDivElement>(null);
  const position = values.position as "sticky" | "fixed" | "static";
  const bar = (
    <ReadingProgress
      key={`${position}-${values.content}`}
      target={article}
      scrollContainer={pane}
      position={position}
      thickness={Number(values.thickness)}
      short={values.short as "full" | "hide"}
      offset={position === "sticky" ? HEADER : 0}
    />
  );
  return (
    <div ref={pane} className="relative h-[560px] w-full overflow-y-auto bg-background scrollbar-thin">
      <header className="sticky top-0 z-30 flex flex-col bg-background/90 backdrop-blur">
        <div className="flex items-center gap-2 border-b px-3" style={{ height: HEADER }}>
          <Button variant="ghost" size="icon-sm" aria-label="返回">
            <ChevronLeftIcon />
          </Button>
          <span className="truncate text-sm font-medium">{ARTICLE_TITLE}</span>
        </div>
        {/* static: 放在页头底边, 跟页头一起粘顶 */}
        {position === "static" ? <div className="absolute inset-x-0 bottom-0">{bar}</div> : null}
      </header>
      {position !== "static" ? bar : null}
      <div className="mx-auto max-w-[680px] px-5 pt-8 pb-16">
        <h1 className="mb-4 text-[28px] leading-tight font-semibold tracking-tight">{ARTICLE_TITLE}</h1>
        <ArticleByline />
        <div ref={article} className="mt-8">
          {values.content === "short" ? (
            <p className="text-[15px] leading-[1.85]">
              快讯: 32GB DDR5 6000 套条本周均价 829 元, 比 10 月初涨了 18.6%. 完整的价格表和装机建议见长文.
            </p>
          ) : (
            <ArticleBody />
          )}
        </div>
      </div>
    </div>
  );
}
