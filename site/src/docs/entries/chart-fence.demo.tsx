import type * as React from "react";
import { Markdown, type CodeTheme } from "@/agent";
import { chartFences } from "@/agent/fences/chart-entry";
import type { DemoProps } from "../types";
import { CHART_SAMPLES, CHART_STREAMING, DDR5_PRICE_CHART } from "./agent/article-samples";

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 font-mono text-xs text-muted-foreground">{label}</h3>
      {children}
    </section>
  );
}

export default function ChartFenceDemo({ values }: DemoProps) {
  const theme = values.codeTheme as CodeTheme;
  const md = (text: string, streaming = false) => (
    <Markdown fences={chartFences} codeTheme={theme} streaming={streaming} caret={false}>
      {text}
    </Markdown>
  );
  const done = Boolean(values.streamDone);
  return (
    <div className="h-full w-full overflow-auto scrollbar-thin">
      <div className="mx-auto grid max-w-5xl gap-x-8 gap-y-6 px-6 py-6 md:grid-cols-2">
        <Cell label='type: "area" → AreaTrend'>{md(CHART_SAMPLES.area)}</Cell>
        <Cell label='type: "bar" → BarCompare'>{md(CHART_SAMPLES.bar)}</Cell>
        <Cell label='type: "gauge" → Gauge'>{md(CHART_SAMPLES.gauge)}</Cell>
        <Cell label={done ? "流式: 围栏闭合后一次画出" : "流式中途: 围栏没闭合, 同尺寸占位"}>{done ? md(DDR5_PRICE_CHART) : md(CHART_STREAMING, true)}</Cell>
        <Cell label="JSON 解析失败: 一行说明 + 原文">{md(CHART_SAMPLES.broken)}</Cell>
        <Cell label="字段不对: 一行说明 + 原文">{md(CHART_SAMPLES.missing)}</Cell>
      </div>
    </div>
  );
}
