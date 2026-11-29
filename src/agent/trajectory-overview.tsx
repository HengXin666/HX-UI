"use client";
/**
 * 轨迹总览条 (对标 DSH Trajectory 顶部的 Overview): 整段会话的真实时间轴, 每条记录按开始时刻与耗时画一段,
 * 按类型分道 (用户 / 助手 / 思考 / 工具 / 子 Agent), 助手段分 "等首 token" 与 "生成".
 * 在条上拖选一段时间 -> onRange([a, b]) 让账本只留这段时间里活动过的记录; 右键或 "清除" 取消.
 * 悬停一段给精确的开始时刻与耗时. 只用 transform 以外的静态布局, 不做动画.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { flattenRows, type TrajectoryKind, type TrajectoryRow, type TrajectoryTurn } from "./model/trajectory";
import { formatDuration } from "./parts/format";

/** 每道的高度与间距 (px) */
const LANE_H = 6;
const LANE_GAP = 3;
const PAD_Y = 6;

/** 分道: 子工具与工具同一道, 回答与助手同一道 */
const LANES: { kinds: TrajectoryKind[]; label: string; cls: string }[] = [
  { kinds: ["user"], label: "用户", cls: "bg-success/70" },
  { kinds: ["assistant", "text"], label: "助手", cls: "bg-brand/70" },
  { kinds: ["reasoning"], label: "思考", cls: "bg-muted-foreground/50" },
  { kinds: ["tool", "subtool"], label: "工具", cls: "bg-foreground/45" },
  { kinds: ["agent"], label: "子 Agent", cls: "bg-brand/40" },
];

const laneOf = (k: TrajectoryKind) => LANES.findIndex((l) => l.kinds.includes(k));

export interface TrajectoryOverviewProps {
  turns: readonly TrajectoryTurn[];
  now: number;
  range: readonly [number, number] | null;
  onRange: (r: readonly [number, number] | null) => void;
  /** 点中某段: 选中那条记录 */
  onPick?: (id: string) => void;
  selected?: string | null;
  className?: string;
}

const clock = (t: number) => new Date(t).toLocaleTimeString("zh-CN", { hour12: false });

export function TrajectoryOverview({ turns, now, range, onRange, onPick, selected, className }: TrajectoryOverviewProps) {
  const rows = React.useMemo(() => turns.flatMap((t) => flattenRows(t.rows)).filter((r) => r.start != null && laneOf(r.kind) >= 0), [turns]);
  const t0 = Math.min(...rows.map((r) => r.start as number), now);
  const t1 = Math.max(...rows.map((r) => (r.live ? now : (r.end ?? r.start) as number)), t0 + 1);
  const span = Math.max(1, t1 - t0);
  const box = React.useRef<HTMLDivElement>(null);
  const [drag, setDrag] = React.useState<readonly [number, number] | null>(null);
  const at = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0) return t0;
    return t0 + Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * span;
  };
  const pct = (t: number) => `${((t - t0) / span) * 100}%`;
  const shown = drag ?? range;
  const height = PAD_Y * 2 + LANES.length * LANE_H + (LANES.length - 1) * LANE_GAP;
  if (!rows.length) return null;
  return (
    <div data-slot="trajectory-overview" className={cn("border-b px-3 py-2", className)}>
      <div className="mb-1 flex items-center gap-3 text-[11px] text-muted-foreground">
        {LANES.map((l) => (
          <span key={l.label} className="flex items-center gap-1">
            <span aria-hidden className={cn("h-1.5 w-3 rounded-sm", l.cls)} />
            {l.label}
          </span>
        ))}
        <span className="ml-auto tabular">
          {range ? `${clock(range[0])} - ${clock(range[1])} · ${formatDuration(range[1] - range[0])}` : `${clock(t0)} - ${clock(t1)} · ${formatDuration(span)}`}
        </span>
        {range && (
          <button type="button" onClick={() => onRange(null)} className="rounded px-1 text-foreground hover:bg-accent">
            清除
          </button>
        )}
      </div>
      <div
        ref={box}
        role="slider"
        aria-label="时间范围: 拖选一段只看这段时间的记录, 右键清除"
        aria-valuemin={t0}
        aria-valuemax={t1}
        aria-valuenow={range?.[0] ?? t0}
        tabIndex={0}
        className="relative cursor-crosshair select-none rounded-md bg-muted/40"
        style={{ height }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const a = at(e.clientX);
          setDrag([a, a]);
        }}
        onPointerMove={(e) => drag && setDrag([drag[0], at(e.clientX)])}
        onPointerUp={(e) => {
          if (!drag) return;
          const a = Math.min(drag[0], at(e.clientX));
          const b = Math.max(drag[0], at(e.clientX));
          setDrag(null);
          // 太短当作点击: 交给段自己的点击 (选中记录)
          if (b - a > span * 0.005) onRange([a, b]);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          onRange(null);
        }}
        onKeyDown={(e) => e.key === "Escape" && onRange(null)}
      >
        {rows.map((r) => {
          const lane = laneOf(r.kind);
          const start = r.start as number;
          const end = r.live ? now : (r.end ?? start);
          const w = ((end - start) / span) * 100;
          const wait = r.ttftMs != null && end > start ? Math.min(100, (r.ttftMs / (end - start)) * 100) : 0;
          return (
            <button
              key={r.id}
              type="button"
              tabIndex={-1}
              title={`${clock(start)} · ${r.live ? "进行中" : formatDuration(end - start)}${r.label ? ` · ${r.label}` : ""}${r.text ? ` · ${r.text}` : ""}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onPick?.(r.id)}
              className={cn("absolute overflow-hidden rounded-[2px]", LANES[lane].cls, r.status === "error" && "bg-destructive/70", selected === r.id && "ring-1 ring-foreground")}
              style={{ left: pct(start), width: `max(2px, ${w}%)`, top: PAD_Y + lane * (LANE_H + LANE_GAP), height: LANE_H }}
            >
              {wait > 0 && <span aria-hidden className="block h-full bg-muted-foreground/50" style={{ width: `${wait}%` }} />}
            </button>
          );
        })}
        {shown && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 rounded-sm bg-brand/15 ring-1 ring-brand/50" style={{ left: pct(Math.min(shown[0], shown[1])), width: `${(Math.abs(shown[1] - shown[0]) / span) * 100}%` }} />
        )}
      </div>
    </div>
  );
}

/** 这条记录在 [a, b] 里活动过 (开始早于 b, 结束晚于 a; 进行中的算到 now) */
export const activeIn = (r: TrajectoryRow, [a, b]: readonly [number, number], now: number) => r.start != null && r.start <= b && (r.live ? now : (r.end ?? r.start)) >= a;

/** 只留范围内活动过的记录; 父行不在范围内但有孩子在, 留下父行 */
export function filterRows(rows: readonly TrajectoryRow[], range: readonly [number, number], now: number): TrajectoryRow[] {
  const out: TrajectoryRow[] = [];
  for (const r of rows) {
    const kids = r.children ? filterRows(r.children, range, now) : undefined;
    if (activeIn(r, range, now) || kids?.length) out.push({ ...r, children: kids?.length ? kids : undefined });
  }
  return out;
}
