/**
 * 图表的纯工具 (格式化, 配置, 日期, 统计). 不写 "use client": 不碰 React / 浏览器,
 * 服务端组件 (Next.js App Router) 也能直接调用, 比如在服务端先算好数据再交给图表.
 * 各图表模块从这里引, 并照旧 re-export, 2.0.0 的导入路径不变.
 */
import type { ChartConfig } from "@/components/ui/chart";
import type { ProfileBin } from "./volume-profile";

const compact = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 });
/** 紧凑数字: 12345 -> "1.2万" */
export const formatCompact = (v: number): string => compact.format(v);

export interface SeriesSpec {
  key: string;
  label: string;
  color?: string;
}

/** 系列 -> ChartContainer 的 config, 没给颜色的按 --chart-1..5 轮换 */
export function toConfig(series: SeriesSpec[]): ChartConfig {
  return Object.fromEntries(
    series.map((s, i) => [s.key, { label: s.label, color: s.color ?? `var(--chart-${(i % 5) + 1})` }]),
  );
}

/** 上千点时每帧插值会在低端机掉帧, 超过这个数自动关动画. */
export const ANIMATION_POINT_LIMIT = 800;

const DAY = 86400000;
const toDay = (s: string) => { const [y, mo, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, mo - 1, d) / DAY); };
const toStr = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
/** 甘特图的日期小工具 ("YYYY-MM-DD" <-> 天序号), 改期和顺延依赖时用 */
export const ganttDate = { toDay, toStr, add: (s: string, n: number) => toStr(toDay(s) + n) };

/** A 股一整天的分钟标签: 09:30–11:30, 13:01–15:00, 共 241 个 */
export function aShareMinutes() {
  const out: string[] = [];
  const push = (h: number, m: number) => out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  for (let k = 0; k <= 120; k++) { const t = 9 * 60 + 30 + k; push(Math.floor(t / 60), t % 60); }
  for (let k = 1; k <= 120; k++) { const t = 13 * 60 + k; push(Math.floor(t / 60), t % 60); }
  return out;
}

/** 价值区: 从量最大的档位 (POC) 向两边扩, 每次并入量更大的一侧, 直到覆盖 share */
export function valueAreaOf(bins: ProfileBin[], share = 0.7) {
  const s = [...bins].sort((a, b) => a.price - b.price);
  if (!s.length) return { poc: 0, lo: 0, hi: 0 };
  const total = s.reduce((a, b) => a + b.volume, 0);
  let p = 0; s.forEach((b, i) => { if (b.volume > s[p].volume) p = i; });
  let lo = p, hi = p, acc = s[p].volume;
  while (acc < total * share && (lo > 0 || hi < s.length - 1)) {
    const dn = lo > 0 ? s[lo - 1].volume : -1, upv = hi < s.length - 1 ? s[hi + 1].volume : -1;
    if (upv >= dn) { hi++; acc += upv; } else { lo--; acc += dn; }
  }
  return { poc: s[p].price, lo: s[lo].price, hi: s[hi].price };
}

/**
 * y 轴范围. "auto" = 下限按数据自动取整齐的刻度 (min - (max - min) * 0.1 向下取整), 上限向上取整;
 * 元组里写数字就固定那一端, 写 "auto" 就自动. 占比, 计数这类要从 0 起的图传 [0, "auto"].
 */
export type YDomain = "auto" | readonly [number | "auto", number | "auto"];

/** 1, 2, 2.5, 5 x 10^k 里不小于 raw 的最小值 */
function niceStep(raw: number): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
const snap = (v: number, step: number) => Number(v.toFixed(Math.max(0, -Math.floor(Math.log10(step)) + 2)));

/**
 * 把 YDomain 解析成两个具体数字 (纯函数, 服务端也能调).
 * 自动下限: min - (max - min) * 0.1, 按约 5 格的整齐步长 (1 / 2 / 2.5 / 5 x 10^k) 向下取整; 自动上限: max 向上取整到同一步长;
 * 数据全为正时自动下限不低于 0, 全为负时自动上限不高于 0. 没有有效数值时返回 undefined.
 * 例: 899..1069 -> [850, 1100]; [800, "auto"] -> [800, 1100]
 */
