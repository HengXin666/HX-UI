"use client";
/**
 * ```chart 围栏 (拓展入口 "@hx/ui/agent/chart"): Agent 写的数据图表.
 *
 *   引入: chartFences (自 "@hx/ui/agent/chart")
 *   <Markdown fences={chartFences}>{text}</Markdown>
 *
 * - JSON 规则见 chart-spec.ts (parseChartFence, 服务端可用同一份校验)
 * - 渲染成 figure, title 当 figcaption; unit 进轴刻度与提示
 * - 生成中 (围栏没闭合): 同尺寸占位, 闭合后一次画出, 不随 token 重画
 * - JSON 解析失败或缺字段: 一行错误说明 + 原文代码块, 不抛错
 * - 图表部分 (recharts) 按需加载
 */
import * as React from "react";
import { WorkingText } from "@/effects/working";
import { cn } from "@/lib/utils";
import { CodeBlock } from "../code/code-block";
import type { FenceRendererProps } from "../markdown/context";
import { parseChartFence, sniffChartFence } from "./chart-spec";

const ChartView = React.lazy(() => import("./chart-view"));

/** 和 chart-view 的 CHART_FENCE_HEIGHT 一致 (这里不能静态引它, 否则 recharts 跟着进首包) */
const BODY_HEIGHT = 240;

function Frame({ caption, children, busy }: { caption?: string | null; children: React.ReactNode; busy?: boolean }) {
  return (
    <figure data-slot="chart-fence" aria-busy={busy || undefined} className="my-4 min-w-0 first:mt-0 last:mb-0">
      <div className="rounded-lg border bg-card px-2 py-3" style={{ height: BODY_HEIGHT + 24 }}>
        {children}
      </div>
      {caption !== undefined && <figcaption className="mt-2 min-h-[1.6em] text-center text-[13px] leading-[1.6] text-muted-foreground">{caption ?? "\u00a0"}</figcaption>}
    </figure>
  );
}

function Placeholder({ label }: { label: string }) {
  return (
    <div className="grid h-full place-items-center rounded-md bg-muted/40">
      <WorkingText active className="text-xs text-muted-foreground">
        {label}
      </WorkingText>
    </div>
  );
}

export function ChartFence({ code, incomplete, theme, meta }: FenceRendererProps) {
  const result = React.useMemo(() => (incomplete ? null : parseChartFence(code)), [code, incomplete]);
  if (incomplete || !result) {
    // 生成中: 占位和成图同高; 题注行先留着 (有 title 就先显示)
    const sniff = sniffChartFence(code);
    return (
      <Frame caption={sniff.title ?? meta.title ?? null} busy>
        <Placeholder label="图表生成中" />
      </Frame>
    );
  }
  if (!result.ok) {
    return (
      <div data-slot="chart-fence-error" className="my-4 min-w-0 first:mt-0 last:mb-0">
        <p role="note" className={cn("mb-1.5 truncate font-mono text-xs text-destructive")} title={result.error}>
          图表没画出来: {result.error}
        </p>
        <CodeBlock code={code} language="json" theme={theme} maxHeight={320} />
      </div>
    );
  }
  const caption = result.spec.title ?? meta.title;
  return (
    <Frame caption={caption}>
      <React.Suspense fallback={<Placeholder label="图表加载中" />}>
        <ChartView spec={result.spec} />
      </React.Suspense>
    </Frame>
  );
}
