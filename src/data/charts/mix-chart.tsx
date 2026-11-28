"use client";

import { useId, useMemo, useState } from "react";
import { Area, Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { formatCompact, toConfig, type SeriesSpec } from "./helpers";
import { useChartAnimation, type ChartAnimationOptions } from "./animation";

/** 一条系列怎么画: 柱, 实线, 虚线, 只画点, 面积 */
export type MixStyle = "bar" | "line" | "dashed" | "dots" | "area";
export interface MixSeries extends SeriesSpec {
  style?: MixStyle;
  /** 用哪根轴, 默认左轴; 左轴系列全隐藏时右轴系列挪到左边画 (单轴) */
  axis?: "left" | "right";
}

export interface MixChartProps {
  data: object[];
  x: string;
  series: MixSeries[];
  /** 受控的隐藏系列 (key); 不传时组件自己记 */
  hidden?: string[];
  onHiddenChange?: (hidden: string[]) => void;
  /** 图例: 可点选显隐, 每项带范围合计; 默认 true */
  legend?: boolean;
  /** 合计的写法, 默认 formatCompact */
  totalFormatter?: (v: number) => string;
  leftFormatter?: (v: number) => string;
  rightFormatter?: (v: number) => string;
  xFormatter?: (v: string) => string;
  height?: number;
  className?: string;
  animation?: ChartAnimationOptions;
}

const BAR_MAX = 10;
const DASH = "5 4";

function Swatch({ style, color }: { style: MixStyle; color: string }) {
  if (style === "bar") return <span className="size-2.5 rounded-[2px]" style={{ background: color }} />;
  if (style === "dots") return <span className="size-2 rounded-full" style={{ background: color }} />;
  if (style === "area") return <span className="h-2.5 w-3.5 rounded-[2px] border-t-2" style={{ borderColor: color, background: `color-mix(in oklab, ${color} 22%, transparent)` }} />;
  return <span className="w-3.5 border-t-2" style={{ borderColor: color, borderTopStyle: style === "dashed" ? "dashed" : "solid" }} />;
}

/**
 * 混合走势图: 每条系列各选画法 (柱 / 线 / 虚线 / 点 / 面积) 与左右轴, 图例点选显隐并带合计.
 * 量级差得远的放两根轴 (比如提交数在右, PR / Issue / 评论在左); 只剩一根轴的系列时自动单轴.
 */
export function MixChart({ data, x, series, hidden: hiddenProp, onHiddenChange, legend = true, totalFormatter = formatCompact, leftFormatter, rightFormatter, xFormatter, height = 260, className, animation }: MixChartProps) {
  const [own, setOwn] = useState<string[]>([]);
  const hidden = hiddenProp ?? own;
  const toggle = (key: string) => {
    const next = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key];
    if (hiddenProp === undefined) setOwn(next);
    onHiddenChange?.(next);
  };
  const uid = useId().replace(/:/g, "");
  const anim = useChartAnimation({ match: "index", ...animation }, data.length);
  const colored = series.map((s, i) => ({ ...s, style: s.style ?? "line", color: s.color ?? `var(--chart-${(i % 5) + 1})` }));
  const totals = useMemo(() => Object.fromEntries(series.map((s) => [s.key, data.reduce((n, d) => n + (Number((d as Record<string, unknown>)[s.key]) || 0), 0)])), [data, series]);
  const shown = colored.filter((s) => !hidden.includes(s.key));
  const hasLeft = shown.some((s) => s.axis !== "right");
  const hasRight = hasLeft && shown.some((s) => s.axis === "right");
  const axisOf = (s: MixSeries) => (hasRight && s.axis === "right" ? "r" : "l");
  const rightColor = hasRight ? shown.filter((s) => s.axis === "right").map((s) => s.color)[0] : undefined;
  const sameRight = hasRight && new Set(shown.filter((s) => s.axis === "right").map((s) => s.color)).size === 1;
  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {legend && (
        <div className="flex flex-wrap gap-1.5">
          {colored.map((s) => {
            const off = hidden.includes(s.key);
            return (
              <button key={s.key} type="button" aria-pressed={!off} onClick={() => toggle(s.key)}
                className={cn("flex items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-0.5 text-[11px] transition-[opacity,background-color] hover:bg-muted", off && "opacity-40")}>
                <Swatch style={s.style} color={s.color} />
                <span className="text-muted-foreground">{s.label}</span>
                <span className="font-medium tabular-nums text-foreground">{totalFormatter(totals[s.key] ?? 0)}</span>
              </button>
            );
          })}
        </div>
      )}
      <ChartContainer config={toConfig(colored)} className="w-full" style={{ height }}>
        <ComposedChart data={data} margin={{ left: 0, right: hasRight ? 0 : 8, top: 10, bottom: 0 }} barCategoryGap="28%" barGap={2}>
          <defs>
            {shown.filter((s) => s.style === "area").map((s) => (
              <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={`var(--color-${s.key})`} stopOpacity={0.32} />
                <stop offset="100%" stopColor={`var(--color-${s.key})`} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.7} />
          <XAxis dataKey={x} tickLine={false} axisLine={false} tickMargin={10} minTickGap={16} tick={{ fontSize: 11 }} tickFormatter={xFormatter} />
          <YAxis yAxisId="l" tickLine={false} axisLine={false} width={32} tickCount={4} allowDecimals={false} tick={{ fontSize: 11 }} tickFormatter={leftFormatter ?? formatCompact} />
          {hasRight && (
            <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} width={32} tickCount={4} allowDecimals={false}
              tick={{ fontSize: 11, ...(sameRight ? { fill: rightColor } : {}) }} tickFormatter={rightFormatter ?? formatCompact} />
          )}
          <ChartTooltip cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.35, strokeDasharray: "3 3" }}
            content={<ChartTooltipContent indicator="dot" className="min-w-40" labelFormatter={xFormatter ? (v) => xFormatter(String(v)) : undefined} />} />
          {shown.map((s) => {
            const y = axisOf(s);
            const stroke = `var(--color-${s.key})`;
            const active = { r: 4, fill: stroke, stroke: "var(--card)", strokeWidth: 2 };
            if (s.style === "bar") return <Bar key={s.key} yAxisId={y} dataKey={s.key} fill={stroke} fillOpacity={0.9} radius={[3, 3, 0, 0]} maxBarSize={BAR_MAX} {...anim} />;
            if (s.style === "area")
              return <Area key={s.key} yAxisId={y} dataKey={s.key} type="monotone" stroke={stroke} strokeWidth={1.75} fill={`url(#${uid}-${s.key})`} dot={false} activeDot={active} {...anim} />;
            if (s.style === "dots")
              return <Line key={s.key} yAxisId={y} dataKey={s.key} stroke="transparent" strokeWidth={0} dot={(p: { cx?: number; cy?: number; value?: number; index?: number }) =>
                p.value ? <circle key={p.index} cx={p.cx} cy={p.cy} r={3} fill={stroke} stroke="var(--card)" strokeWidth={1.5} /> : <g key={p.index} />} activeDot={active} legendType="circle" {...anim} />;
            return (
              <Line key={s.key} yAxisId={y} dataKey={s.key} type="monotone" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" strokeDasharray={s.style === "dashed" ? DASH : undefined}
                dot={false} activeDot={active} {...anim} />
            );
          })}
        </ComposedChart>
      </ChartContainer>
    </div>
  );
}
