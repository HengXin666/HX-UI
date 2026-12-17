"use client";
/**
 * 一条助手消息的正文 + 过程 (DSH 0.3): 正文走流式 Markdown; 轮次结束后, 相邻的上下文注入 / 思考 / 工具调用收进一个过程分组,
 * 标题是做过的事 ("已读取文件，执行了命令，运行了代码等"); 运行中这些行平铺, 不加分组头. 正文与需要用户处理的调用断开分组;
 * 分组展开体限高 min(400px, 50vh).
 * 多 Agent: AgentProvider 给了 agents 时, 这条消息派出的子 Agent 在派发的位置渲染成一个编排块 (AgentOrchestraBlock),
 * 子 Agent 自己的 part 不在主线程里重复显示 (在编排块与子 Agent 轨迹里看).
 *
 *   <AgentProvider toolViews={...} actions={{ onApprove, onAnswer, onOpenFile }} agents={agents} messages={messages} onOpenAgent={setOpen}>
 *     <AgentParts parts={message.parts} streaming={message.status === "streaming"} messageId={message.id} />
 *   </AgentProvider>
 */
import * as React from "react";
import { AlertTriangle, Info, OctagonX, Paperclip, RefreshCw, Shrink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Markdown } from "./markdown/markdown";
import { dispatchedAgents, isSubAgent, type AgentTree } from "./model/agents";
import { activitySpan, segmentParts, type Segment } from "./model/group";
import type { AgentMessage, AgentPart, NoticeKind, ToolCallData } from "./model/types";
import type { OrchestraView } from "./orchestra/constants";
import { AgentOrchestraBlock } from "./orchestra/orchestra-block";
import { AgentSessionProvider, useAgentSession, usePlanIndex } from "./orchestra/session-context";
import { isTodoCall } from "./model/todos";
import { isRepeatPlanCall } from "./model/plan-index";
import { Disclosure } from "./parts/disclosure";
import { formatBytes } from "./parts/format";
import { Reasoning } from "./reasoning";
import { ContextRow, ProcessGroup } from "./turn";
import { TodoBaselineContext } from "./tool/dsh-bodies";
import { todosOf, type TodoItem } from "./tool/views/data";
import { AgentUIContext, useAgentUI, type ActivityMode, type AgentActions, type AgentDisplay, type AgentMarkdownDefaults, type AgentUIConfig, type PlanCallDisplay, type ToolViews } from "./tool/context";
import { ToolCall } from "./tool/tool-call";
import { defaultToolViews, resolveToolView } from "./tool/views";

/* ---------------- Provider ---------------- */

export interface AgentProviderProps {
  /** 追加或覆盖工具视图 (按工具名) */
  toolViews?: ToolViews;
  actions?: AgentActions;
  /** 工作目录: 路径显示时去掉这个前缀 */
  cwd?: string;
  markdown?: AgentMarkdownDefaults;
  mode?: ActivityMode;
  /** 多 Agent: Agent 父子树 (useAgentStream().agents). 给了才会在会话里渲染编排块 */
  agents?: AgentTree;
  /** 全部消息 (含子 Agent 自己的), 编排块的泳道 / 卡片与子 Agent 轨迹从这里取 */
  messages?: readonly AgentMessage[];
  /** 打开着的子 Agent */
  openAgentId?: string | null;
  /** 点编排块里的子 Agent (打开侧栏里的 AgentThread); 不给就只在块内选中 */
  onOpenAgent?: (id: string | null) => void;
  /** 编排块的默认视图, 默认关系图 */
  orchestraView?: OrchestraView;
  /** 对话里的待办调用: line (默认, 每次更新一行 "更新任务清单", 展开看与上次的差异) / hidden (只留每份计划第一次列出的那次) / card (同 line) */
  planCalls?: PlanCallDisplay;
  /** 过程的展开策略: 生成中是否展开, 完成后是否收起, 思考链是否一直展开 */
  display?: AgentDisplay;
  children: React.ReactNode;
}

export function AgentProvider({ toolViews, actions, cwd, markdown, mode = "grouped", agents, messages, openAgentId, onOpenAgent, orchestraView, planCalls = "line", display, children }: AgentProviderProps) {
  const views = React.useMemo(() => ({ ...defaultToolViews, ...toolViews }), [toolViews]);
  const value = React.useMemo<AgentUIConfig>(
    () => ({ toolViews: views, actions: actions ?? {}, cwd, markdown, mode, planCalls, display, renderParts: (parts, o) => <AgentParts parts={parts} streaming={o.streaming} nested /> }),
    [views, actions, cwd, markdown, mode, planCalls, display],
  );
  return (
    <AgentUIContext.Provider value={value}>
      <AgentSessionProvider agents={agents} messages={messages} openAgentId={openAgentId} onOpenAgent={onOpenAgent} orchestraView={orchestraView}>
        {children}
      </AgentSessionProvider>
    </AgentUIContext.Provider>
  );
}

/* ---------------- 提示行 ---------------- */

