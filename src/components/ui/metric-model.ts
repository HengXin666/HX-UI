/**
 * Metric 的纯逻辑: 迷你走势线的路径, 变化方向到语气的映射. 不写 "use client", 服务端与 Node 自检都能直接用.
 */

export type MetricTone = "default" | "success" | "warning" | "destructive" | "info" | "muted"
export type MetricTrend = "up" | "down" | "flat"

/**
 * 走势线: 把一串数值归一到 w x h 的框里 (上下各留 pad), 返回折线 d 与收口到底边的面积 d.
 * 非有限值跳过; 少于 2 个点时返回空串; 全部相等时画在中线.
 */
export function sparkPath(values: readonly number[], w: number, h: number, pad = 1): { line: string; area: string } {
  const pts = values.map((v, i) => [i, v] as const).filter(([, v]) => Number.isFinite(v))
  if (pts.length < 2 || w <= 0 || h <= 0) return { line: "", area: "" }
  const vs = pts.map(([, v]) => v)
  const min = Math.min(...vs), max = Math.max(...vs)
  const span = max - min
  const last = pts[pts.length - 1][0], first = pts[0][0]
  const x = (i: number) => ((i - first) / (last - first)) * w
  const y = (v: number) => (span === 0 ? h / 2 : pad + (1 - (v - min) / span) * (h - pad * 2))
  const r = (n: number) => Math.round(n * 100) / 100
  const line = pts.map(([i, v], k) => `${k ? "L" : "M"}${r(x(i))} ${r(y(v))}`).join(" ")
  return { line, area: `${line} L${r(x(last))} ${h} L${r(x(first))} ${h} Z` }
}

/** 变化的语气: 显式给了就用; 否则上涨 = success, 下跌 = destructive, 持平 = muted; invert 时涨跌互换 (如错误数, 耗时) */
export function trendTone(trend: MetricTrend | undefined, invert = false, tone?: MetricTone): MetricTone {
  if (tone) return tone
  if (trend === "up") return invert ? "destructive" : "success"
  if (trend === "down") return invert ? "success" : "destructive"
  return "muted"
}

/** 读屏念的方向文字 */
export const TREND_LABEL: Record<MetricTrend, string> = { up: "上升", down: "下降", flat: "持平" }
