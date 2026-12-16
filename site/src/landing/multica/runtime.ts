// Derived from Multica v0.16.0 (Multica License, see ./LICENSE): replays the captured Multica screens inside an iframe and follows the hash
import type { Pack, Snapshot, Theme } from "./types";
import { PREFIX, hashOf, stateOf } from "./route";
import { bind } from "./interact";

const WIDTHS = [1440, 820, 390] as const;
export type Width = (typeof WIDTHS)[number];
/** Multica switches layout in JS at 768 (mobile) and 1024 (auto-collapsed panel), so each band has its own capture */
export const bandOf = (w: number): Width => (w >= 1024 ? 1440 : w >= 768 ? 820 : 390);

const base = () => new URL("landing/multica/", document.baseURI).href;
const packs = new Map<Width, Promise<Pack>>();
const load = (w: Width) => {
  if (!packs.has(w)) packs.set(w, fetch(`${base()}${w}.json`).then((r) => (r.ok ? (r.json() as Promise<Pack>) : Promise.reject(new Error(`${w}.json ${r.status}`)))));
  return packs.get(w)!;
};

const REF = /<mz-ref k="(\w+)"><\/mz-ref>/g;
function expander(pack: Pack) {
  const memo = new Map<string, string>();
  const ex = (k: string): string => {
    let s = memo.get(k);
    if (s === undefined) memo.set(k, (s = pack.dict[k].replace(REF, (_, j: string) => ex(j))));
    return s;
  };
  return (html: string) => html.replace(REF, (_, j: string) => ex(j)).replaceAll("__MZ__/", base());
}

export const nodeAt = (doc: Document, path: number[]): Element | null => {
  let el: Element | null = doc.body;
  for (const i of path) el = el?.children[i] ?? null;
  return el;
};

export interface Controller {
  pack: Pack;
  state: string;
  doc: Document;
  go(name: string, replace?: boolean): void;
  render(name: string): void;
  setTheme(t: Theme): void;
  dispose(): void;
}

export async function mount(frame: HTMLIFrameElement, theme: Theme, onTheme: (t: Theme) => void): Promise<Controller> {
  const win = frame.contentWindow!;
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><base href="${base()}"><link rel="stylesheet" href="${base()}multica.css"></head><body></body></html>`);
  doc.close();
  let band = bandOf(win.innerWidth || frame.clientWidth);
  let pack = await load(band);
  let expand = expander(pack);
  let current = "";
  let unbind = () => {};

  const ctl: Controller = {
    get pack() { return pack; },
    get state() { return current; },
    doc,
    go(name, replace) {
      const h = hashOf(pack, name);
      if (replace) history.replaceState(null, "", h);
      else if (location.hash !== h) history.pushState(null, "", h);
      ctl.render(name);
    },
    render(name) {
      const s: Snapshot | undefined = pack.states[name];
      if (!s) return;
      current = name;
      doc.documentElement.dataset.mzState = name;
      doc.body.className = s.bodyClass;
      doc.body.setAttribute("style", s.bodyStyle);
      doc.body.innerHTML = expand(s.html);
      for (const [to, e] of Object.entries(pack.edges[name] ?? {})) {
        const el = e.path && nodeAt(doc, e.path);
        if (el && pack.states[to]) el.setAttribute("data-mz-go", to);
      }
      win.requestAnimationFrame(() => {
        // an overlay opens with its first field focused, caret at the end, as Multica does
        const roots = s.parent ? [...doc.body.children].filter((n) => !n.hasAttribute("data-base-ui-inert")) : [];
        const field = roots.map((r) => r.querySelector<HTMLElement>("input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable=true]")).find(Boolean);
        if (field) {
          field.focus({ preventScroll: true });
          const f = field as HTMLInputElement;
          if (typeof f.setSelectionRange === "function") f.setSelectionRange(f.value.length, f.value.length);
        }
        for (const [p, top, left] of s.scroll) {
          const el = nodeAt(doc, p);
          if (el) { el.scrollTop = top; el.scrollLeft = left; }
        }
      });
      document.title = `${s.title || "Multica"}`;
    },
    setTheme(t) {
      const cls = pack.htmlClass.split(/\s+/).filter((c) => !/^(light|dark|theme-light|theme-dark)$/.test(c));
      doc.documentElement.className = [...cls, t, `theme-${t}`].join(" ");
      doc.documentElement.style.colorScheme = t;
      theme = t;
    },
    dispose() {
      unbind();
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
      win.removeEventListener("resize", onResize);
    },
  };

  const fromHash = () => (location.hash.startsWith(PREFIX) ? stateOf(pack, location.hash.slice(PREFIX.length)) : stateOf(pack, "/"));
  const onPop = () => { const n = fromHash(); if (n !== current) ctl.render(n); };
  const onResize = () => {
    const b = bandOf(win.innerWidth);
    if (b === band) return;
    band = b;
    void load(b).then((p) => {
      if (band !== b) return;
      const keep = current;
      pack = p;
      expand = expander(p);
      ctl.setTheme(theme);
      ctl.render(p.states[keep] ? keep : fromHash());
    });
  };
  window.addEventListener("popstate", onPop);
  window.addEventListener("hashchange", onPop);
  win.addEventListener("resize", onResize);
  ctl.setTheme(theme);
  ctl.render(fromHash());
  unbind = bind(ctl, onTheme);
  return ctl;
}
