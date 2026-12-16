"use client";
/** Live meters in the composer dock: rate, tokens, cache hit, turn time and cost in one button that opens the usage details */
import * as React from "react";
import { ArrowRight, Gauge } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ComposerSheet } from "./composer";
import type { AgentTree } from "./model/agents";
import type { AgentMessage } from "./model/types";
import { formatCost, formatPercent, formatRate, usageLabels } from "./model/usage";
import { formatDuration, formatTokens } from "./parts/format";
import { Num, UsageDetails, exact, pct, turnMsOf, useSessionUsage } from "./meter";

export interface ComposerMetersProps {
  messages: readonly AgentMessage[];
  agents?: AgentTree;
  /** 只看这个 Agent (切到子 Agent 的会话时) */
  agentId?: string;
  contextWindow?: number;
  /** 手机: 只留 tok/s 与缓存命中率, 路数 / token / 用时 / 费用进弹层 */
  compact?: boolean;
  /** 显示本轮用时 (默认 true). 生成中输入框上方的状态条已经在走秒时可以关掉, 避免同一个数出现两次 */
  turnTime?: boolean;
  /** 手机: 点开是底部弹层 */
  sheet?: boolean;
  /** 给了就在明细里出 "查看上下文构成" */
  onOpenContext?: () => void;
  className?: string;
}

/**
 * 输入框下方那一行里的实时指标 (DSH 的 StatsPills 放进 Codex 的底栏): "82 tok/s · 3 路 · 167K tokens · 命中 95% · 本轮 19 秒 · $0.42".
 * tok/s 按当前 Agent (给 agentId 时只算它), 生成中每 250ms 跳; 命中率是累计值 (不随单次请求跳), 悬停 / 明细里同时给本次请求的.
 * 整行是一个按钮, 点开是用量明细 (宽屏弹层 / 手机底部弹层). 没有任何用量时不画.
 */
export function ComposerMeters({ messages, agents, agentId, contextWindow, compact = false, turnTime = true, sheet, onOpenContext, className }: ComposerMetersProps) {
  const u = useSessionUsage(messages, { agents, contextWindow, agentId });
  const [open, setOpen] = React.useState(false);
  const labels = usageLabels(u);
  const total = labels.totalTokens;
  if (!total && !u.live) return null;
  const speed = u.live ? u.tokensPerSecond : (u.avgTokensPerSecond ?? 0);
  const turnMs = turnMsOf(u);
  const streams = u.live && u.streams > 1 && agentId === undefined ? u.streams : 0;
  const req = u.lastRequest;
  const sep = <span aria-hidden className="px-1 opacity-50">·</span>;
  const title = [
    `${u.live ? "此刻" : "平均"} ${formatRate(speed)} tok/s${streams ? ` · ${streams} 路并行` : ""}`,
    `累计 ${exact(total)} tokens (整段会话, 只增不减)`,
    `缓存命中 累计 ${pct(u.cacheHitRate, 1)}${req ? ` · 本次请求 ${pct(req.cacheHitRate, 1)}` : ""}`,
    ...(turnMs != null ? [`本轮 ${formatDuration(turnMs)}`] : []),
    ...(u.cost != null ? [`费用 ${formatCost(u.cost)}`] : []),
  ].join("\n");
  const body = (
    <>
      <Gauge aria-hidden className={cn("size-3.5 shrink-0", u.live && speed > 0 && "text-brand")} />
      <span data-meter-part="rate" className="whitespace-nowrap">
        {!u.live && !compact && <span>均速 </span>}
        <Num w={3} strong={u.live}>
          {formatRate(speed)}
        </Num>{" "}
        tok/s
      </span>
      {!compact && streams > 0 && (
        <span data-meter-part="streams" className="whitespace-nowrap">
          {sep}
          {streams} 路
        </span>
      )}
      {total > 0 && (
        <span data-meter-part="tokens" className="whitespace-nowrap">
          {sep}累计 <Num w={4}>{formatTokens(total)}</Num>
        </span>
      )}
      {u.cacheHitRate != null && (
        <span data-meter-part="hit" className="whitespace-nowrap">
          {sep}命中 <Num w={2}>{formatPercent(u.cacheHitRate)}</Num>%
        </span>
      )}
      {!compact && turnTime && turnMs != null && (
        <span data-meter-part="turn" className="whitespace-nowrap">
          {sep}本轮 <Num w={4}>{formatDuration(turnMs)}</Num>
        </span>
      )}
      {!compact && u.cost != null && (
        <span data-meter-part="cost" className="whitespace-nowrap">
          {sep}
          <Num w={5}>{formatCost(u.cost)}</Num>
        </span>
      )}
    </>
  );
  const cls = cn(
    "inline-flex h-7 min-w-0 shrink items-center gap-1 overflow-hidden rounded-full px-2 text-xs text-muted-foreground tabular transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-accent",
    className,
  );
  const aria = `用量: ${title.replace(/\n/g, ", ")}`;
  const contextButton = (close: () => void, big?: boolean) =>
    onOpenContext && (
      <button type="button" onClick={() => (close(), onOpenContext())} className={cn("flex w-full items-center justify-center gap-1.5 rounded-md border transition-colors duration-150 hover:bg-accent", big ? "mt-1 h-11 rounded-xl text-sm" : "mt-3 h-8 text-xs")}>
        查看上下文构成
        <ArrowRight className="size-3.5" />
      </button>
    );
  if (sheet) {
    return (
      <>
        <button type="button" data-slot="composer-meters" data-live={u.live || undefined} aria-label={aria} aria-haspopup="dialog" onClick={() => setOpen(true)} className={cls}>
          {body}
        </button>
        <ComposerSheet open={open} onOpenChange={setOpen} title="用量">
          <div className="px-4 pb-2">
            <UsageDetails u={u} messages={messages} agents={agents} agentId={agentId} contextWindow={contextWindow} />
            {contextButton(() => setOpen(false), true)}
          </div>
        </ComposerSheet>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" data-slot="composer-meters" data-live={u.live || undefined} aria-label={aria} title={title} className={cls}>
          {body}
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="center" aria-label="用量" className="w-72 p-3">
        <UsageDetails u={u} messages={messages} agents={agents} agentId={agentId} contextWindow={contextWindow} />
        {contextButton(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}
