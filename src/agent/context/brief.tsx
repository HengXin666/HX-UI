"use client";
/** 步骤简报 (dsh-context 的 brief + requestDetail): 这次请求是第几轮第几步, 实际 / 缓存 / 耗时, 用户 / 输入 / 回复三行, 这次请求的构成 */
import type * as React from "react";
import { cn } from "@/lib/utils";
import type { ContextRequest, RequestGranularity } from "../model/context-requests";
import { formatTokens } from "../parts/format";
import { CategoryLegend, pctText, shortDuration, StackedBar, type HoverProps } from "./parts";

const clock = (at: number) => new Date(at).toLocaleTimeString("zh-CN", { hour12: false });

const Chip = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn("inline-flex h-6 items-center rounded-md bg-muted px-2 text-xs font-medium", className)}>{children}</span>;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-2">
      <span className="inline-flex h-6 items-center justify-center rounded-md border text-xs text-muted-foreground">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5">{children}</span>
    </div>
  );
}

export function RequestBrief({ request: r, granularity, hover, onHover }: HoverProps & { request: ContextRequest; granularity: RequestGranularity }) {
  const { user, input, response } = r.brief;
  return (
    <div className="grid min-w-0 gap-2.5" aria-live="polite">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
        <b className="font-semibold">{granularity === "turn" ? `第 ${r.turn} 轮 · ${r.steps} 步` : `第 ${r.turn} 轮 · 第 ${r.step} / ${r.steps} 步`}</b>
        <span className="text-xs text-muted-foreground">第 {r.index} 次请求</span>
        <span className="ml-auto text-xs text-muted-foreground">{clock(r.at)}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip>实际 {formatTokens(r.tokens)}</Chip>
        {r.cached != null && <Chip>缓存 {pctText(r.cached, r.tokens)}</Chip>}
        {r.durationMs != null && <Chip>耗时 {shortDuration(r.durationMs)}</Chip>}
        {r.compacted && <Chip className="text-chart-4">压缩后</Chip>}
      </div>
      <Row label="用户">
        <span className="truncate">{user ?? <span className="text-muted-foreground">本轮没有用户消息</span>}</span>
      </Row>
      <Row label="输入">
        {input ? (
          <span className="flex min-w-0 items-center gap-1.5 rounded-md border px-1.5 py-0.5">
            <span className="shrink-0 rounded bg-muted px-1.5 font-mono text-xs">{input.name}</span>
            <span className="truncate">{input.text || "无参数"}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">只有提示与对话</span>
        )}
      </Row>
      <Row label="回复">
        {response ? (
          <span className="flex min-w-0 items-center gap-1.5 rounded-md border px-1.5 py-0.5">
            {response.kind !== "text" && <span className="shrink-0 rounded bg-muted px-1.5 font-mono text-xs">{response.kind === "tool" ? response.name : "思考"}</span>}
            <span className="truncate">{response.text || "工具调用"}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">{r.durationMs == null ? "还在生成" : "没有回复"}</span>
        )}
      </Row>
      <StackedBar className="mt-1" byCategory={r.byCategory} scale={r.tokens} height={10} hover={hover} onHover={onHover} />
      <CategoryLegend byCategory={r.byCategory} total={r.tokens} hover={hover} onHover={onHover} />
    </div>
  );
}
