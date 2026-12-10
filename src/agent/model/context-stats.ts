/**
 * 上下文页的统计 (纯函数, 服务端安全), 照 dsh-context 的 statsContext / statsTokens / statsTiming:
 * 轮 / 步 / 技能加载 / 回答, 输入输出与工具调用的分类计数, 命令执行, 上下文事件; 用量环; 耗时分布与条带.
 */
import { contextEvents, contextThread, type ContextOptions } from "./context";
import type { AgentMessage, AgentPart, ToolCallData } from "./types";
import { sumUsage } from "./usage";
import { COMMAND_KEYS, str } from "../tool/args";

export interface Tally {
  key: string;
  count: number;
}

/** 输入输出的五类: 用户消息, 读, 写, 搜索, 图片 (附件与看图) */
export type IoKind = "user" | "read" | "write" | "search" | "image";

export interface ContextStats {
  turns: number;
  /** 请求数 (上下文采样数) */
  steps: number;
  skillLoads: number;
  /** 有正文的助手回复段数 */
  answers: number;
  io: Record<IoKind, number>;
  tools: Tally[];
  commands: Tally[];
  events: { inject: number; compaction: number; large: number };
}

const IO_RE: [Exclude<IoKind, "user">, RegExp][] = [
  ["image", /image|screenshot|view_image/i],
  ["write", /write|edit|patch|replace|create_file|^create$|str_replace|notebook_edit/i],
  ["search", /grep|glob|search|find|^ls$|list_dir|list_files/i],
  ["read", /read|cat|view|open|fetch/i],
];

/** 工具名 -> 输入输出的一类; 命令, 子 Agent, 计划不算 */
export function ioKindOf(name: string): IoKind | undefined {
  if (/todo|plan|task|agent/i.test(name)) return undefined;
  for (const [k, re] of IO_RE) if (re.test(name)) return k;
  return undefined;
}

/** 跑命令的工具 (编辑工具的 command 参数是动作名, 不算) */
const SHELL_RE = /bash|shell|exec|terminal|command|^run|powershell|^sh$/i;

/** 命令的程序名: "npx vitest run" -> "vitest", "git diff" -> "git" */
export function commandName(call: Pick<ToolCallData, "name" | "args">): string | undefined {
  if (!SHELL_RE.test(call.name)) return undefined;
  const cmd = str(call.args, ...COMMAND_KEYS)?.trim();
  if (!cmd) return undefined;
  const words = cmd.split(/\s+/).filter((w) => !/^\w+=/.test(w) && w !== "sudo");
  const head = words[0] === "npx" || words[0] === "pnpm" || words[0] === "bunx" ? (words[1] === "run" || words[1] === "exec" ? words[2] : words[1]) : words[0];
  return head?.split("/").pop() || undefined;
}

const rank = (m: Map<string, number>): Tally[] => [...m].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

export function contextStats(messages: readonly AgentMessage[], opts: ContextOptions = {}): ContextStats {
  const thread = contextThread(messages, opts);
  const io: Record<IoKind, number> = { user: 0, read: 0, write: 0, search: 0, image: 0 };
  const tools = new Map<string, number>();
  const commands = new Map<string, number>();
  const skills = new Set<string>();
  let turns = 0;
  let steps = 0;
  let answers = 0;
  for (const m of thread) {
    steps += m.contextSamples?.length ?? 0;
    for (const s of m.context?.injected ?? []) if (s.kind === "skill") skills.add(s.id);
    if (m.role === "user") {
      turns++;
      io.user++;
      io.image += m.parts.filter((p) => p.type === "file" && p.mediaType?.startsWith("image/")).length;
      continue;
    }
    for (const p of m.parts) {
      if (p.type === "text" && p.text.trim() && m.role === "assistant") answers++;
      if (p.type !== "tool") continue;
      bump(tools, p.call.name);
      const cmd = commandName(p.call);
      if (cmd) bump(commands, cmd);
      else {
        const k = ioKindOf(p.call.name);
        if (k) io[k]++;
      }
    }
  }
  const events = { inject: 0, compaction: 0, large: 0 };
  for (const e of contextEvents(messages, opts)) {
    if (e.kind === "inject") events.inject++;
    else if (e.kind === "compaction") events.compaction++;
    else if (e.kind === "result") events.large++;
  }
  return { turns, steps, skillLoads: skills.size, answers, io, tools: rank(tools), commands: rank(commands), events };
}

/** 用量环的五段: 缓存命中, 未命中输入, 写入缓存, 输出正文, 思考 */
export type TokenSliceKey = "cached" | "input" | "write" | "output" | "reasoning";

export interface TokenStats {
  total: number;
  /** 命中率 0..1; 没有提示侧时为 null */
  hit: number | null;
  cost?: number;
  slices: { key: TokenSliceKey; tokens: number }[];
}

