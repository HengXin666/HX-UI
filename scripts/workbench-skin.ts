/**
 * Workbench token lever: renders the token blocks of src/styles/workbench.css from the map and proves them in Chromium
 * Workbench is a component family (@hx/ui/workbench), not a site skin: its tokens apply inside [data-workbench] (WorkbenchShell sets it on its root) and nowhere else
 *   node scripts/workbench-skin.ts write    rewrite the generated region of workbench.css
 *   node scripts/workbench-skin.ts [check]  prove it, exit 1 on any mismatch
 * check: the generated region equals the map; every mapped value equals the measured baseline value when the capture is present (WB_BASELINE, default .tmp-check/parity/multica);
 * every rule is scoped to [data-workbench] except the :root defaults, which set --wb-* roles only;
 * headless Chromium loads theme.css and diffs each token's computed value against the measured value, light and dark, with [data-workbench] on <html>, on a nested container, next to data-theme="ink" and inside the quiet skin;
 * outside [data-workbench] the default and quiet skins compute the same values for every pre-existing token with workbench.css removed, and every --wb-* role has a default there
 * Chromium: playwright-core from the repo or PLAYWRIGHT_CORE (module dir), browser from CHROME or playwright's own install
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { WB_TOKENS, type WbKind, type WbToken } from "../site/src/docs/entries/workbench-skin/tokens.ts";
import { DSH_TOKENS } from "../site/src/docs/entries/dsh-skin/tokens.ts";

type Mode = "light" | "dark";
type Vars = Record<string, string>;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CSS = join(ROOT, "src/styles/workbench.css");
const START = "/* workbench:tokens:start */";
const END = "/* workbench:tokens:end */";
const SKIN = `[data-workbench]`;
// repeated so a [data-workbench] on <html> outranks the :root, .dark and data-theme blocks that theme.css declares after this file
const LIGHT = `${SKIN}${SKIN}`;
const DARK = [`.dark${LIGHT}`, `.dark ${LIGHT}`, `${LIGHT} .dark`];
const PROBE: Record<WbKind, string> = {
  color: "color",
  shadow: "box-shadow",
  length: "width",
  tracking: "letter-spacing",
  duration: "transition-duration",
  easing: "transition-timing-function",
  font: "font-family",
  integer: "z-index",
};

const value = (t: WbToken, mode: Mode) => (mode === "dark" ? (t.dark ?? t.light) : t.light);
const block = (selector: string, mode: Mode) => `${selector} {\n${WB_TOKENS.map((t) => `  ${t.hx}: ${value(t, mode)};`).join("\n")}\n}`;
const render = () => `${START}\n${block(LIGHT, "light")}\n${block(DARK.join(",\n"), "dark")}\n${END}`;
/** Tokens HX-UI has outside the workbench: the default and quiet skins must compute them unchanged */
const GUARDED = [...new Set([...WB_TOKENS.filter((t) => !t.hx.startsWith("--wb-")), ...DSH_TOKENS].map((t) => t.hx))];
const kindOf = (hx: string) => WB_TOKENS.find((t) => t.hx === hx)?.kind ?? DSH_TOKENS.find((t) => t.hx === hx)!.kind;

function region(css: string): string {
  const a = css.indexOf(START), b = css.indexOf(END);
  if (a < 0 || b < a) throw new Error(`workbench.css has no ${START} ... ${END} region`);
  return css.slice(a, b + END.length);
}

function write() {
  const css = readFileSync(CSS, "utf8");
  writeFileSync(CSS, css.replace(region(css), render()));
  console.log(`[workbench-skin] wrote ${WB_TOKENS.length} tokens into src/styles/workbench.css`);
}

/** The measured capture, when this checkout has it (gitignored, so CI checks against the map alone) */
function baseline(): Record<Mode, Vars> | null {
  const dirs = [process.env.WB_BASELINE, join(ROOT, ".tmp-check/parity/multica"), join(ROOT, "../../parity/multica")].filter(Boolean) as string[];
  const dir = dirs.find((d) => existsSync(join(d, "tokens-light.json")));
  if (!dir) return null;
  const read = (m: Mode) => JSON.parse(readFileSync(join(dir, `tokens-${m}.json`), "utf8")).computed as Vars;
  console.log(`[workbench-skin] measured capture: ${dir}`);
  return { light: read("light"), dark: read("dark") };
}

