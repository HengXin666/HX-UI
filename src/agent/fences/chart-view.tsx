"use client";
/**
 * ```chart 围栏里真正画图的部分 (由 chart.tsx 按需 import(): 用到图表时才加载 recharts).
 * area -> AreaTrend, bar -> BarCompare, gauge -> Gauge; 颜色只走 --chart-* 令牌.
 */
import { AreaTrend } from "@/data/charts/area-trend";
import { BarCompare } from "@/data/charts/bar-compare";
import { Gauge } from "@/data/charts/gauge";
import { formatCompact } from "@/data/charts/helpers";
import type { SeriesSpec } from "@/data/charts/helpers";
import { withUnit, type ChartSeries, type ChartSpec } from "./chart-spec";

export const CHART_FENCE_HEIGHT = 240;

const exact = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });

/** 提示里的名字带上单位: "到手价 (元)"; 颜色不从 JSON 取, 按 --chart-1..5 轮换 */
const toSeries = (series: ChartSeries[], unit?: string): SeriesSpec[] => series.map((s) => ({ key: s.key, label: unit ? `${s.label ?? s.key} (${unit})` : (s.label ?? s.key) }));

export default function ChartView({ spec }: { spec: ChartSpec }) {
  const axis = (v: number) => withUnit(formatCompact(v), spec.unit);
  if (spec.type === "gauge") {
    return (
      <div className="grid h-full place-items-center">
        <Gauge value={spec.value} min={spec.min} max={spec.max} label={spec.label} size={220} format={(v) => withUnit(exact.format(v), spec.unit)} />
      </div>
    );
  }
  const series = toSeries(spec.series, spec.unit);
  if (spec.type === "bar") return <BarCompare data={spec.data} x={spec.x} series={series} stacked={spec.stacked} horizontal={spec.horizontal} height={CHART_FENCE_HEIGHT} valueFormatter={axis} />;
  return <AreaTrend data={spec.data} x={spec.x} series={series} stacked={spec.stacked} height={CHART_FENCE_HEIGHT} valueFormatter={axis} />;
}