const NOTICE_ICON: Record<NoticeKind, React.ReactNode> = {
  info: <Info />,
  retry: <RefreshCw />,
  compaction: <Shrink />,
  error: <AlertTriangle />,
  stopped: <OctagonX />,
};

export function Notice({ kind, text, detail }: { kind: NoticeKind; text: string; detail?: string }) {
  if (kind === "error") {
    return (
      <div data-slot="notice" data-kind={kind} role="alert" className="my-2 flex gap-2.5 rounded-lg border border-destructive/30 bg-destructive/6 px-3 py-2.5 text-[13px]">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
        <div className="min-w-0">
          <div className="font-medium text-destructive">{text}</div>
          {detail && <div className="mt-0.5 whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground">{detail}</div>}
        </div>
      </div>
    );
  }
  return <Disclosure data-slot="notice" icon={NOTICE_ICON[kind]} title={text} summary={detail} expandable={false} tone={kind === "stopped" ? "warning" : "default"} />;
}

/* ---------------- 活动分组 ---------------- */

export interface ActivityGroupProps {
  parts: AgentPart[];
  /** Still receiving rows: live title and shimmer */
  streaming?: boolean;
  defaultOpen?: boolean;
  /** Kept for callers; titles are the DSH verb lists */
  elapsedTitle?: boolean;
  className?: string;
}

/** A run of process rows behind one DSH group header ("已读取文件，执行了命令，运行了代码等") */
export const ActivityGroup = React.memo(function ActivityGroup({ parts, streaming = false, defaultOpen, className }: ActivityGroupProps) {
  const { display } = useAgentUI();
  const live = activitySpan(parts).live || streaming;
  const open = defaultOpen ?? (live ? display?.openWhileStreaming !== false : display?.collapseWhenDone === false);
  return (
    <div data-slot="activity" className={cn("min-w-0", className)}>
      <ProcessGroup parts={parts} live={live} defaultOpen={open}>
        {parts.map((p) => (
          <div key={p.id} data-chat-flow-key={p.id}>
            <PartView part={p} />
          </div>
        ))}
      </ProcessGroup>
    </div>
  );
});

/* ---------------- 单个 part ---------------- */

const PartView = React.memo(function PartView({ part }: { part: AgentPart }) {
  const { markdown, display } = useAgentUI();
  switch (part.type) {
    case "text":
      return (
        <div data-turn-gap="reply" className="min-w-0">
          <Markdown streaming={part.streaming} animated={false} caret={false} codeTheme="dsh" {...markdown}>{part.text}</Markdown>
        </div>
      );
    case "context":
      return <ContextRow label={part.label} text={part.text} summary={part.summary} />;
    case "reasoning":
      return (
        <Reasoning
          text={part.text}
          streaming={part.streaming}
          startedAt={part.startedAt}
          endedAt={part.endedAt}
          markdown={markdown}
          openWhileStreaming={!!display?.keepReasoningOpen}
          defaultOpen={!!display?.keepReasoningOpen}
        />
      );
    case "tool":
      return <ToolCall call={part.call} />;
    case "notice":
      return <Notice kind={part.kind} text={part.text} detail={part.detail} />;
    case "file":
      return (
        <a href={part.url} target="_blank" rel="noopener noreferrer" className="my-1 inline-flex max-w-full items-center gap-2 rounded-md border px-2.5 py-1.5 text-[13px] hover:bg-accent/60">
          <Paperclip className="size-3.5 text-muted-foreground" />
          <span className="truncate">{part.name}</span>
          {part.size != null && <span className="text-xs text-muted-foreground">{formatBytes(part.size)}</span>}
        </a>
      );
  }
});

/* ---------------- 整条消息的 parts ---------------- */

export interface AgentPartsProps {
  parts: AgentPart[];
  /** 消息还在生成 */
  streaming?: boolean;
  /** 覆盖 Provider 的显示模式 */
  mode?: ActivityMode;
  /** 子 Agent 里嵌套时更紧凑 */
  nested?: boolean;
  /** 所在消息的 id: 给了才会找这条消息派出的子 Agent, 在派发处渲染编排块 */
  messageId?: string;
  /** 这些 part 属于哪个 Agent (消息的 agentId); 别的子 Agent 的 part 不在这里显示 */
  ownerAgentId?: string;
  /** 整轮折起: 只留正文, 文件, 编排块, 等你处理的调用与错误 (DSH 的完成轮次折叠) */
  folded?: boolean;
  /** Kept for callers; group titles are the DSH verb lists */
  groupElapsed?: boolean;
  /**
   * Fold process rows into groups (default true). AssistantMessage passes false while the turn runs: DSH shows a running turn's rows flat,
   * the group headers appear once the turn closes
   */
  grouped?: boolean;
  className?: string;
}

