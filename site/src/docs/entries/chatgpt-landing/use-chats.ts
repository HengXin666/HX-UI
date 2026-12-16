"use client";
// Chats, threads and a simulated token stream for the ChatGPT page
import * as React from "react";
import type { AgentMessage } from "@/agent";
import { HISTORY, SEED, nextId, replyFor, textMessage, type Chat } from "./data";

const TICK_MS = 40;
const THINK_MS = 900;

/** Streams text in 2 to 6 character steps, the way a token stream lands */
function chunks(text: string) {
  const out: string[] = [];
  for (let i = 0; i < text.length; ) {
    const n = 2 + Math.floor(Math.random() * 5);
    out.push(text.slice(i, i + n));
    i += n;
  }
  return out;
}

export function useChats() {
  const [chats, setChats] = React.useState<Chat[]>(HISTORY);
  const [threads, setThreads] = React.useState<Record<string, AgentMessage[]>>(SEED);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const timer = React.useRef<number | undefined>(undefined);
  const stream = React.useRef<{ chat: string; msg: string } | null>(null);

  React.useEffect(() => () => window.clearInterval(timer.current), []);

  const patch = (chat: string, msg: string, f: (m: AgentMessage) => AgentMessage) =>
    setThreads((t) => ({ ...t, [chat]: (t[chat] ?? []).map((m) => (m.id === msg ? f(m) : m)) }));

  const finish = (status: AgentMessage["status"]) => {
    window.clearInterval(timer.current);
    const s = stream.current;
    stream.current = null;
    setBusy(false);
    if (s) patch(s.chat, s.msg, (m) => ({ ...m, status, endedAt: Date.now(), parts: m.parts.map((p) => (p.type === "text" ? { ...p, streaming: false } : p)) }));
  };

  const respond = (chat: string, prompt: string) => {
    const a: AgentMessage = { id: nextId("assistant"), role: "assistant", status: "streaming", startedAt: Date.now(), parts: [] };
    setThreads((t) => ({ ...t, [chat]: [...(t[chat] ?? []), a] }));
    stream.current = { chat, msg: a.id };
    setBusy(true);
    const steps = chunks(replyFor(prompt));
    const textId = nextId("t");
    let i = 0;
    window.clearInterval(timer.current);
    window.setTimeout(() => {
      if (stream.current?.msg !== a.id) return;
      timer.current = window.setInterval(() => {
        if (i >= steps.length) return finish("done");
        const piece = steps[i++];
        patch(chat, a.id, (m) => {
          const prev = m.parts[0]?.type === "text" ? m.parts[0].text : "";
          return { ...m, parts: [{ type: "text", id: textId, text: prev + piece, streaming: true }] };
        });
      }, TICK_MS);
    }, THINK_MS);
  };

  const send = (text: string, temporary: boolean, files: File[] = []) => {
    let chat = activeId;
    if (!chat) {
      chat = nextId("c");
      const name = text || files[0]?.name || "新聊天";
      const title = name.length > 14 ? `${name.slice(0, 14)}…` : name;
      if (!temporary) setChats((c) => [{ id: chat!, title, group: "今天" }, ...c]);
      setActiveId(chat);
    }
    const msg = textMessage("user", text);
    if (files.length) msg.parts = [...files.map((f) => ({ type: "file" as const, id: nextId("f"), name: f.name, mediaType: f.type, size: f.size, url: URL.createObjectURL(f) })), ...msg.parts.filter((p) => p.type !== "text" || p.text)];
    setThreads((t) => ({ ...t, [chat!]: [...(t[chat!] ?? []), msg] }));
    respond(chat, text || files.map((f) => f.name).join(", "));
  };

  /** Regenerate: drop the assistant reply and stream a new one for the same prompt */
  const regenerate = (msgId: string) => {
    if (!activeId || busy) return;
    const list = threads[activeId] ?? [];
    const idx = list.findIndex((m) => m.id === msgId);
    const prompt = [...list.slice(0, idx)].reverse().find((m) => m.role === "user");
    setThreads((t) => ({ ...t, [activeId]: list.slice(0, idx) }));
    respond(activeId, prompt?.parts[0]?.type === "text" ? prompt.parts[0].text : "");
  };

  /** Edit: replace the user message, cut everything after it and answer again */
  const edit = (msgId: string, text: string) => {
    if (!activeId) return;
    const list = threads[activeId] ?? [];
    const idx = list.findIndex((m) => m.id === msgId);
    setThreads((t) => ({ ...t, [activeId]: [...list.slice(0, idx), textMessage("user", text)] }));
    respond(activeId, text);
  };

  /** Branch: copy the thread up to this message into a new chat */
  const branch = (msgId: string) => {
    if (!activeId) return;
    const list = threads[activeId] ?? [];
    const idx = list.findIndex((m) => m.id === msgId);
    const id = nextId("c");
    const title = `分支 · ${chats.find((c) => c.id === activeId)?.title ?? "新聊天"}`;
    setChats((c) => [{ id, title, group: "今天" }, ...c]);
    setThreads((t) => ({ ...t, [id]: list.slice(0, idx + 1) }));
    setActiveId(id);
  };

  const rename = (id: string, title: string) => setChats((c) => c.map((x) => (x.id === id ? { ...x, title } : x)));
  const remove = (id: string) => {
    setChats((c) => c.filter((x) => x.id !== id));
    if (activeId === id) setActiveId(null);
  };
  const moveTo = (id: string, project: string) => setChats((c) => c.map((x) => (x.id === id ? { ...x, project } : x)));

  return { chats, threads, activeId, setActiveId, busy, send, stop: () => finish("stopped"), regenerate, edit, branch, rename, remove, moveTo };
}

export type ChatsState = ReturnType<typeof useChats>;
