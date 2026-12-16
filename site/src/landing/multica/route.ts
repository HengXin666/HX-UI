// Derived from Multica v0.16.0 (Multica License, see ./LICENSE): maps Multica urls and overlay names to captured states
import type { Pack } from "./types";

export const PREFIX = "#/landing/multica";
export const HOME = "issues";

const splitView = (rest: string): [string, string | null] => {
  const [path, query = ""] = rest.split("?");
  const q = new URLSearchParams(query);
  const view = q.get("view");
  q.delete("view");
  const qs = q.toString();
  return [qs ? `${path}?${qs}` : path, view];
};

/** The state a Multica url (with an optional view=<overlay> query) shows */
export function stateOf(pack: Pack, rest: string): string {
  const [url, view] = splitView(rest || "/");
  if (view && pack.states[view]) return view;
  if (pack.urls[url]) return pack.urls[url];
  const path = url.split("?")[0].replace(/\/+$/, "");
  if (pack.urls[path]) return pack.urls[path];
  // a sibling under the same section, then the section itself
  const parts = path.split("/").filter(Boolean);
  for (let n = parts.length - 1; n > 0; n--) {
    const hit = pack.urls[`/${parts.slice(0, n).join("/")}`];
    if (hit) return hit;
  }
  return pack.states[HOME] ? HOME : Object.keys(pack.states)[0];
}

/** The base screen an overlay opens over */
export function baseOf(pack: Pack, name: string): string {
  let n = name;
  for (let i = 0; i < 8 && pack.states[n]?.parent; i++) n = pack.states[n].parent!;
  return n;
}

/** The hash that shows a state */
export function hashOf(pack: Pack, name: string): string {
  const base = pack.states[baseOf(pack, name)];
  if (!base) return PREFIX;
  if (base === pack.states[name]) return PREFIX + base.url;
  return PREFIX + base.url + (base.url.includes("?") ? "&" : "?") + `view=${encodeURIComponent(name)}`;
}
