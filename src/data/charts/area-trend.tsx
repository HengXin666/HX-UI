"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { useChartAnimation, type ChartAnimationOptions } from "./animation";
import { formatCompact, resolveYAxis, toConfig, type SeriesSpec, type YDomain } from "./helpers";

export { formatCompact, toConfig, type SeriesSpec, type YDomain } from "./helpers";

interface AreaTrendProps {
  /** 行数据, 每行一个 x 值 + 各系列数值 */
  data: object[];
  /** x 轴字段名 */
  x: string;
  series: SeriesSpec[];
  stacked?: boolean;
  height?: number;
  className?: string;
  valueFormatter?: (v: number) => string;
  showAxis?: boolean;
  /** 数据更新时的动画策略, 见 animation.ts. 实时追加用默认 append, 滑动窗口用 { match: { dataKey } } */
  animation?: ChartAnimationOptions;
  /**
   * y 轴范围, 默认 "auto": 下限按数据取整齐的刻度 (不从 0 起), 899 到 1069 的涨势占满图高.
   * 占比, 计数传 [0, "auto"] (2.26 及以前的行为). 面积从可见下限填起, 提示框里仍是原值.
   * 堆叠时最底层从 0 堆起, 自动下限按 0 算 (看的是构成), 写死的下限照用.
   */
  domain?: YDomain;
}

/** 堆叠图的自动下限按 0: 最底层从 0 堆起, 把下限抬高会把它截掉 */
const stackDomain = (d: YDomain): YDomain => (d === "auto" ? [0, "auto"] : d[0] === "auto" ? [0, d[1]] : d);

/** 每行各系列的值; 堆叠时取逐层累加值, 下限看最底层, 上限看总和 */
function yValues(data: object[], series: SeriesSpec[], stacked?: boolean): number[] {
  const out: number[] = [];
  for (const row of data) {
    let acc = 0;
    for (const s of series) {
      const v = Number((row as Record<string, unknown>)[s.key]);
      if (!Number.isFinite(v)) continue;
      acc = stacked ? acc + v : v;
      out.push(acc);
    }
  }
  return out;
}

/** 面积趋势图: 渐变填充, 可堆叠. 首次绘制完整动画, 之后只动增量, 实时数据不抖. */
export function AreaTrend({ data, x, series, stacked, height = 260, className, valueFormatter, showAxis = true, animation, domain = "auto" }: AreaTrendProps) {
  const uid = useId().replace(/:/g, "");
  const y = resolveYAxis(yValues(data, series, stacked), stacked ? stackDomain(domain) : domain);
  const anim = useChartAnimation(animation, data.length);
  return (
    <ChartContainer config={toConfig(series)} className={cn("w-full", className)} style={{ height }}>
      <AreaChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={`var(--color-${s.key})`} stopOpacity={0.35} />
              <stop offset="95%" stopColor={`var(--color-${s.key})`} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.7} />
        {showAxis && <XAxis dataKey={x} tickLine={false} axisLine={false} tickMargin={10} tick={{ fontSize: 11 }} minTickGap={24} />}
        <YAxis hide={!showAxis} domain={y.domain} ticks={y.ticks} tickLine={false} axisLine={false} width={48} tickFormatter={valueFormatter ?? formatCompact} />
        <ChartTooltip cursor={{ strokeDasharray: "4 4" }} content={<ChartTooltipContent indicator="line" />} />
        {series.map((s) => (
          <Area
            key={s.key}
            dataKey={s.key}
            type="monotone"
            stackId={stacked ? "a" : undefined}
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            fill={`url(#${uid}-${s.key})`}
            baseValue={y.baseValue}
            {...anim}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  );
}