/** Previous to-do list of every to-do call, sub-calls included, in turn order */
function todoBaselines(parts: readonly AgentPart[]): Map<string, readonly TodoItem[] | null> {
  const out = new Map<string, readonly TodoItem[] | null>();
  let last: readonly TodoItem[] | null = null;
  const visit = (c: ToolCallData) => {
    if (isTodoCall(c)) {
      out.set(c.id, last);
      last = todosOf(c);
    }
    c.subCalls?.forEach(visit);
  };
  for (const p of parts) if (p.type === "tool") visit(p.call);
  return out;
}

function visibleInMode(p: AgentPart, mode: ActivityMode): boolean {
  if (mode === "zen") return p.type === "text" || p.type === "file" || (p.type === "notice" && p.kind === "error") || (p.type === "tool" && (p.call.status === "error" || p.call.status === "awaiting-approval"));
  if (mode === "hide-success") return !(p.type === "tool" && p.call.status === "success") && p.type !== "reasoning";
  return true;
}

type View = Segment | { type: "orchestra"; id: string; agentIds: string[] };

/** 这条消息派出的子 Agent 与派发调用的位置 (第一个派发调用; 没有调用就放在最后一段正文之前) */
function useDispatch(parts: readonly AgentPart[], messageId: string | undefined, tree: AgentTree) {
  return React.useMemo(() => {
    if (!messageId || !tree.order.length) return null;
    const callIds = parts.flatMap((p) => (p.type === "tool" ? [p.id] : []));
    const ids = dispatchedAgents(tree, messageId, callIds).map((n) => n.id);
    if (!ids.length) return null;
    const anchors = new Set(ids.map((id) => tree.nodes[id].callId).filter((c): c is string => !!c));
    return { ids, anchors };
  }, [parts, messageId, tree]);
}

export const AgentParts = React.memo(function AgentParts({ parts, streaming = false, mode: modeProp, nested, messageId, ownerAgentId, folded = false, grouped = true, className }: AgentPartsProps) {
  const ui = useAgentUI();
  const { agents } = useAgentSession();
  const mode = modeProp ?? ui.mode ?? "grouped";
  const planMode = ui.planCalls ?? "line";
  const baselines = React.useMemo(() => todoBaselines(parts), [parts]);
  const planIndex = usePlanIndex();
  const dispatch = useDispatch(parts, messageId, agents);
  const views = React.useMemo<View[]>(() => {
    // 别的子 Agent 的 part (带 agentId) 不在这里重复
    const own = agents.order.length ? parts.filter((p) => !p.agentId || p.agentId === ownerAgentId || !isSubAgent(agents, p.agentId)) : parts;
    const pinned = (p: AgentPart) => p.type === "tool" && (p.call.status === "awaiting-approval" || !!resolveToolView(p.call.name, ui.toolViews).pinned?.(p.call));
    // planCalls="hidden": 计划的后续更新不进对话 (完整计划在 PlanPanel), 只留每份计划第一次列出的那次调用
    const planHidden = (p: AgentPart) => {
      if (planMode !== "hidden" || p.type !== "tool" || !isTodoCall(p.call)) return false;
      return isRepeatPlanCall(planIndex, p.id);
    };
    const keep = (p: AgentPart) => !planHidden(p) && (folded ? p.type === "text" || p.type === "file" || pinned(p) || (p.type === "notice" && p.kind === "error") : true);
    const segment = (list: AgentPart[]): Segment[] => {
      const shown = (mode === "grouped" || mode === "flat" ? list : list.filter((p) => visibleInMode(p, mode) || pinned(p))).filter(keep);
      if (mode !== "grouped" || !grouped) return shown.map((part) => ({ type: "part", part }));
      return segmentParts(shown, pinned);
    };
    if (!dispatch) return segment(own);
    // 编排块放在第一个派发调用处, 派发调用本身由块代替
    let at = own.findIndex((p) => dispatch.anchors.has(p.id));
    const rest = own.filter((p) => !dispatch.anchors.has(p.id));
    if (at < 0) {
      const lastText = rest.map((p) => p.type).lastIndexOf("text");
      at = lastText < 0 ? rest.length : lastText;
    } else {
      at = own.slice(0, at).filter((p) => !dispatch.anchors.has(p.id)).length;
    }
    return [...segment(rest.slice(0, at)), { type: "orchestra", id: `orch:${messageId}`, agentIds: dispatch.ids }, ...segment(rest.slice(at))];
  }, [parts, mode, ui.toolViews, agents, ownerAgentId, folded, dispatch, messageId, planMode, planIndex, grouped]);
  const last = views.length - 1;
  return (
    <TodoBaselineContext.Provider value={baselines}>
      <div data-slot="agent-parts" className={cn("hx-parts", nested && "[&>*+*]:!mt-0.5", className)}>
        {views.map((s, i) => {
          if (s.type === "orchestra") return <AgentOrchestraBlock key={s.id} agentIds={s.agentIds} rootId={ownerAgentId} />;
          if (s.type === "part") return <PartView key={s.part.id} part={s.part} />;
          return <ActivityGroup key={s.id} parts={s.parts} streaming={streaming && i === last} />;
        })}
      </div>
    </TodoBaselineContext.Provider>
  );
});
