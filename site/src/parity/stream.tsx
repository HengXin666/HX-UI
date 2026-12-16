/**
 * Streaming fixture for scripts/parity-stream.ts: the PARITY-A turn pushed through useAgentStream with the DSH fake-llm pacing.
 * ?theme=light|dark&width=<column px>&left=<column x>&auto=0 (wait for window.hxStart())
 */
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import "./parity.css";
import { AgentProvider, Conversation, MessageList, useAgentStream } from "@/agent";
import { DEMO_CWD } from "./turn-demo";
import { turnStream } from "./turn-stream";

const params = new URLSearchParams(window.location.search);
const width = Number(params.get("width") ?? 742.390625);
const left = Number(params.get("left") ?? 341.609375);
document.documentElement.classList.toggle("dark", params.get("theme") === "dark");
document.documentElement.dataset.parity = "dsh";

const noop = () => {};
const actions = { onOpenFile: noop, onInspect: noop };

function App() {
  const stream = useAgentStream();
  useEffect(() => {
    const timers: number[] = [];
    const start = () => {
      const t0 = Date.now();
      for (const { t, e } of turnStream(t0)) timers.push(window.setTimeout(() => stream.push(e), t));
    };
    (window as unknown as { hxStart: () => void }).hxStart = start;
    if (params.get("auto") !== "0") start();
    return () => timers.forEach(clearTimeout);
  }, [stream.push]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Conversation data-parity-subject followEnd={stream.messages.find((m) => m.role === "user")?.id ?? null} style={{ position: "absolute", left, top: 0, width, height: "100vh" }} contentClassName="max-w-none gap-0 px-0 pt-[92px] pb-40">
      <AgentProvider cwd={DEMO_CWD} actions={actions}>
        <MessageList messages={stream.messages} onFeedback={noop} onBranch={noop} />
      </AgentProvider>
    </Conversation>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
