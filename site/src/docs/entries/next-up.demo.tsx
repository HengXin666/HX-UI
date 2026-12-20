import * as React from "react";
import { NextUp } from "@/components/ui/next-up";
import type { DemoProps } from "../types";
import { ARTICLE_TITLE, ArticleBody, ArticleByline, NEXT, NextThumb } from "./article-reader.sample";

const SECOND = { title: NEXT.title, summary: NEXT.summary, meta: NEXT.meta };
const THIRD = {
  title: "显卡也在涨: RTX 5070 和 RX 9070 现在谁更值",
  summary: "两张卡这个月都涨了两三百元, 按 1440p 下的帧数和功耗重新算了一遍每帧成本, 结论和上市时不太一样.",
  meta: ["价格观察", "3 天前", "7 分钟读完"],
};

/** 内部滚动容器里读完一篇, 文末「接着读」; 滚到底继续往下拉超过阈值进入下一篇, 不到阈值回弹 */
export default function NextUpDemo({ values, onEvent }: DemoProps) {
  const pane = React.useRef<HTMLDivElement>(null);
  const [n, setN] = React.useState(0);
  const reading = n === 0 ? { title: ARTICLE_TITLE } : n === 1 ? SECOND : THIRD;
  const next = n === 0 ? SECOND : n === 1 ? THIRD : null;
  const enter = (via: "click" | "pull") => {
    onEvent?.(`${via === "pull" ? "拉动进入" : "进入"}: ${next?.title}`);
    setN((i) => i + 1);
    pane.current?.scrollTo({ top: 0 });
  };
  return (
    <div ref={pane} className="relative h-[560px] w-full overflow-y-auto bg-background scrollbar-thin">
      <article className="mx-auto max-w-[680px] px-5 pt-8 pb-10">
        <h1 className="mb-4 text-[28px] leading-tight font-semibold tracking-tight">{reading.title}</h1>
        <ArticleByline />
        <div className="mt-8">
          {n === 0 && values.content === "long" ? (
            <ArticleBody />
          ) : (
            <p className="text-[15px] leading-[1.85] text-muted-foreground">
              {"summary" in reading ? reading.summary : "快讯: 32GB DDR5 6000 套条本周均价 829 元, 比 10 月初涨了 18.6%."} 正文略. 往下滚到底, 再继续往下拉 (滚轮或手指), 超过阈值进入下一篇; 不到阈值停手会弹回去. 也可以直接点卡片或 Tab 到卡片按回车.
            </p>
          )}
        </div>
        <footer className="mt-10 border-t pt-8">
          {next ? (
            <NextUp
              key={n}
              title={next.title}
              summary={next.summary}
              meta={next.meta}
              thumb={<NextThumb />}
              onEnter={enter}
              pullToEnter={Boolean(values.pullToEnter)}
              pullThreshold={Number(values.pullThreshold)}
              scrollContainer={pane}
            />
          ) : (
            <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
              <p>没有下一篇时 NextUp 不渲染 (title 为空).</p>
              <button type="button" className="text-foreground underline underline-offset-4" onClick={() => setN(0)}>
                回到第一篇
              </button>
            </div>
          )}
        </footer>
      </article>
    </div>
  );
}
