/**
 * The PARITY-A turn as a timed AgentEvent script, paced like the DSH baseline's fake-llm.mjs: 600ms to first token,
 * reasoning 3 chars per 45ms, text 4 chars per 40ms (55ms for the final reply), tool arguments 24 chars per 12ms,
 * sub-calls running for their recorded durations
 */
import type { AgentEvent, AgentPart, ToolCallData } from "@/agent";
import { DEMO_MESSAGES, DEMO_PARTS } from "./turn-demo";

export interface TimedEvent {
  t: number;
  e: AgentEvent;
}

const M = "a1";
const chunks = (s: string, n: number) => Array.from(s.matchAll(new RegExp(`[\\s\\S]{1,${n}}`, "gu")), (m) => m[0]);
const span = (c: ToolCallData) => Math.max(0, (c.endedAt ?? 0) - (c.startedAt ?? 0));

/** Events with their offsets in ms from the send; at stamps are t0 plus the offset */
export function turnStream(t0: number): TimedEvent[] {
  const out: TimedEvent[] = [];
  let t = 0;
  const emit = (e: AgentEvent) => out.push({ t, e });
  const user = DEMO_MESSAGES[0].parts[0] as Extract<AgentPart, { type: "text" }>;
  emit({ type: "user-message", messageId: "u1", text: user.text, at: t0 });
  t += 300;
  emit({ type: "message-start", messageId: M, role: "assistant", model: "deepseek-v4.1-flash", at: t0 + t });
  let request = true;
  DEMO_PARTS.forEach((p, i) => {
    if (request && p.type !== "context") {
      t += 600;
      request = false;
    }
    if (p.type === "context") emit({ type: "context-injection", messageId: M, partId: p.id, label: p.label, text: p.text });
    if (p.type === "reasoning") {
      for (const d of chunks(p.text, 3)) {
        emit({ type: "reasoning-delta", messageId: M, partId: p.id, delta: d, at: t0 + t });
        t += 45;
      }
      emit({ type: "reasoning-end", messageId: M, partId: p.id, at: t0 + t });
    }
    if (p.type === "text") {
      const last = i === DEMO_PARTS.length - 1;
      for (const d of chunks(p.text, 4)) {
        emit({ type: "text-delta", messageId: M, partId: p.id, delta: d, at: t0 + t });
        t += last ? 55 : 40;
      }
      emit({ type: "text-end", messageId: M, partId: p.id });
    }
    if (p.type === "tool") {
      const c = p.call;
      emit({ type: "tool-start", messageId: M, callId: c.id, name: c.name, at: t0 + t });
      for (const d of chunks(JSON.stringify(c.args), 24)) {
        emit({ type: "tool-args-delta", messageId: M, callId: c.id, delta: d });
        t += 12;
      }
      emit({ type: "tool-args", messageId: M, callId: c.id, args: c.args ?? {} });
      t += 200;
      emit({ type: "tool-status", messageId: M, callId: c.id, status: "running", at: t0 + t });
      const start = t;
      const subs = (c.subCalls ?? []).map((s) => ({ s, from: (s.startedAt ?? 0) - (c.startedAt ?? 0), to: (s.startedAt ?? 0) - (c.startedAt ?? 0) + Math.max(150, span(s)) }));
      const marks = [...subs.flatMap(({ s, from, to }) => [{ at: from, s, done: false }, { at: to, s, done: true }])].sort((a, b) => a.at - b.at || Number(a.done) - Number(b.done));
      for (const m of marks) {
        t = start + m.at;
        const { s } = m;
        emit(
          m.done
            ? { type: "tool-sub-call", messageId: M, callId: c.id, subCallId: s.id, status: s.status, output: s.output, at: t0 + t }
            : { type: "tool-sub-call", messageId: M, callId: c.id, subCallId: s.id, name: s.name, args: s.args, status: "running", at: t0 + t },
        );
      }
      t = start + Math.max(span(c), ...subs.map((x) => x.to)) + 150;
      emit({ type: "tool-output-delta", messageId: M, callId: c.id, delta: c.output ?? "" });
      emit({ type: "tool-result", messageId: M, callId: c.id, status: "success", at: t0 + t });
      t += 400;
      request = true;
    }
  });
  t += 200;
  emit({ type: "message-end", messageId: M, status: "done", usage: DEMO_MESSAGES[1].usage, at: t0 + t });
  return out;
}