function staticChecks(base: Record<Mode, Vars> | null): string[] {
  const errors: string[] = [];
  const css = readFileSync(CSS, "utf8");
  if (region(css) !== render()) errors.push("workbench.css token region is stale: run `npm run check:workbench -- write`");
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@theme inline\s*\{[^{}]*\}/g, "");
  for (const m of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sels = m[1].replace(/@layer\s+\w+\s*\{?/g, "").split(/,(?![^()]*\))/).map((s) => s.trim()).filter(Boolean);
    for (const sel of sels) {
      if (sel === ":root") {
        for (const d of m[2].matchAll(/(--[\w-]+)\s*:/g)) if (!d[1].startsWith("--wb-")) errors.push(`:root default sets ${d[1]}: only --wb-* roles may have defaults`);
      } else if (!sel.includes(SKIN)) errors.push(`workbench.css selector not scoped to the skin: ${sel}`);
    }
  }
  const defaults = new Set([...css.matchAll(/^\s*(--wb-[\w-]+)\s*:/gm)].map((m) => m[1]));
  const seen = new Set<string>();
  for (const t of WB_TOKENS) {
    if (seen.has(t.hx)) errors.push(`${t.hx} is mapped twice`);
    seen.add(t.hx);
    if (t.hx.startsWith("--wb-") && !defaults.has(t.hx)) errors.push(`${t.hx} has no :root default`);
    if (!base || !t.src.startsWith("--")) continue;
    for (const mode of ["light", "dark"] as const)
      if (base[mode][t.src] !== value(t, mode)) errors.push(`${t.hx} (${mode}): map has ${value(t, mode)}, measured ${t.src} is ${base[mode][t.src]}`);
  }
  return errors;
}

const MIME: Record<string, string> = { ".css": "text/css", ".html": "text/html" };

/** Serves the repo over http so the page can edit its own stylesheets (file:// sheets are opaque origins) */
function serve(): Promise<{ url: string; close: () => void }> {
  const page = `<!doctype html><html><head><link rel="stylesheet" href="/src/styles/theme.css"></head><body><div id="nest"><code>x</code></div><code id="code">x</code></body></html>`;
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (path === "/") return res.writeHead(200, { "content-type": MIME[".html"] }).end(page);
    const file = join(ROOT, path);
    if (!file.startsWith(ROOT) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "text/plain" }).end(readFileSync(file));
  });
  return new Promise((ok) =>
    server.listen(0, "127.0.0.1", () => {
      const a = server.address();
      ok({ url: `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}/`, close: () => server.close() });
    }),
  );
}

function playwright() {
  const from = process.env.PLAYWRIGHT_CORE ? join(process.env.PLAYWRIGHT_CORE, "..") + "/" : join(ROOT, "package.json");
  try {
    return createRequire(from)("playwright-core") as { chromium: { launch(o: object): Promise<Browser> } };
  } catch {
    throw new Error("playwright-core not found: npm i --no-save playwright-core, or set PLAYWRIGHT_CORE to its module directory");
  }
}

// The part of playwright-core this script uses, so the repo needs no dependency on it
interface Browser {
  newPage(): Promise<{ goto(u: string, o: object): Promise<unknown>; evaluate<A, R>(f: (a: A) => R, a: A): Promise<R> }>;
  close(): Promise<void>;
}
interface Setup { name: string; html: Vars; nest?: Vars }
interface Probe { hx: string; kind: WbKind; expect?: string }

/** Runs in the page: sets attributes, then normalizes each token's computed value and its expected value through the same probe property */
function measure(arg: { setup: Setup; probes: Probe[]; target: "html" | "nest"; props: Record<string, string> }) {
  const html = document.documentElement, nest = document.getElementById("nest")!;
  for (const el of [html, nest]) for (const a of ["class", "data-skin", "data-theme", "data-workbench"]) el.removeAttribute(a);
  for (const [k, v] of Object.entries(arg.setup.html)) html.setAttribute(k, v);
  for (const [k, v] of Object.entries(arg.setup.nest ?? {})) nest.setAttribute(k, v);
  const host = arg.target === "html" ? document.body : nest;
  const norm = (prop: string, raw: string) => {
    const p = document.createElement("i");
    p.style.cssText = "position:absolute;display:block";
    p.style.setProperty(prop, raw);
    host.append(p);
    const out = raw === "" ? "" : getComputedStyle(p).getPropertyValue(prop);
    p.remove();
    return out;
  };
  const cs = getComputedStyle(arg.target === "html" ? html : nest);
  const out: Record<string, { raw: string; got: string; want?: string }> = {};
  for (const p of arg.probes) {
    const raw = cs.getPropertyValue(p.hx).trim();
    const prop = arg.props[p.kind];
    out[p.hx] = { raw, got: norm(prop, raw), want: p.expect === undefined ? undefined : norm(prop, p.expect) };
  }
  const code = arg.target === "html" ? document.getElementById("code")! : nest.querySelector("code")!;
  out["font(body)"] = { raw: "", got: getComputedStyle(arg.target === "html" ? document.body : nest).fontFamily };
  out["font(code)"] = { raw: "", got: getComputedStyle(code).fontFamily };
  return out;
}

/** Runs in the page: drops the @import of workbench.css from theme.css, returns how many it dropped */
function dropSkin() {
  let dropped = 0;
  for (const sheet of Array.from(document.styleSheets))
    Array.from(sheet.cssRules).forEach((r, i) => {
      if (r instanceof CSSImportRule && r.href.endsWith("workbench.css")) sheet.deleteRule(i - dropped++);
    });
  return dropped;
}

