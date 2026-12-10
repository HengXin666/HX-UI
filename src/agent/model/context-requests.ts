/**
 * 上下文趋势的数据层 (纯函数, 服务端安全): 每次请求一条记录 = 那一刻的构成 + 轮 / 步 + 耗时 + 步骤简报 (用户 / 输入 / 回复).
 * 照 dsh-context 的 timelineModel 与 brief: 按步看每次请求, 按轮看每轮最后一次请求; 总量看柱高, 增量看与上一根的差.
 */
import { CONTEXT_CATEGORIES, contextSeries, contextThread, type ContextCategory, type ContextOptions, type ContextSeriesCache, type ContextSnapshot } from "./context";
import { plainLine, toolText } from "./trajectory";
import type { AgentMessage, AgentPart } from "./types";

/** 步骤简报: 这次请求是谁的话引起的, 读进了什么, 模型回了什么 */
export interface RequestBrief {
  /** 这一轮的用户消息 */
  user?: string;
  /** 这次请求之前最近一次工具调用 (它的结果是这次请求读进来的) */
  input?: { name: string; text: string };
  /** 这次请求产出的第一段回复 / 思考 / 工具调用 */
  response?: { kind: "text" | "reasoning" | "tool"; name?: string; text: string };
}

export interface ContextRequest extends ContextSnapshot {
  /** 线程里的第几次请求, 1 起 */
  index: number;
  /** 第几轮 (每条用户消息开一轮), 1 起 */
  turn: number;
  /** 这一轮的第几步, 1 起 */
  step: number;
  /** 这一轮共几步 */
  steps: number;
  /** 这次请求用了多久: 到下一次请求 (或消息结束) 为止 */
  durationMs?: number;
  brief: RequestBrief;
}

export type RequestGranularity = "step" | "turn";
export type RequestMode = "total" | "delta";

const text = (s: string) => plainLine(s.replace(/-{3,}/g, " "), 160);

/** 一段部件里能当 "回复" 的第一项: 正文优先, 其次思考, 再次工具调用 */
function responseOf(parts: readonly AgentPart[]): RequestBrief["response"] {
  const body = parts.find((p): p is Extract<AgentPart, { type: "text" }> => p.type === "text" && p.text.trim() !== "");
  if (body) return { kind: "text", text: text(body.text) };
  const call = parts.find((p): p is Extract<AgentPart, { type: "tool" }> => p.type === "tool");
  const think = parts.find((p): p is Extract<AgentPart, { type: "reasoning" }> => p.type === "reasoning" && p.text.trim() !== "");
  if (call && !think) return { kind: "tool", name: call.call.name, text: toolText(call.call.args) };
  if (think) return { kind: "reasoning", text: text(think.text) };
  return undefined;
}

function lastCall(parts: readonly AgentPart[]): RequestBrief["input"] {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (p.type === "tool") return { name: p.call.name, text: toolText(p.call.args) };
  }
  return undefined;
}

/**
 * 线程里的每次请求 (按时间). 采样记着当时这条消息已有几个部件 (ContextSample.parts):
 * 之前的部件是这次请求读进来的, 到下一份采样之间的部件是这次请求产出的
 */
export function contextRequests(messages: readonly AgentMessage[], opts: ContextOptions = {}, cache?: ContextSeriesCache): ContextRequest[] {
  const thread = contextThread(messages, opts);
  const snaps = new Map(contextSeries(messages, opts, cache).map((s) => [`${s.messageId}@${s.at}@${s.tokens}@${s.cached}@${s.compacted}`, s]));
  const out: ContextRequest[] = [];
  let turn = 0;
  let user: string | undefined;
  let input: RequestBrief["input"];
  for (const m of thread) {
    if (m.role === "user") {
      turn++;
      const t = m.parts.find((p) => p.type === "text");
      user = t?.type === "text" ? text(t.text) : undefined;
      input = undefined;
      continue;
    }
    const samples = m.contextSamples ?? [];
    samples.forEach((s, i) => {
      const snap = snaps.get(`${m.id}@${s.at}@${s.tokens}@${s.cached}@${s.compacted}`);
      if (!snap) return;
      const next = samples[i + 1];
      const cut = s.parts ?? m.parts.length;
      const brief: RequestBrief = { user, input: lastCall(m.parts.slice(0, cut)) ?? input, response: responseOf(m.parts.slice(cut, next?.parts ?? m.parts.length)) };
      const end = next?.at ?? m.endedAt;
      out.push({ ...snap, index: 0, turn: Math.max(1, turn), step: 0, steps: 0, durationMs: end != null && end >= s.at ? end - s.at : undefined, brief });
    });
    input = lastCall(m.parts) ?? input;
  }
  out.sort((a, b) => a.at - b.at);
  const counts = new Map<number, number>();
  out.forEach((r, i) => {
    r.index = i + 1;
    r.step = (counts.get(r.turn) ?? 0) + 1;
    counts.set(r.turn, r.step);
  });
  for (const r of out) r.steps = counts.get(r.turn) ?? 1;
  return out;
}

/** 按轮看: 每轮一根 = 这一轮最后一次请求, 耗时是这一轮各步之和 */
export function requestsByTurn(requests: readonly ContextRequest[]): ContextRequest[] {
  const out: ContextRequest[] = [];
  for (const r of requests) {
    const last = out[out.length - 1];
    if (last && last.turn === r.turn) {
      const ms = last.durationMs != null && r.durationMs != null ? last.durationMs + r.durationMs : undefined;
      out[out.length - 1] = { ...r, brief: { ...r.brief, user: r.brief.user ?? last.brief.user }, durationMs: ms };
    } else out.push({ ...r });
  }
  return out;
}

/** 与上一根的差 (按类别, 可正可负); 没有上一根时全是 0 (同 dsh-context) */
export function requestDelta(cur: ContextSnapshot, prev: ContextSnapshot | undefined): Record<ContextCategory, number> {
  const d = { ...cur.byCategory };
  for (const c of CONTEXT_CATEGORIES) d[c] = prev ? cur.byCategory[c] - prev.byCategory[c] : 0;
  return d;
}
