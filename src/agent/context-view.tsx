"use client";
/**
 * 上下文检视器, 照 dsh-context 的 Context 页排成卡片网格:
 *   上下文统计 (轮 / 步 / 技能 / 回答, 事件, 输入输出 · 工具调用 · 命令执行, 各 Agent)
 *   Token 统计 | 耗时统计 (环形图 + 两列图例, 耗时条带)
 *   当前上下文 + 上下文趋势 (每次请求一根柱, 步骤简报) | 上下文浏览 (按类别折叠)
 * 所有卡共用 "悬停的类别". 数据: model/context.ts, model/context-requests.ts, model/context-stats.ts; 默认取 AgentProvider 的 messages / agents
 */
import * as React from "react";
import { Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import { flattenAgentTree, type AgentTree } from "./model/agents";
import { CONTEXT_CATEGORIES, contextBreakdown, contextThread, type ContextBreakdown, type ContextCategory, type ContextSeriesCache } from "./model/context";
import { contextRequests } from "./model/context-requests";
import { contextStats, timingStats, tokenStats } from "./model/context-stats";
import type { AgentMessage } from "./model/types";
import { useAgentSession, useSessionMessages } from "./orchestra/session-context";
import { formatTokens } from "./parts/format";
import { ContextBrowserCard } from "./context/browser";
import { CurrentContextCard } from "./context/current";
import { CAT_COLOR, dimmed, exact, HATCH, pct } from "./context/parts";
import { ContextStatsCard, type FleetRow } from "./context/stats";
import { TimelineCard } from "./context/timeline";
import { TimingStatsCard, TokenStatsCard } from "./context/usage";

export interface ContextBarProps {
  breakdown: ContextBreakdown;
  /** sm: 弹层里的细条 (无标注); md: 带压缩线标签与缓存段 */
  size?: "sm" | "md";
  /** 点亮的一类 (其余变淡) */
  highlight?: ContextCategory | null;
  className?: string;
}

/** 构成条: 宽度按窗口 (没有窗口按总量), 每类一段 (只动 transform); 压缩线一根竖线, 输出预留斜纹, md 时下沿一条缓存命中段 */
export function ContextBar({ breakdown: b, size = "md", highlight, className }: ContextBarProps) {
  const scale = b.window ?? b.total;
  if (!scale) return null;
  let left = 0;
  const segs = CONTEXT_CATEGORIES.map((c) => {
    const w = pct(b.byCategory[c], scale);
    const s = { c, left, w };
    left += w;
    return s;
  });
  const md = size === "md";
  return (
    <div data-slot="context-bar" className={cn("relative", md && "pt-3.5 pb-1.5", className)}>
      <div className={cn("relative overflow-hidden rounded-sm bg-muted", md ? "h-2.5" : "h-1.5 rounded-full")}>
        {b.reservedOutput ? <span aria-hidden className="absolute inset-y-0 right-0" style={{ width: `${pct(b.reservedOutput, scale)}%`, backgroundImage: HATCH }} /> : null}
        {segs.map(({ c, left: l, w }) => (
          <span
            key={c}
            aria-hidden
            data-cat={c}
            className={cn("absolute inset-y-0 left-0 w-full origin-left transition-[transform,opacity] duration-500 motion-reduce:transition-none", dimmed(highlight, c) && "opacity-25")}
            style={{ transform: `translateX(${l}%) scaleX(${w / 100})`, backgroundColor: CAT_COLOR[c] }}
          />
        ))}
      </div>
      {md && b.cached ? <span aria-hidden title={`缓存命中 ${exact(b.cached)}`} className="absolute bottom-0 left-0 h-px bg-brand" style={{ width: `${pct(b.cached, scale)}%` }} /> : null}
      {b.compactAt && b.window ? (
        <span aria-hidden className="pointer-events-none absolute top-0 bottom-0 flex flex-col items-center" style={{ left: `${pct(b.compactAt, scale)}%` }}>
          {md && <span className="-translate-x-1/2 text-[10px] leading-3 whitespace-nowrap text-muted-foreground">压缩线 {formatTokens(b.compactAt)}</span>}
          <span className={cn("w-px flex-1 -translate-x-1/2 bg-foreground/70", !md && "-my-0.5")} />
        </span>
      ) : null}
    </div>
  );
}

export interface AgentContextViewProps {
  /** 不给取 AgentProvider 的 */
  messages?: readonly AgentMessage[];
  agents?: AgentTree;
  /** 看哪个 Agent (不给是主线程); 不受控时统计卡里的 "各 Agent" 可以切换 */
  agentId?: string | null;
  onAgentChange?: (id: string | null) => void;
  /** 消息里没报窗口时用 */
  contextWindow?: number;
  /** 浏览器里每类默认列几项 */
  topItems?: number;
  className?: string;
}

/** 上下文检视器. 回放 / 流式时随消息实时变化: 每次请求多一根柱, 构成条变长, 接近压缩线变色, 压缩后回落 */
export function AgentContextView({ messages: messagesProp, agents: agentsProp, agentId: agentProp, onAgentChange, contextWindow, topItems = 12, className }: AgentContextViewProps) {
  const session = useAgentSession();
  const sessionMessages = useSessionMessages();
  const messages = messagesProp ?? sessionMessages;
  const agents = agentsProp ?? session.agents;
  const [inner, setInner] = React.useState<string | null>(null);
  const agentId = agentProp !== undefined ? agentProp : inner;
  const pick = (id: string | null) => {
    if (agentProp === undefined) setInner(id);
    onAgentChange?.(id);
  };
  const [hover, setHover] = React.useState<ContextCategory | null>(null);
  const opts = React.useMemo(() => ({ agents, agentId: agentId ?? undefined, contextWindow }), [agents, agentId, contextWindow]);
  const b = React.useMemo(() => contextBreakdown(messages, opts), [messages, opts]);
  // 每个 (Agent, 窗口) 一份构成缓存, 流式时只算新来的采样
  const caches = React.useRef(new Map<string, ContextSeriesCache>());
  const cacheKey = `${agentId ?? ""}|${contextWindow ?? ""}`;
  let cache = caches.current.get(cacheKey);
  if (!cache) caches.current.set(cacheKey, (cache = new Map()));
  const requests = React.useMemo(() => contextRequests(messages, opts, cache), [messages, opts, cache]);
  const stats = React.useMemo(() => contextStats(messages, opts), [messages, opts]);
  const tokens = React.useMemo(() => tokenStats(messages, opts), [messages, opts]);
  const timing = React.useMemo(() => timingStats(messages, opts), [messages, opts]);
  const fleet: FleetRow[] = React.useMemo(() => {
    const flat = flattenAgentTree(agents);
    return flat.length > 1 ? flat.map(({ node, depth }) => ({ node, depth, breakdown: contextBreakdown(messages, { agents, agentId: node.parentId ? node.id : undefined, contextWindow }) })) : [];
  }, [agents, messages, contextWindow]);
  const viewing = agentId ? agents.nodes[agentId] : undefined;
  const model = React.useMemo(() => contextThread(messages, opts).reverse().find((m) => m.model)?.model, [messages, opts]);
  const subtitle = [viewing ? (viewing.name ?? viewing.id) : fleet.length ? "主线程" : undefined, model].filter(Boolean).join(" · ") || undefined;

  if (b.empty) {
    return (
      <div data-slot="context-view" className={cn("grid min-h-0 place-items-center p-8 text-sm text-muted-foreground", className)}>
        <span className="flex items-center gap-2">
          <Gauge className="size-4" />
          还没有上下文数据
        </span>
      </div>
    );
  }

  return (
    <div data-slot="context-view" className={cn("@container min-h-0 overflow-y-auto scrollbar-thin", className)}>
      <div className="grid w-full gap-3 p-3 @5xl:grid-cols-2">
        <ContextStatsCard stats={stats} fleet={fleet} agentId={agentId ?? null} onPick={pick} className="@5xl:col-span-2" />
        <div className="grid min-w-0 gap-3 @3xl:grid-cols-2 @5xl:col-span-2">
          <TokenStatsCard stats={tokens} />
          <TimingStatsCard stats={timing} />
        </div>
        <div className="grid min-w-0 content-start gap-3">
          <CurrentContextCard breakdown={b} subtitle={subtitle} hover={hover} onHover={setHover} />
          <TimelineCard requests={requests} compactAt={b.compactAt} hover={hover} onHover={setHover} />
        </div>
        <ContextBrowserCard breakdown={b} requests={requests} turn={stats.turns} topItems={topItems} hover={hover} onHover={setHover} />
      </div>
    </div>
  );
}