async function browserChecks(base: Record<Mode, Vars> | null): Promise<{ errors: string[]; counts: Record<Mode, number> }> {
  const browser = await playwright().chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const srv = await serve();
  const errors: string[] = [];
  const counts: Record<Mode, number> = { light: 0, dark: 0 };
  try {
    const page = await browser.newPage();
    await page.goto(srv.url, { waitUntil: "load" });
    const want = (t: WbToken, mode: Mode) => (base && t.src.startsWith("--") ? base[mode][t.src] : value(t, mode));
    const stack = (hx: string, mode: Mode) => value(WB_TOKENS.find((x) => x.hx === hx)!, mode);
    for (const mode of ["light", "dark"] as const) {
      const cls = mode === "dark" ? { class: "dark" } : {};
      const setups: [Setup, "html" | "nest"][] = [
        [{ name: "html", html: { ...cls, "data-workbench": "", "data-theme": "indigo" } }, "html"],
        [{ name: "container", html: { ...cls, "data-theme": "indigo" }, nest: { "data-workbench": "" } }, "nest"],
        [{ name: "ink", html: { ...cls, "data-workbench": "", "data-theme": "ink" } }, "html"],
        [{ name: "quiet", html: { ...cls, "data-skin": "quiet", "data-theme": "indigo" }, nest: { "data-workbench": "" } }, "nest"],
      ];
      for (const [setup, target] of setups) {
        const probes = WB_TOKENS.map((t) => ({ hx: t.hx, kind: t.kind, expect: want(t, mode) }));
        const got = await page.evaluate(measure, { setup, probes, target, props: PROBE });
        for (const p of probes) {
          const r = got[p.hx];
          if (r.got === "" || r.got !== r.want) errors.push(`${setup.name}/${mode} ${p.hx}: got ${JSON.stringify(r.raw)} -> ${r.got}, want ${r.want}`);
          else if (setup.name === "html") counts[mode]++;
        }
        for (const [k, t] of [["font(body)", "--font-sans"], ["font(code)", "--font-mono"]] as const) {
          const norm = await page.evaluate(([v]) => {
            const p = document.createElement("i");
            p.style.fontFamily = v;
            return p.style.fontFamily;
          }, [stack(t, mode)]);
          if (got[k].got !== norm) errors.push(`${setup.name}/${mode} ${k}: got ${got[k].got}, want ${norm}`);
        }
      }
    }
    // outside [data-workbench] the default and quiet skins must not move: measure, drop workbench.css, measure again
    const guard = GUARDED.map((hx) => ({ hx, kind: kindOf(hx) }));
    const roles = WB_TOKENS.filter((t) => t.hx.startsWith("--wb-")).map((t) => ({ hx: t.hx, kind: t.kind }));
    const skins: [string, Vars][] = [["default", {}], ["quiet", { "data-skin": "quiet" }]];
    const snap = async (probes: Probe[]) => {
      const out: Record<string, Record<string, { got: string }>> = {};
      for (const [name, attrs] of skins)
        for (const mode of ["light", "dark"] as const)
          out[`${name}/${mode}`] = await page.evaluate(measure, {
            setup: { name, html: { ...(mode === "dark" ? { class: "dark" } : {}), "data-theme": "indigo", ...attrs } },
            probes,
            target: "html",
            props: PROBE,
          });
      return out;
    };
    for (const [k, v] of Object.entries(await snap(roles))) for (const [hx, r] of Object.entries(v)) if (!hx.startsWith("font(") && r.got === "") errors.push(`${k} ${hx} has no default value`);
    const before = await snap(guard);
    if ((await page.evaluate(dropSkin, undefined)) !== 1) errors.push("theme.css should import workbench.css exactly once");
    const after = await snap(guard);
    for (const [k, v] of Object.entries(before))
      for (const [hx, r] of Object.entries(v)) if (r.got !== after[k][hx].got) errors.push(`${k} ${hx} changes with workbench.css loaded: ${after[k][hx].got} -> ${r.got}`);
    console.log(`[workbench-skin] guard: ${guard.length} pre-existing tokens x ${skins.length} skins x 2 modes unchanged unless listed`);
  } finally {
    srv.close();
    await browser.close();
  }
  return { errors, counts };
}

async function check() {
  const base = baseline();
  if (!base) console.log("[workbench-skin] no measured capture here: computed values are diffed against the map");
  const errors = staticChecks(base);
  const { errors: live, counts } = await browserChecks(base);
  errors.push(...live);
  for (const e of errors) console.log(`  ✗ ${e}`);
  const measured = WB_TOKENS.filter((t) => t.src.startsWith("--")).length;
  console.log(`[workbench-skin] ${WB_TOKENS.length} tokens (${measured} measured custom properties, ${WB_TOKENS.length - measured} measured elsewhere); matched light ${counts.light}/${WB_TOKENS.length}, dark ${counts.dark}/${WB_TOKENS.length}; ${errors.length} mismatches`);
  process.exit(errors.length ? 1 : 0);
}

if ((process.argv[2] ?? "check") === "write") write();
else await check();
