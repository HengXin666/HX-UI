import type * as React from "react";
import { Markdown } from "@/agent";
import { chartFences } from "@/agent/fences/chart-entry";
import type { DemoProps } from "../types";
import { ARTICLE_MARKDOWN } from "./agent/article-samples";

const OFF = { cjk: false } as const;

function Column({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex h-9 shrink-0 items-center border-b px-5 font-mono text-xs text-muted-foreground">{label}</div>
      <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
        <div className="mx-auto max-w-[680px] px-6 py-8">{children}</div>
      </div>
    </section>
  );
}

export default function MarkdownArticleDemo({ values }: DemoProps) {
  const plugins = values.cjk ? undefined : OFF;
  const article = (
    <Markdown size="article" fences={chartFences} plugins={plugins}>
      {ARTICLE_MARKDOWN}
    </Markdown>
  );
  if (values.view === "article") {
    return (
      <div className="flex w-full" style={{ height: 760 }}>
        <Column label='size="article"'>{article}</Column>
      </div>
    );
  }
  return (
    <div className="flex w-full divide-x" style={{ height: 760 }}>
      <Column label='size="base" (默认)'>
        <Markdown fences={chartFences} plugins={plugins}>
          {ARTICLE_MARKDOWN}
        </Markdown>
      </Column>
      <Column label='size="article"'>{article}</Column>
    </div>
  );
}
