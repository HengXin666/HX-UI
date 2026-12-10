"use client";
/** 当前上下文卡 (dsh-context 的 currentComposition): 大号 "总量 / 窗口 tokens", 右侧占比, 按窗口缩放的堆叠条, 三列图例 */
import { Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ContextBreakdown } from "../model/context";
import { formatTokens } from "../parts/format";
import { Card, CategoryLegend, exact, pct, StackedBar, type HoverProps } from "./parts";

const LEVEL = {
  ok: "",
  near: "text-warning",
  over: "text-destructive",
} as const;

export function CurrentContextCard({ breakdown: b, subtitle, hover, onHover }: HoverProps & { breakdown: ContextBreakdown; subtitle?: string }) {
  const scale = b.window ?? b.total;
  const used = b.window ? pct(b.total, b.window) : null;
  return (
    <Card icon={<Gauge />} title="当前上下文" right={subtitle}>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="min-w-0" title={`${exact(b.total)}${b.window ? ` / ${exact(b.window)}` : ""} tokens`}>
          <b className="text-2xl font-semibold tracking-tight">{formatTokens(b.total)}</b>
          <span className="text-muted-foreground">{b.window ? ` / ${formatTokens(b.window)} tokens` : " tokens (估算)"}</span>
        </span>
        {used != null && (
          <span className="ml-auto whitespace-nowrap">
            <b className={cn("text-2xl font-semibold tracking-tight", LEVEL[b.level])}>{used.toFixed(1)}%</b>
            <span className="text-xs text-muted-foreground"> 已用</span>
          </span>
        )}
      </div>
      <div className="relative mt-2.5">
        <StackedBar byCategory={b.byCategory} scale={scale} reserved={b.reservedOutput} height={16} hover={hover} onHover={onHover} />
        {b.compactAt && b.window ? (
          <span aria-hidden title={`压缩线 ${exact(b.compactAt)}`} className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground/70" style={{ left: `${pct(b.compactAt, scale)}%` }} />
        ) : null}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
        {b.window ? <span>剩余 {formatTokens(Math.max(0, b.window - b.total))}</span> : null}
        {b.compactAt ? <span>压缩线 {formatTokens(b.compactAt)}</span> : null}
        {b.reservedOutput ? <span>输出预留 {formatTokens(b.reservedOutput)}</span> : null}
        {b.cached ? <span>缓存前缀 {formatTokens(b.cached)}</span> : null}
        {b.compactions > 0 && <span className="text-chart-4">已压缩 {b.compactions} 次</span>}
        {b.level !== "ok" && <span className={LEVEL[b.level]}>{b.level === "over" ? "越过压缩线" : "接近压缩线"}</span>}
      </div>
      <CategoryLegend className="mt-3" byCategory={b.byCategory} total={b.total} hover={hover} onHover={onHover} />
    </Card>
  );
}
