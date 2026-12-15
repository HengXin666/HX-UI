/**
 * DSH skin lever: renders the token blocks of src/styles/dsh.css from the map and proves them in Chromium
 *   node scripts/dsh-skin.ts write    rewrite the generated region of dsh.css
 *   node scripts/dsh-skin.ts [check]  prove it, exit 1 on any mismatch
 * check: the generated region equals the map; the map equals the DSH capture when it is present (DSH_BASELINE, default .tmp-check/parity/dsh);
 * every dsh.css selector is scoped to [data-skin="dsh"]; every --hx-agent-* token has a default in agent.css;
 * headless Chromium loads theme.css + agent.css and diffs each mapped token's computed value, light and dark, with the skin on <html>,
 * on a nested container and next to data-theme="ink"; default and quiet compute the same values with dsh.css removed
 * Chromium: playwright-core from the repo or PLAYWRIGHT_CORE (module dir), browser from CHROME or playwright's own install
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DSH_TOKENS, type DshKind, type DshToken } from "../site/src/docs/entries/dsh-skin/tokens.ts";

type Mode = "light" | "dark";
type Vars = Record<string, string>;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DSH_CSS = join(ROOT, "src/styles/dsh.css");
const AGENT_CSS = join(ROOT, "src/agent/agent.css");
const START = "/* dsh:tokens:start */";
const END = "/* dsh:tokens:end */";
const LIGHT = `[data-skin="dsh"][data-skin]`;
const DARK = [`.dark${LIGHT}`, `.dark ${LIGHT}`, `${LIGHT} .dark`];
const PROBE: Record<DshKind, string> = {
  color: "color",
  shadow: "box-shadow",
  length: "width",
  duration: "transition-duration",
  easing: "transition-timing-function",
  font: "font-family",
  filter: "backdrop-filter",
};

const value = (t: DshToken, mode: Mode) => (mode === "dark" ? (t.dark ?? t.light) : t.light);
const block = (selector: string, mode: Mode) => `${selector} {\n${DSH_TOKENS.map((t) => `  ${t.hx}: ${value(t, mode)};`).join("\n")}\n}`;

function render(): string {
  const light = block(LIGHT, "light");
  // dark repeats every token: .dark[data-theme="ink"] comes later in theme.css with the same specificity as the light block
  const dark = block(DARK.join(",\n"), "dark");
  return `${START}\n${light}\n${dark}\n${END}`;
}

function region(css: string): string {
  const a = css.indexOf(START), b = css.indexOf(END);
  if (a < 0 || b < a) throw new Error(`dsh.css has no ${START} ... ${END} region`);
  return css.slice(a, b + END.length);
}

function write() {
  const css = readFileSync(DSH_CSS, "utf8");
  writeFileSync(DSH_CSS, css.replace(region(css), render()));
  console.log(`[dsh-skin] wrote ${DSH_TOKENS.length} tokens into src/styles/dsh.css`);
}

/** The DSH capture, when this checkout has it (gitignored, so CI checks against the map alone) */
function baseline(): Record<Mode, Vars> | null {
  const dirs = [process.env.DSH_BASELINE, join(ROOT, ".tmp-check/parity/dsh"), join(ROOT, "../../parity/dsh")].filter(Boolean) as string[];
  const dir = dirs.find((d) => existsSync(join(d, "tokens-light.json")));
  if (!dir) return null;
  const read = (m: Mode) => JSON.parse(readFileSync(join(dir, `tokens-${m}.json`), "utf8")).vars as Vars;
  console.log(`[dsh-skin] DSH capture: ${dir}`);
  return { light: read("light"), dark: read("dark") };
}

function staticChecks(base: Record<Mode, Vars> | null): string[] {
  const errors: string[] = [];
  const css = readFileSync(DSH_CSS, "utf8");
  if (region(css) !== render()) errors.push("dsh.css token region is stale: run `npm run check:dsh -- write`");
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of plain.matchAll(/([^{}]+)\{[^{}]*\}/g))
    for (const sel of m[1].split(/,(?![^()]*\))/).map((s) => s.trim()).filter(Boolean))
      if (!sel.includes(`[data-skin="dsh"]`)) errors.push(`dsh.css selector not scoped to the skin: ${sel}`);
  const agent = readFileSync(AGENT_CSS, "utf8");
  for (const t of DSH_TOKENS)
    if (t.hx.startsWith("--hx-agent-") && !new RegExp(`${t.hx}\\s*:`).test(agent)) errors.push(`${t.hx} has no default in src/agent/agent.css`);
  const seen = new Set<string>();
  for (const t of DSH_TOKENS) {
    if (seen.has(t.hx)) errors.push(`${t.hx} is mapped twice`);
    seen.add(t.hx);
    if (!base || !t.dsh.startsWith("--")) continue;
    for (const mode of ["light", "dark"] as const)
      if (base[mode][t.dsh] !== value(t, mode)) errors.push(`${t.hx} (${mode}): map has ${value(t, mode)}, DSH ${t.dsh} is ${base[mode][t.dsh]}`);
  }
  return errors;
}

const MIME: Record<string, string> = { ".css": "text/css", ".html": "text/html" };

