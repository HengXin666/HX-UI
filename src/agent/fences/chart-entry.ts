/**
 * "@hx/ui/agent/chart": 数据图表围栏 (area / bar / gauge), 和 "@hx/ui/agent/mermaid" 并列.
 * 图表部分 (recharts) 在第一次画图时才加载.
 *
 *   引入: chartFences (自 "@hx/ui/agent/chart")
 *   <Markdown fences={{ ...mermaidFences, ...chartFences }}>{text}</Markdown>
 *
 *   服务端校验 Agent 产出 (同一份规则, 不带 "use client"):
 *   引入: parseChartFence (自 "@hx/ui/agent/chart")
 *   const r = parseChartFence(code); if (!r.ok) reject(r.error);
 */
import { ChartFence } from "./chart";

export { ChartFence };
export { parseChartFence, CHART_TYPES, CHART_MAX_ROWS, CHART_MAX_SERIES } from "./chart-spec";
export type { ChartSpec, ChartType, ChartSeries, ChartRow, AreaChartSpec, BarChartSpec, GaugeChartSpec, ChartParseResult } from "./chart-spec";
export const chartFences = { chart: ChartFence };
