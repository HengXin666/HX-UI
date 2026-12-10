"use client";
/**
 * 上下文趋势 (dsh-context 的 timelineChart): 每次请求一根按类别堆叠的柱, 纵轴按数据最大值缩放, 右轴是每次请求的耗时折线;
 * 步 / 轮, 总量 / 增量切换; 柱下是轮带; 点一根柱在下方看这次请求的步骤简报 (默认最后一根)
 */
import * as React from "react";
import { ListOrdered } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTEXT_CATEGORIES, type ContextCategory } from "../model/context";
import { requestDelta, requestsByTurn, type ContextRequest, type RequestGranularity, type RequestMode } from "../model/context-requests";
import { formatTokens } from "../parts/format";
import { RequestBrief } from "./brief";
import { Card, CAT_COLOR, dimmed, pct, Segmented, shortDuration, type HoverProps } from "./parts";

/** 最多画这么多根 (更早的省略) */
const MAX_BARS = 120;
/** 至少按这么多根排宽度, 请求少时柱不会撑满整宽 */
const MIN_SLOTS = 16;
const TICKS = 4;

/** 刻度步长取 1 / 2 / 5 × 10^n */
export function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

interface Bar {
  r: ContextRequest;
  values: Record<ContextCategory, number>;
  up: number;
  down: number;
}

export function TimelineCard({ requests: steps, compactAt, hover, onHover }: HoverProps & { requests: readonly ContextRequest[]; compactAt?: number }) {
  const [gran, setGran] = React.useState<RequestGranularity>("step");
  const [mode, setMode] = React.useState<RequestMode>("total");
  const [picked, setPicked] = React.useState<number | null>(null);
  const all = React.useMemo(() => (gran === "turn" ? requestsByTurn(steps) : [...steps]), [gran, steps]);
  const shown = all.length > MAX_BARS ? all.slice(all.length - MAX_BARS) : all;
  const bars: Bar[] = shown.map((r, i) => {
    const prev = i > 0 ? shown[i - 1] : all[all.length - shown.length - 1];
    const values = mode === "delta" ? requestDelta(r, prev) : r.byCategory;
    let up = 0;
    let down = 0;
    for (const c of CONTEXT_CATEGORIES) if (values[c] > 0) up += values[c];
    else down -= values[c];
    return { r, values, up, down };
  });
  const sel = bars.findIndex((b) => b.r.index === picked);
  const current = sel >= 0 ? sel : bars.length - 1;
  const step = niceStep(Math.max(1, ...bars.map((b) => b.up)) / TICKS);
  const top = Math.ceil(Math.max(1, ...bars.map((b) => b.up)) / step) * step;
  const bottom = mode === "delta" ? Math.ceil(Math.max(0, ...bars.map((b) => b.down)) / step) * step : 0;
  const range = top + bottom;
  const zero = pct(bottom, range);
  const maxDur = Math.max(0, ...bars.map((b) => b.r.durationMs ?? 0));
  const slots = Math.max(MIN_SLOTS, bars.length);
  const ticks = Array.from({ length: Math.round(range / step) + 1 }, (_, i) => -bottom + i * step);
  const x = (i: number) => ((i + 0.5) / slots) * 100;
  // 耗时折线: 没有耗时的请求断开, 不把两头连起来
  const curves: string[][] = [[]];
  if (maxDur > 0)
    bars.forEach((b, i) => {
      if (b.r.durationMs == null) curves.push([]);
      else curves[curves.length - 1].push(`${x(i)},${100 - (b.r.durationMs / maxDur) * 100}`);
    });
  const lines = curves.filter((c) => c.length > 1);
  const turns: { turn: number; from: number; to: number }[] = [];
  bars.forEach((b, i) => {
    const last = turns[turns.length - 1];
    if (last && last.turn === b.r.turn) last.to = i;
    else turns.push({ turn: b.r.turn, from: i, to: i });
  });
  const pick = (i: number) => setPicked(bars[i]?.r.index ?? null);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    pick(Math.min(bars.length - 1, Math.max(0, current + (e.key === "ArrowLeft" ? -1 : 1))));
  };

  return (
    <Card
      icon={<ListOrdered />}
      title="上下文趋势"
      right={
        <>
          <Segmented label="粒度" value={gran} onChange={setGran} options={[["step", "步"], ["turn", "轮"]] as const} />
          <Segmented label="数值" value={mode} onChange={setMode} options={[["total", "总量"], ["delta", "增量"]] as const} />
        </>
      }
    >
      {bars.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">还没有请求</p>
      ) : (
        <>
          <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] gap-x-1.5">
            <Axis ticks={ticks} range={range} bottom={bottom} format={(v) => (v < 0 ? `−${formatTokens(-v)}` : formatTokens(v))} align="right" />
            <div className="relative h-44 @3xl/card:h-52">
              {ticks.map((t) => (
                <span key={t} aria-hidden className={cn("absolute inset-x-0 border-t", t === 0 ? "border-border" : "border-dashed border-border/60")} style={{ bottom: `${pct(t + bottom, range)}%` }} />
              ))}
              {mode === "total" && compactAt && compactAt <= top ? (
                <span aria-hidden className="absolute inset-x-0 z-10 border-t border-dashed border-destructive/60" style={{ bottom: `${pct(compactAt, range)}%` }}>
                  <span className="absolute right-0 bottom-0.5 bg-card px-1 text-[10px] leading-3 text-destructive/80">压缩线 {formatTokens(compactAt)}</span>
                </span>
              ) : null}
              <div role="listbox" aria-label="每次请求" tabIndex={0} onKeyDown={onKey} className="absolute inset-0 flex outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                {bars.map((b, i) => (
                  <BarView key={b.r.index} bar={b} on={i === current} range={range} zero={zero} width={`${100 / slots}%`} hover={hover} onHover={onHover} onPick={() => pick(i)} />
                ))}
              </div>
              {lines.length > 0 && (
                <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
                  {lines.map((c) => (
                    <polyline key={c[0]} points={c.join(" ")} fill="none" stroke="var(--muted-foreground)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  ))}
                </svg>
              )}
            </div>
            {maxDur > 0 ? <Axis ticks={[0, 1, 2, 3, 4]} range={4} bottom={0} format={(v) => shortDuration((maxDur * v) / 4)} align="left" /> : <span />}
            <span />
            <div aria-hidden className="relative mt-1 h-5 text-[11px] text-muted-foreground">
              {turns.map((t, i) => (
                <span
                  key={`${t.turn}-${t.from}`}
                  title={`第 ${t.turn} 轮`}
                  className={cn("absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-sm", i % 2 ? "bg-muted/60" : "bg-muted")}
                  style={{ left: `calc(${(t.from / slots) * 100}% + 1px)`, width: `calc(${((t.to - t.from + 1) / slots) * 100}% - 2px)` }}
                >
                  {t.turn}
                </span>
              ))}
            </div>
            <span />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 pl-[3.125rem] text-[11px] text-muted-foreground">
            <span>{bars.length < all.length ? `最近 ${bars.length} / ${all.length}` : `共 ${all.length}`} {gran === "turn" ? "轮" : "次请求"}</span>
            {maxDur > 0 && <span>折线 = 每次请求耗时 (右轴)</span>}
            <span>◆ = 压缩</span>
          </div>
          <div className="mt-3 border-t pt-3">
            <RequestBrief request={bars[current].r} granularity={gran} hover={hover} onHover={onHover} />
          </div>
        </>
      )}
    </Card>
  );
}