/** Serves the repo over http so the page can edit its own stylesheets (file:// sheets are opaque origins) */
function serve(): Promise<{ url: string; close: () => void }> {
  const page = `<!doctype html><html><head>
<link rel="stylesheet" href="/src/styles/theme.css"><link rel="stylesheet" href="/src/agent/agent.css">
</head><body><div id="nest"><code>x</code></div><code id="code">x</code></body></html>`;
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
interface Setup { name: string; mode: Mode; html: Vars; nest?: Vars }
interface Probe { hx: string; kind: DshKind; expect?: string }

/** Runs in the page: sets attributes, then normalizes each token's computed value and its expected value through the same probe property */
function measure(arg: { setup: Setup; probes: Probe[]; target: "html" | "nest"; props: Record<string, string> }) {
  const html = document.documentElement, nest = document.getElementById("nest")!;
  for (const el of [html, nest]) {
    for (const a of ["class", "data-skin", "data-theme"]) el.removeAttribute(a);
  }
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

/** Runs in the page: drops the @import of dsh.css from theme.css, returns how many it dropped */
function dropSkin() {
  let dropped = 0;
  for (const sheet of Array.from(document.styleSheets))
    Array.from(sheet.cssRules).forEach((r, i) => {
      if (r instanceof CSSImportRule && r.href.endsWith("dsh.css")) sheet.deleteRule(i - dropped++);
    });
  return dropped;
}

async function browserChecks(base: Record<Mode, Vars> | null): Promise<{ errors: string[]; counts: Record<Mode, number> }> {
  const pw = playwright();
  const browser = await pw.chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const srv = await serve();
  const errors: string[] = [];
  const counts: Record<Mode, number> = { light: 0, dark: 0 };
  try {
    const page = await browser.newPage();
    await page.goto(srv.url, { waitUntil: "load" });
    const want = (t: DshToken, mode: Mode) => (base && t.dsh.startsWith("--") ? base[mode][t.dsh] : value(t, mode));
    const stack = (t: string) => DSH_TOKENS.find((x) => x.hx === t)!.light;
    for (const mode of ["light", "dark"] as const) {
      const cls = mode === "dark" ? { class: "dark" } : {};
      const setups: [Setup, "html" | "nest"][] = [
        [{ name: "html", mode, html: { ...cls, "data-skin": "dsh", "data-theme": "indigo" } }, "html"],
        [{ name: "container", mode, html: { ...cls, "data-theme": "indigo" }, nest: { "data-skin": "dsh" } }, "nest"],
        [{ name: "ink", mode, html: { ...cls, "data-skin": "dsh", "data-theme": "ink" } }, "html"],
      ];
      for (const [setup, target] of setups) {
        const probes = DSH_TOKENS.map((t) => ({ hx: t.hx, kind: t.kind, expect: want(t, mode) }));
        const got = await page.evaluate(measure, { setup, probes, target, props: PROBE });
        for (const p of probes) {
          const r = got[p.hx];
          if (r.got === "" || r.got !== r.want) errors.push(`${setup.name}/${mode} ${p.hx}: got ${JSON.stringify(r.raw)} -> ${r.got}, want ${r.want}`);
          else if (setup.name === "html") counts[mode]++;
        }
        const fonts: [string, string][] = [["font(body)", "--font-sans"], ["font(code)", "--font-mono"]];
        for (const [k, t] of fonts) {
          const norm = await page.evaluate(([v]) => {
            const p = document.createElement("i");
            p.style.fontFamily = v;
            return p.style.fontFamily;
          }, [stack(t)]);
          if (got[k].got !== norm) errors.push(`${setup.name}/${mode} ${k}: got ${got[k].got}, want ${norm}`);
        }
      }
    }
    // default and quiet must not move: measure, drop dsh.css, measure again
    const guard = DSH_TOKENS.map((t) => ({ hx: t.hx, kind: t.kind }));
    const skins: [string, Vars][] = [["default", {}], ["quiet", { "data-skin": "quiet" }]];
    const snap = async () => {
      const out: Record<string, Record<string, { got: string }>> = {};
      for (const [name, attrs] of skins)
        for (const mode of ["light", "dark"] as const)
          out[`${name}/${mode}`] = await page.evaluate(measure, {
            setup: { name, mode, html: { ...(mode === "dark" ? { class: "dark" } : {}), "data-theme": "indigo", ...attrs } },
            probes: guard,
            target: "html",
            props: PROBE,
          });
      return out;
    };
    const before = await snap();
    if ((await page.evaluate(dropSkin, undefined)) !== 1) errors.push("theme.css should import dsh.css exactly once");
    const after = await snap();
    for (const [k, v] of Object.entries(before))
      for (const [hx, r] of Object.entries(v)) {
        if (r.got !== after[k][hx].got) errors.push(`${k} ${hx} changes with dsh.css loaded: ${after[k][hx].got} -> ${r.got}`);
        if (hx.startsWith("--hx-agent-") && r.got === "") errors.push(`${k} ${hx} has no default value`);
      }
  } finally {
    srv.close();
    await browser.close();
  }
  return { errors, counts };
}

async function check() {
  const base = baseline();
  if (!base) console.log("[dsh-skin] no DSH capture here: computed values are diffed against the map");
  const errors = staticChecks(base);
  const { errors: live, counts } = await browserChecks(base);
  errors.push(...live);
  for (const e of errors) console.log(`  ✗ ${e}`);
  console.log(`[dsh-skin] ${DSH_TOKENS.length} tokens; matched light ${counts.light}/${DSH_TOKENS.length}, dark ${counts.dark}/${DSH_TOKENS.length}; ${errors.length} mismatches`);
  process.exit(errors.length ? 1 : 0);
}

if ((process.argv[2] ?? "check") === "write") write();
else await check();
