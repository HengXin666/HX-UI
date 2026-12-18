/**
 * TimeTracks pure helpers (no DOM, no React): axis ticks, the waveform path and the piano-roll paths.
 * Coordinates are in a 1000-wide viewBox stretched over the plot (preserveAspectRatio="none").
 */

/** viewBox width of every track svg. */
export const TT_W = 1000;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Tick step in seconds for a span of `d` seconds: the smallest nice step giving at most 10 labels. */
export function tickStep(d: number): number {
  for (const s of [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60]) if (d / s <= 10) return s;
  return 120;
}

/** Tick times inside [t0, t1] on the nice step. */
export function axisTicks(t0: number, t1: number): number[] {
  const st = tickStep(Math.max(1e-6, t1 - t0));
  const out: number[] = [];
  for (let k = Math.ceil(t0 / st - 1e-9); k * st <= t1 + 1e-9; k++) out.push(Math.round(k * st * 1000) / 1000);
  return out;
}

/** m:ss, with a tenth when the time is not whole ("1:05", "0:47.5"). */
export function fmtTick(t: number): string {
  const s = Math.floor(t % 60);
  const f = Math.round((t % 1) * 10);
  return `${Math.floor(t / 60)}:${String(s).padStart(2, "0")}${f ? `.${f}` : ""}`;
}

/** Mirrored bars, one per value (0..1, floored at 0.03 so silence still shows a hairline). */
export function wavePath(values: readonly number[], h: number): string {
  const n = values.length;
  if (!n) return "";
  const mid = h / 2;
  return values.map((v, i) => {
    const a = Math.max(0.03, Math.min(1, Math.abs(v))) * (mid - 1);
    return `M${r1(((i + 0.5) / n) * TT_W)},${r1(mid - a)}V${r1(mid + a)}`;
  }).join("");
}

export interface StepItem { readonly t0: number; readonly t1: number; readonly v?: number | null; readonly strong?: boolean }

/**
 * Piano roll: each item a horizontal bar at its value inside `range` (default: data min..max), consecutive
 * bars less than 4% of the width apart joined by a thin line; strong items in their own path.
 * `x` maps a time to 0..1. Items with v == null break the joining line.
 */
export function stepsPaths(items: readonly StepItem[], x: (t: number) => number, h: number, range?: readonly [number, number]): { join: string; notes: string; strong: string } {
  const vs = items.map((s) => s.v).filter((v): v is number => v != null);
  if (!vs.length) return { join: "", notes: "", strong: "" };
  const [lo, hi] = range ?? [Math.min(...vs), Math.max(...vs)];
  const span = hi - lo || 1;
  const y = (v: number) => r1(h - 3 - ((Math.min(hi, Math.max(lo, v)) - lo) / span) * (h - 6));
  let join = "", notes = "", strong = "";
  let prev: [number, number] | null = null;
  for (const s of items) {
    if (s.v == null) { prev = null; continue; }
    const a = r1(x(s.t0) * TT_W), b = r1(Math.max(x(s.t0) * TT_W + 1.5, x(s.t1) * TT_W - 0.6)), yy = y(s.v);
    if (prev && a - prev[0] < TT_W * 0.04) join += `M${prev[0]},${prev[1]}L${a},${yy}`;
    const seg = `M${a},${yy}H${b}`;
    if (s.strong) strong += seg; else notes += seg;
    prev = [b, yy];
  }
  return { join, notes, strong };
}