function Axis({ ticks, range, bottom, format, align }: { ticks: number[]; range: number; bottom: number; format: (v: number) => string; align: "left" | "right" }) {
  return (
    <div aria-hidden className={cn("relative h-44 text-[11px] text-muted-foreground @3xl/card:h-52", align === "right" ? "text-right" : "text-left")}>
      {ticks.map((t) => (
        <span key={t} className="absolute inset-x-0 translate-y-1/2 leading-none" style={{ bottom: `${pct(t + bottom, range)}%` }}>
          {format(t)}
        </span>
      ))}
    </div>
  );
}

function BarView({ bar, on, range, zero, width, hover, onHover, onPick }: HoverProps & { bar: Bar; on: boolean; range: number; zero: number; width: string; onPick: () => void }) {
  let up = zero;
  let down = zero;
  const { r } = bar;
  return (
    <button
      type="button"
      role="option"
      aria-selected={on}
      tabIndex={-1}
      aria-label={`第 ${r.turn} 轮第 ${r.step} 步 · ${formatTokens(r.tokens)} tokens`}
      onClick={onPick}
      className={cn("group relative h-full shrink-0 rounded-sm outline-none", on && "bg-foreground/[0.06]")}
      style={{ width }}
    >
      {CONTEXT_CATEGORIES.map((c) => {
        const v = bar.values[c];
        if (!v) return null;
        const h = pct(Math.abs(v), range);
        const bottom = v > 0 ? up : down - h;
        if (v > 0) up += h;
        else down -= h;
        return (
          <span
            key={c}
            onMouseEnter={() => onHover?.(c)}
            onMouseLeave={() => onHover?.(null)}
            className={cn("absolute inset-x-[12%] transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, c) && "opacity-25", !on && "group-hover:opacity-80")}
            style={{ bottom: `${bottom}%`, height: `${h}%`, backgroundColor: CAT_COLOR[c] }}
          />
        );
      })}
      {r.compacted && <span aria-hidden title="压缩" className="absolute left-1/2 z-10 size-2 -translate-x-1/2 translate-y-[-6px] rotate-45 bg-chart-4" style={{ bottom: `${up}%` }} />}
    </button>
  );
}