export function niceDomain(values: readonly number[], domain: YDomain = "auto"): [number, number] | undefined {
  const finite = values.filter((v) => Number.isFinite(v));
  if (!finite.length) return undefined;
  const [lo0, hi0] = domain === "auto" ? (["auto", "auto"] as const) : domain;
  const dMin = Math.min(...finite), dMax = Math.max(...finite);
  // 一条平线: 上下各留 10% (或 1), 线画在中间而不是贴边
  const flat = dMax === dMin ? Math.abs(dMax) * 0.1 || 1 : 0;
  const min = typeof lo0 === "number" ? Math.min(lo0, dMin) : dMin - flat;
  const max = typeof hi0 === "number" ? Math.max(hi0, dMax) : dMax + flat;
  const span = max - min || 1;
  const step = niceStep(span / 5);
  let lo = typeof lo0 === "number" ? lo0 : snap(Math.floor((min - span * 0.1) / step) * step, step);
  let hi = typeof hi0 === "number" ? hi0 : snap(Math.ceil(max / step) * step, step);
  if (lo0 === "auto" && dMin >= 0 && lo < 0) lo = 0;
  if (hi0 === "auto" && dMax <= 0 && hi > 0) hi = 0;
  if (hi <= lo) hi = lo + step;
  return [lo, hi];
}

/**
 * 交给 Recharts 的 domain 与面积基线. 下限自动时给两个具体数字 (Recharts 不再往外扩刻度, 下限就是算出来的那个);
 * 下限由调用方写死时原样交给 Recharts (如 [0, "auto"] 与旧版完全一致). 下限不小于 0 时面积从轴底 ("dataMin") 填起,
 * 跨 0 的数据仍填到 0.
 */
export function resolveYAxis(values: number[], domain: YDomain = "auto") {
  const lo = domain === "auto" ? "auto" : domain[0];
  const resolved = niceDomain(values, domain);
  const auto = lo === "auto" && resolved;
  const axis: [number | "auto", number | "auto"] = auto ? resolved : domain === "auto" ? [0, "auto"] : [domain[0], domain[1]];
  const floor = typeof axis[0] === "number" ? axis[0] : 0;
  // 写死两端时 Recharts 按 tickCount 等分, 刻度会是 915, 980 这种; 自动下限时自己给整齐的刻度
  let ticks: number[] | undefined;
  if (auto) {
    const [a, b] = resolved;
    const step = niceStep((b - a) / 5);
    ticks = [];
    for (let v = Math.ceil(a / step) * step; v <= b + step * 1e-9 && ticks.length < 12; v += step) ticks.push(snap(v, step));
  }
  return { domain: axis, ticks, baseValue: floor >= 0 ? ("dataMin" as const) : undefined };
}

const polarPoint = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};
/** 圆弧路径 (Gauge / GaugeCover 共用): 角度从正上方顺时针, 单位度 */
export const arcGeometry = {
  polar: polarPoint,
  path(cx: number, cy: number, r: number, a0: number, a1: number) {
    const [x0, y0] = polarPoint(cx, cy, r, a0);
    const [x1, y1] = polarPoint(cx, cy, r, a1);
    return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  },
};

/** 封面的可访问描述: 封面本身 aria-hidden, 把这句交给卡片 (aria-label / aria-describedby) */
export function trendCoverAriaLabel(p: { value?: string; caption?: string; data?: readonly object[]; y?: string }): string {
  const ys = (p.data ?? []).map((r) => Number((r as Record<string, unknown>)[p.y ?? ""])).filter(Number.isFinite);
  const trend = ys.length > 1 ? `走势 ${ys[0]} 到 ${ys[ys.length - 1]}` : "";
  return [p.value, p.caption, trend].filter(Boolean).join(", ");
}
export function gaugeCoverAriaLabel(p: { value: number; label?: string; detail?: string; format?: (v: number) => string }): string {
  const v = Math.min(1, Math.max(0, p.value));
  return [p.label, (p.format ?? defaultRatio)(v), p.detail].filter(Boolean).join(", ");
}
export function textCoverAriaLabel(p: { title: string; caption?: string }): string {
  return [p.title, p.caption].filter(Boolean).join(", ");
}
/** 0..1 -> "92%" */
export const defaultRatio = (v: number) => `${Math.round(v * 100)}%`;
