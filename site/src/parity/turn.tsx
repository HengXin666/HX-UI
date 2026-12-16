/**
 * Parity fixture for scripts/parity-turn.ts: the PARITY-A turn of the DSH 0.3 baseline rendered by HX-UI's MessageList in a DSH-width column.
 * ?theme=light|dark&width=<column px>&left=<column x>; the runner clicks rows open and crops each element with the 6px pad of the DSH element shots.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import "./parity.css";
import { AgentProvider, MessageList } from "@/agent";
import { DEMO_CWD, DEMO_MESSAGES } from "./turn-demo";

const params = new URLSearchParams(window.location.search);
const width = Number(params.get("width") ?? 742.390625);
const left = Number(params.get("left") ?? 5.609375);
document.documentElement.classList.toggle("dark", params.get("theme") === "dark");
document.documentElement.dataset.parity = "dsh";

/** Finds a named element for the runner (see TurnTarget in turn-cases.ts); clicks go to its row button */
function resolve(name: string): { box: HTMLElement; row: HTMLElement } | null {
  const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
  const pair = (box: HTMLElement | undefined) => (box ? { box, row: box.querySelector<HTMLElement>(":scope > .hx-flow > .hx-flow-row, :scope > .hx-flow-row") ?? box } : null);
  const sub = /^p(\d+)s(\d+)$/.exec(name);
  if (sub) return pair(all("[data-program]")[Number(sub[1])]?.querySelectorAll<HTMLElement>(":scope > .hx-flow > .hx-flow-body > .hx-tree > [data-slot='tool-call']:not([data-tool='source'])")[Number(sub[2])]);
  const m = /^(g|ctx|r|p)(\d+)$/.exec(name);
  if (m) {
    const sel = { g: "[data-slot='process-group']", ctx: "[data-slot='context']", r: "[data-slot='reasoning']", p: "[data-program]" }[m[1] as "g" | "ctx" | "r" | "p"];
    const el = all(sel)[Number(m[2])];
    return m[1] === "p" ? pair(el) : el ? { box: el, row: el.querySelector<HTMLElement>(":scope > .hx-flow-row") ?? el } : null;
  }
  const one = { user: "[data-slot='user-message']", header: "[data-slot='turn-header']", changes: "[data-slot='changed-files']", actions: "[data-slot='turn-actions']" }[name];
  if (one) {
    const el = document.querySelector<HTMLElement>(one);
    return el ? { box: el, row: el } : null;
  }
  if (name === "md") {
    const el = all("[data-turn-gap='reply']").at(-1);
    return el ? { box: el, row: el } : null;
  }
  return null;
}
(window as unknown as { hxParity: unknown }).hxParity = { resolve };

const noop = () => {};
const actions = { onOpenFile: noop, onInspect: noop };

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div data-parity-subject style={{ position: "absolute", left, top: 92, width, paddingBottom: 320 }}>
      <AgentProvider cwd={DEMO_CWD} actions={actions}>
        <MessageList messages={DEMO_MESSAGES} onFeedback={noop} onBranch={noop} />
      </AgentProvider>
    </div>
  </StrictMode>,
);
