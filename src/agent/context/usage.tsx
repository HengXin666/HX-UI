"use client";
/** Token 统计与耗时统计 (dsh-context 的 statsTokens / statsTiming / donut / timingStrip): 环形图 + 两列图例; 耗时条带 */
import * as React from "react";
import { Database, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimingKey, TimingStats, TokenSliceKey, TokenStats } from "../model/context-stats";
import { formatCost, formatRate } from "../model/usage";
import { formatTokens } from "../parts/format";
import { Card, dimmed, exact, pctText, shortDuration, Swatch } from "./parts";

export interface DonutSegment {
  key: string;
  color: string;
  value: number;
}

/** 段与段之间留的缝 (占整圈的百分比) */
const GAP = 0.6;
const R = 15.9155;

export function Donut({ segments, top, sub, size = 104, hover, onHover }: { segments: readonly DonutSegment[]; top: React.ReactNode; sub: React.ReactNode; size?: number; hover?: string | null; onHover?: (k: string | null) => void }) {
  const total = segments.reduce((a, s) => a + Math.max(0, s.value), 0);
  let acc = 0;
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const len = (s.value / (total || 1)) * 100;
      const a = { ...s, len, offset: 25 - acc };
      acc += len;
      return a;
    });
  const cut = arcs.length > 1 ? GAP : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} onMouseLeave={() => onHover?.(null)}>
      <svg viewBox="0 0 42 42" className="size-full" aria-hidden>
        <circle cx="21" cy="21" r={R} fill="none" stroke="var(--muted)" strokeWidth="4.5" />
        {arcs.map((a) => (
          <circle
            key={a.key}
            cx="21"
            cy="21"
            r={R}
            fill="none"
            stroke={a.color}
            strokeWidth="4.5"
            strokeDasharray={`${Math.max(0.1, a.len - cut)} ${100 - Math.max(0.1, a.len - cut)}`}
            strokeDashoffset={a.offset - cut / 2}
            onMouseEnter={() => onHover?.(a.key)}
            className={cn("transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, a.key) && "opacity-30")}
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center leading-tight">
        <b className="text-[15px] font-semibold">{top}</b>
        <span className="text-[11px] text-muted-foreground">{sub}</span>
      </div>
    </div>
  );
}

interface LegendRow {
  key: string;
  color: string;
  label: string;
  share: string;
  sub: string;
}

function TwoColLegend({ rows, hover, onHover }: { rows: readonly LegendRow[]; hover: string | null; onHover: (k: string | null) => void }) {
  return (
    <ul className="grid min-w-0 flex-1 grid-cols-1 gap-x-5 gap-y-2 @sm/card:grid-cols-2">
      {rows.map((r) => (
        <li key={r.key} onMouseEnter={() => onHover(r.key)} onMouseLeave={() => onHover(null)} className={cn("grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, r.key) && "opacity-40")}>
          <Swatch color={r.color} />
          <span className="truncate font-medium">{r.label}</span>
          <span className="text-right font-medium">{r.share}</span>
          <span />
          <span className="col-span-2 truncate text-xs text-muted-foreground">{r.sub}</span>
        </li>
      ))}
    </ul>
  );
}

const TOKEN_META: Record<TokenSliceKey, { label: string; color: string }> = {
  cached: { label: "缓存命中", color: "var(--chart-2)" },
  input: { label: "未命中输入", color: "var(--chart-1)" },
  write: { label: "写入缓存", color: "var(--chart-3)" },
  output: { label: "输出正文", color: "var(--chart-5)" },
  reasoning: { label: "思考", color: "var(--chart-4)" },
};

export function TokenStatsCard({ stats: s }: { stats: TokenStats }) {
  const [hover, setHover] = React.useState<string | null>(null);
  const shown = s.slices.filter((x) => x.tokens > 0);
  const right = (
    <>
      {s.hit != null && <span>缓存命中 {(s.hit * 100).toFixed(1)}%</span>}
      {s.cost != null && <span>{formatCost(s.cost)}</span>}
    </>
  );
  return (
    <Card icon={<Database />} title="Token 统计" right={right}>
      {s.total ? (
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <Donut segments={shown.map((x) => ({ key: x.key, color: TOKEN_META[x.key].color, value: x.tokens }))} top={formatTokens(s.total)} sub="累计" hover={hover} onHover={setHover} />
          <TwoColLegend
            hover={hover}
            onHover={setHover}
            rows={shown.map((x) => ({ key: x.key, color: TOKEN_META[x.key].color, label: TOKEN_META[x.key].label, share: pctText(x.tokens, s.total), sub: `≈${formatTokens(x.tokens)} · ${exact(x.tokens)}` }))}
          />
        </div>
      ) : (
        <p className="py-6 text-center text-muted-foreground">还没有用量</p>
      )}
    </Card>
  );
}

const TIMING_META: Record<TimingKey, { label: string; color: string; unit: string }> = {
  ttft: { label: "首 token", color: "var(--chart-1)", unit: "次请求" },
  reasoning: { label: "思考", color: "var(--chart-4)", unit: "段" },
  tools: { label: "工具运行", color: "var(--chart-2)", unit: "次" },
  answer: { label: "生成回复", color: "var(--chart-5)", unit: "段" },
};

export function TimingStatsCard({ stats: s }: { stats: TimingStats }) {
  const [hover, setHover] = React.useState<string | null>(null);
  const span = s.end - s.start;
  const shown = s.slices.filter((x) => x.ms > 0);
  const total = shown.reduce((a, x) => a + x.ms, 0);
  return (
    <Card icon={<Timer />} title="耗时统计" right={s.tps != null ? <span>速率 {formatRate(s.tps)} tok/s</span> : undefined}>
      {s.activeMs > 0 ? (
        <>
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <Donut segments={shown.map((x) => ({ key: x.key, color: TIMING_META[x.key].color, value: x.ms }))} top={shortDuration(s.activeMs)} sub="活跃时间" hover={hover} onHover={setHover} />
            <TwoColLegend
              hover={hover}
              onHover={setHover}
              rows={shown.map((x) => ({ key: x.key, color: TIMING_META[x.key].color, label: TIMING_META[x.key].label, share: pctText(x.ms, total), sub: `${shortDuration(x.ms)} · ${x.count} ${TIMING_META[x.key].unit}` }))}
            />
          </div>
          {span > 0 && (
            <div className="mt-3">
              <div aria-hidden className="relative h-3 overflow-hidden rounded-full bg-muted" onMouseLeave={() => setHover(null)}>
                {s.strip.map((x, i) => (
                  <span
                    key={i}
                    onMouseEnter={() => setHover(x.key)}
                    className={cn("absolute inset-y-0 transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, x.key) && "opacity-25")}
                    style={{ left: `${((x.start - s.start) / span) * 100}%`, width: `max(1px, ${((x.end - x.start) / span) * 100}%)`, backgroundColor: TIMING_META[x.key].color }}
                  />
                ))}
              </div>
              <div aria-hidden className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                {[0, 1, 2, 3].map((q) => (
                  <span key={q}>{q ? shortDuration((span * q) / 3) : "0"}</span>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="py-6 text-center text-muted-foreground">还没有计时</p>
      )}
    </Card>
  );
}
