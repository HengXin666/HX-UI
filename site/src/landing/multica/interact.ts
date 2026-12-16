// Derived from Multica v0.16.0 (Multica License, see ./LICENSE): the interactions of the replayed screens
// Links and recorded edges move between states; Escape, a click outside or a picked option closes an overlay
import type { Theme } from "./types";
import type { Controller } from "./runtime";
import { baseOf, stateOf } from "./route";
import { bindBoard } from "./dnd";

const TYPING = "input, textarea, select, [contenteditable=''], [contenteditable='true']";
const PICK = "[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option]";
/** Multica's global shortcuts and launcher buttons, opened over the issues board when the current screen has no capture of its own */
const GLOBAL_KEYS: [string, string][] = [["c", "create-issue-agent"], ["Control+k", "command-palette"], ["Shift+?", "shortcuts"]];
const LAUNCHERS: Record<string, string> = { 新建任务: "create-issue-agent", "搜索...": "command-palette" };
const THEMES: Record<string, Theme | "system"> = { 浅色: "light", 深色: "dark", 跟随系统: "system" };

/** Playwright key combos as recorded by the walk, matched against a keydown */
function matches(combo: string, e: KeyboardEvent): boolean {
  const parts = combo.split("+");
  const key = parts.pop()!;
  const mod = (m: string) => parts.includes(m);
  if (key.length === 1 && key === "?") return e.key === "?";
  const ctrl = mod("Control") || mod("Meta");
  if (ctrl !== (e.ctrlKey || e.metaKey) || mod("Alt") !== e.altKey) return false;
  return e.key.toLowerCase() === key.toLowerCase();
}

const isOverlay = (c: Controller) => !!c.pack.states[c.state]?.parent;
const CONTROL = "button, a, [role=tab], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=radio], [role=option]";
const labelOf = (el: Element) => (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);

/** A control without its own edge: the edge of the same-named control on this screen's parent, siblings or base */
function byLabel(c: Controller, el: Element): string | null {
  const label = labelOf(el);
  if (!label) return null;
  const { states, edges } = c.pack;
  const cur = states[c.state];
  const base = baseOf(c.pack, c.state);
  const near = (from: string) => from === c.state || from === cur?.parent || from === base || (!!cur?.parent && states[from]?.parent === cur.parent);
  for (const [from, es] of Object.entries(edges)) {
    if (!near(from)) continue;
    for (const [to, e] of Object.entries(es)) if (e.label === label && to !== c.state && states[to]) return to;
  }
  return null;
}

/** The popups of an overlay state: Base UI marks everything else inert */
function inPopup(doc: Document, el: Element): boolean {
  const roots = [...doc.body.children].filter((n) => !n.hasAttribute("data-base-ui-inert"));
  return roots.some((r) => r.contains(el));
}

export function bind(c: Controller, onTheme: (t: Theme) => void): () => void {
  const { doc } = c;
  const win = doc.defaultView!;
  const close = () => {
    const s = c.pack.states[c.state];
    const esc = Object.entries(c.pack.edges[c.state] ?? {}).find(([, e]) => e.key === "Escape");
    if (esc) c.go(esc[0]);
    else if (s?.parent) c.go(s.parent);
  };

  const onClick = (e: MouseEvent) => {
    const t = e.target as Element | null;
    if (!t || e.defaultPrevented) return;
    const go = t.closest("[data-mz-go]");
    if (go) { e.preventDefault(); c.go(go.getAttribute("data-mz-go")!); return; }
    const ctrl = t.closest(CONTROL);
    const via = ctrl && !ctrl.matches("a[href]") ? byLabel(c, ctrl) : null;
    if (via) { e.preventDefault(); c.go(via); return; }
    const launcher = t.closest("button[aria-label]")?.getAttribute("aria-label");
    if (launcher && LAUNCHERS[launcher] && !isOverlay(c) && c.pack.states[LAUNCHERS[launcher]]) { e.preventDefault(); c.go(LAUNCHERS[launcher]); return; }
    const a = t.closest("a[href]") as HTMLAnchorElement | null;
    if (a) {
      const href = a.getAttribute("href")!;
      e.preventDefault();
      if (/^(https?:|mailto:)/.test(href)) { window.open(href, "_blank", "noopener"); return; }
      if (href.startsWith("/")) c.go(stateOf(c.pack, href));
      return;
    }
    const label = t.closest("button, [role=radio], [role=tab], label")?.textContent?.trim() ?? "";
    if (c.state.startsWith("settings-appearance") && THEMES[label]) {
      const v = THEMES[label];
      onTheme(v === "system" ? (win.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : v);
      return;
    }
    const sw = t.closest("[role=switch], [role=checkbox]");
    if (sw) {
      const on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(on));
      for (const el of [sw, ...sw.querySelectorAll("[data-state]")]) {
        el.setAttribute("data-state", on ? "checked" : "unchecked");
        el.toggleAttribute("data-checked", on);
        el.toggleAttribute("data-unchecked", !on);
      }
      return;
    }
    if (!isOverlay(c)) return;
    if (!inPopup(doc, t) || t.closest("[data-slot$=overlay], [data-slot$=backdrop]")) { close(); return; }
    if (t.closest(PICK)) close();
  };

  const onKey = (e: KeyboardEvent) => {
    const typing = !!(e.target as Element | null)?.closest?.(TYPING);
    if (e.key === "Escape") { if (isOverlay(c)) { e.preventDefault(); close(); } return; }
    for (const [to, edge] of Object.entries(c.pack.edges[c.state] ?? {})) {
      if (!edge.key || edge.key === "Escape" || !matches(edge.key, e)) continue;
      if (typing && !(e.ctrlKey || e.metaKey)) continue;
      e.preventDefault();
      c.go(to);
      return;
    }
    if (typing || isOverlay(c)) return;
    const g = GLOBAL_KEYS.find(([k]) => matches(k, e));
    if (g && c.pack.states[g[1]]) { e.preventDefault(); c.go(g[1]); }
  };

  const onInput = (e: Event) => {
    const v = (e.target as HTMLInputElement).value;
    for (const [to, edge] of Object.entries(c.pack.edges[c.state] ?? {})) if (edge.text !== undefined && edge.text === v) { c.go(to); return; }
    const back = c.pack.edges[c.pack.states[c.state]?.parent ?? ""]?.[c.state];
    if (back?.text !== undefined && v === "" && c.pack.states[c.state]?.parent) c.go(c.pack.states[c.state].parent!);
  };

  doc.addEventListener("click", onClick);
  doc.addEventListener("keydown", onKey);
  doc.addEventListener("input", onInput);
  const unboard = bindBoard(doc);
  win.focus();
  return () => {
    doc.removeEventListener("click", onClick);
    doc.removeEventListener("keydown", onKey);
    doc.removeEventListener("input", onInput);
    unboard();
  };
}