export function tokenStats(messages: readonly AgentMessage[], opts: ContextOptions = {}): TokenStats {
  const u = sumUsage(contextThread(messages, opts).filter((m) => m.role !== "user"));
  const input = u.inputTokens ?? 0;
  const cached = Math.min(u.cachedInputTokens ?? 0, input);
  const write = Math.min(u.cacheWriteTokens ?? 0, input - cached);
  const output = u.outputTokens ?? 0;
  const reasoning = Math.min(u.reasoningTokens ?? 0, output);
  return {
    total: input + output,
    hit: input ? cached / input : null,
    cost: u.cost,
    slices: [
      { key: "cached", tokens: cached },
      { key: "input", tokens: input - cached - write },
      { key: "write", tokens: write },
      { key: "output", tokens: output - reasoning },
      { key: "reasoning", tokens: reasoning },
    ],
  };
}

/** 耗时的四类: 等首 token, 思考, 工具运行, 写回答 (其余生成时间) */
export type TimingKey = "ttft" | "reasoning" | "tools" | "answer";

export interface TimingSpan {
  key: TimingKey;
  start: number;
  end: number;
}

export interface TimingStats {
  /** 各条消息从开始到结束之和 */
  activeMs: number;
  slices: { key: TimingKey; ms: number; count: number }[];
  /** 条带: 按时间铺开的各段 (同一刻只算优先级最高的一类: 工具 > 思考 > 首 token > 回答) */
  strip: TimingSpan[];
  start: number;
  end: number;
  /** 输出 token / 生成时长 */
  tps: number | null;
}

/** 生成时长短于这个不算速率 (同 messageTiming) */
const MIN_DECODE_MS = 200;

const PRIORITY: TimingKey[] = ["tools", "reasoning", "ttft"];

/** 一段区间里按优先级切出各段, 剩下的空隙算 "回答" */
function paint(start: number, end: number, spans: TimingSpan[]): TimingSpan[] {
  const cuts = new Set([start, end]);
  for (const s of spans) {
    cuts.add(Math.min(end, Math.max(start, s.start)));
    cuts.add(Math.min(end, Math.max(start, s.end)));
  }
  const xs = [...cuts].sort((a, b) => a - b);
  const out: TimingSpan[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i];
    const b = xs[i + 1];
    if (b <= a) continue;
    const mid = (a + b) / 2;
    const key = PRIORITY.find((k) => spans.some((s) => s.key === k && s.start <= mid && s.end >= mid)) ?? "answer";
    const last = out[out.length - 1];
    if (last && last.key === key && last.end === a) last.end = b;
    else out.push({ key, start: a, end: b });
  }
  return out;
}

function partSpans(parts: readonly AgentPart[], out: TimingSpan[], counts: Record<TimingKey, number>) {
  for (const p of parts) {
    if (p.type === "reasoning" && p.startedAt != null && p.endedAt != null) {
      out.push({ key: "reasoning", start: p.startedAt, end: p.endedAt });
      counts.reasoning++;
    } else if (p.type === "tool" && p.call.startedAt != null && p.call.endedAt != null) {
      out.push({ key: "tools", start: p.call.startedAt, end: p.call.endedAt });
      counts.tools++;
    } else if (p.type === "text" && p.text.trim()) counts.answer++;
  }
}

export function timingStats(messages: readonly AgentMessage[], opts: ContextOptions = {}): TimingStats {
  const strip: TimingSpan[] = [];
  const counts: Record<TimingKey, number> = { ttft: 0, reasoning: 0, tools: 0, answer: 0 };
  let activeMs = 0;
  let output = 0;
  let decodeMs = 0;
  for (const m of contextThread(messages, opts)) {
    if (m.role === "user" || m.startedAt == null) continue;
    const meter = m.meter;
    const spans: TimingSpan[] = [];
    if (meter?.firstTokenAt != null) {
      spans.push({ key: "ttft", start: m.startedAt, end: meter.firstTokenAt });
      counts.ttft++;
    }
    partSpans(m.parts, spans, counts);
    const end = m.endedAt ?? spans.reduce((a, s) => Math.max(a, s.end), meter?.lastTokenAt ?? m.startedAt);
    if (end <= m.startedAt) continue;
    strip.push(...paint(m.startedAt, end, spans));
    activeMs += end - m.startedAt;
    const out = m.usage?.outputTokens ?? meter?.streamedTokens ?? 0;
    if (out && meter?.firstTokenAt != null && meter.lastTokenAt != null && meter.lastTokenAt - meter.firstTokenAt >= MIN_DECODE_MS) {
      output += out;
      decodeMs += meter.lastTokenAt - meter.firstTokenAt;
    }
  }
  const ms: Record<TimingKey, number> = { ttft: 0, reasoning: 0, tools: 0, answer: 0 };
  for (const s of strip) ms[s.key] += s.end - s.start;
  const keys: TimingKey[] = ["ttft", "reasoning", "tools", "answer"];
  return {
    activeMs,
    slices: keys.map((key) => ({ key, ms: ms[key], count: counts[key] })),
    strip,
    start: strip[0]?.start ?? 0,
    end: strip.reduce((a, s) => Math.max(a, s.end), 0),
    tps: decodeMs > 0 ? (output * 1000) / decodeMs : null,
  };
}
