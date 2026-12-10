"use client";
/** 上下文统计卡 (dsh-context 的 statsContext): 轮 / 步 / 技能加载 / 回答, 上下文事件, 输入输出 · 工具调用 · 命令执行的彩色计数, 各 Agent */
import * as React from "react";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AgentNode } from "../model/agents";
import type { ContextBreakdown } from "../model/context";
import type { ContextStats, IoKind, Tally } from "../model/context-stats";
import { StatusDot } from "../orchestra/shared";
import { formatTokens } from "../parts/format";
import { Card, PALETTE, Swatch } from "./parts";

/** 标签行最多点名几项, 其余合成 "+N 项" */
const MAX_TAGS = 4;

const IO_LABEL: Record<IoKind, string> = { user: "用户", read: "读取", write: "写入", search: "搜索", image: "图片" };
const IO_COLOR: Record<IoKind, string> = { user: "var(--chart-5)", read: "var(--foreground)", write: "var(--chart-2)", search: "var(--chart-3)", image: "var(--chart-4)" };

export interface FleetRow {
  node: AgentNode;
  depth: number;
  breakdown: ContextBreakdown;
}

function Tile({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-muted/60 px-3 py-2">
      <div className="text-xl leading-7 font-semibold" style={{ color }}>
        {value}
      </div>
      <div className="truncate text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function Group({ title, total, children }: { title: string; total?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 font-medium">
        <span>{title}</span>
        {total != null && <span>{total}</span>}
      </div>
      <div className="mt-1.5 flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs">{children}</div>
    </div>
  );
}

const Tag = ({ color, label, count, muted }: { color: string; label: string; count: number; muted?: boolean }) => (
  <span className={cn("flex min-w-0 items-center gap-1.5", muted && "text-muted-foreground")}>
    <Swatch color={color} className="size-2" />
    <span className="truncate">{label}</span>
    <b className="font-semibold">{count}</b>
  </span>
);

function Tags({ list }: { list: readonly Tally[] }) {
  if (!list.length) return <span className="text-muted-foreground">没有</span>;
  const rest = list.slice(MAX_TAGS).reduce((a, t) => a + t.count, 0);
  return (
    <>
      {list.slice(0, MAX_TAGS).map((t, i) => (
        <Tag key={t.key} color={PALETTE[i % PALETTE.length]} label={t.key} count={t.count} />
      ))}
      {rest > 0 && <span className="text-muted-foreground" title={`其余 ${rest} 次`}>+{list.length - MAX_TAGS} 项</span>}
    </>
  );
}

const sum = (list: readonly Tally[]) => list.reduce((a, t) => a + t.count, 0);

export function ContextStatsCard({ stats: s, fleet, agentId, onPick, className }: { stats: ContextStats; fleet: readonly FleetRow[]; agentId: string | null; onPick: (id: string | null) => void; className?: string }) {
  const ioTotal = Object.values(s.io).reduce((a, n) => a + n, 0);
  return (
    <Card icon={<BarChart3 />} title="上下文统计" className={className}>
      <div className="grid grid-cols-2 gap-2 @md/card:grid-cols-4 @3xl/card:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)]">
        <Tile value={s.turns} label="轮次" color="var(--chart-2)" />
        <Tile value={s.steps} label="请求 (步)" color="var(--chart-1)" />
        <Tile value={s.skillLoads} label="技能加载" color="var(--chart-4)" />
        <Tile value={s.answers} label="回答" color="var(--chart-5)" />
        <div className="col-span-2 min-w-0 rounded-lg bg-muted/60 px-3 py-2 @md/card:col-span-4 @3xl/card:col-span-1">
          <div className="text-xs text-muted-foreground">上下文事件</div>
          <div className="mt-0.5 flex flex-wrap gap-x-2 font-medium">
            <span className="text-chart-5">注入 {s.events.inject}</span>
            <span className="text-muted-foreground/60">/</span>
            <span className="text-chart-4">压缩 {s.events.compaction}</span>
            <span className="text-muted-foreground/60">/</span>
            <span className="text-chart-3">大块结果 {s.events.large}</span>
          </div>
        </div>
      </div>
      <div className="mt-3 grid gap-x-6 gap-y-3 @xl/card:grid-cols-2 @6xl/card:grid-cols-4">
        <Group title="输入 / 输出" total={ioTotal}>
          {(Object.keys(IO_LABEL) as IoKind[]).map((k) => (
            <Tag key={k} color={IO_COLOR[k]} label={IO_LABEL[k]} count={s.io[k]} muted={!s.io[k]} />
          ))}
        </Group>
        <Group title="工具调用" total={sum(s.tools)}>
          <Tags list={s.tools} />
        </Group>
        <Group title="命令执行" total={sum(s.commands)}>
          <Tags list={s.commands} />
        </Group>
        {fleet.length > 1 && (
          <div className="min-w-0">
            <div className="flex items-baseline justify-between font-medium">
              <span>各 Agent</span>
              <span className="text-xs font-normal text-muted-foreground">{fleet.length} 个 · 点了切过去</span>
            </div>
            <ul className="mt-1 grid gap-px text-xs">
              {fleet.map(({ node, depth, breakdown: b }) => {
                const id = node.parentId ? node.id : null;
                const on = agentId === id;
                return (
                  <li key={node.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={b.empty && !on}
                      onClick={() => onPick(id)}
                      className={cn("flex h-6 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left transition-colors duration-150 hover:bg-accent disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent motion-reduce:transition-none", on && "bg-accent")}
                      style={{ paddingLeft: 6 + depth * 12 }}
                    >
                      <StatusDot node={node} />
                      <span className="min-w-0 truncate">{node.name ?? node.id}</span>
                      <span className="ml-auto shrink-0 text-muted-foreground">{b.empty ? "—" : `${formatTokens(b.total)}${b.ratio != null ? ` · ${Math.round(b.ratio * 100)}%` : ""}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
