/**
 * Pixel parity of the workbench shell against the measured baseline shots.
 * Serves site/parity-workbench.html through Vite, renders the showcase at each case's viewport in headless Chromium (DPR 1, reduced motion),
 * crops the shell regions (rail, panel, header, dock, launcher, drawer) from both screenshots, paints the listed masks in both, and diffs pixel by pixel;
 * writes <case>.<region>.montage.png (baseline | HX-UI | diff), <case>.hx.png, results.json and results.md.
 *
 *   node scripts/parity-workbench.ts [case-or-region-substring]
 *   HX_WB_SHOTS    baseline folder holding <theme>-<width>/<name>.png (default .tmp-check/parity/multica/shots, then ../../parity/multica/shots)
 *   HX_PARITY_OUT  output folder (default .tmp-check/parity/workbench)
 *   HX_PLAYWRIGHT  node_modules folder that holds playwright-core; CHROME  Chromium binary
 * Diff pixels inside the boxes of drawn icons are also counted apart: the baseline draws its own icon artwork, which HX-UI does not copy.
 * Masks cover content that is not the shell's (the board of the next wave is outside every region) or that differs by design, each with its reason in results.md.
 * Exits 1 when any region differs by a single unmasked pixel.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";

const ROOT = resolve(import.meta.dirname, "..");
const SHOTS = [process.env.HX_WB_SHOTS, join(ROOT, ".tmp-check/parity/multica/shots"), join(ROOT, "../../parity/multica/shots")].filter(Boolean).map((p) => resolve(p!)).find((p) => existsSync(p));
const OUT = resolve(ROOT, process.env.HX_PARITY_OUT ?? ".tmp-check/parity/workbench");
const require = createRequire(join(process.env.HX_PLAYWRIGHT ?? "/data/library/img-to-react/web/node_modules", "noop.js"));
const { chromium } = require("playwright-core");
const filter = process.argv[2] ?? "";
if (!SHOTS) throw new Error("no baseline shots: set HX_WB_SHOTS");

type Box = [x: number, y: number, w: number, h: number];
type Theme = "light" | "dark";
/** A mask found in the HX-UI render by `find`, painted at the same box in both images */
type MaskId = "pill-avatar" | "ask-brand" | "inbox-age";
interface Region { name: string; box: Box; masks?: MaskId[] }
interface Case { id: string; shot: string; theme: Theme; width: number; query: string; regions: Region[] }

const MASK_WHY: Record<MaskId, string> = {
  "pill-avatar": "agent avatar image: the baseline serves its own generated avatar art, HX-UI ships no copy of it",
  "ask-brand": "product mark and name of the ask button: the showcase uses a neutral placeholder brand by rule",
  "inbox-age": "relative age of the read inbox row: the baseline was captured at different minutes per theme and width",
};

const HEIGHT = (w: number) => (w === 390 ? 844 : 900);

function cases(): Case[] {
  const out: Case[] = [];
  for (const theme of ["light", "dark"] as const) {
    const wide = (id: string, shot: string, width: number, query: string, panel: boolean) => {
      const x = panel ? 336 : 56;
      const regions: Region[] = [{ name: "rail", box: [0, 0, 56, 900] }];
      if (panel) regions.push({ name: "panel", box: [56, 8, 280, 860], masks: ["inbox-age"] });
      regions.push({ name: "header", box: [x, 8, width - 8 - x, 48], masks: ["pill-avatar"] });
      regions.push({ name: "dock", box: [56, 868, width - 56, 32], masks: ["ask-brand"] });
      out.push({ id: `${theme}-${width}-${id}`, shot: `${theme}-${width}/${shot}.png`, theme, width, query, regions });
    };
    wide("issues", "issues", 1440, "panel=open&tip=1", true);
    wide("collapsed", "sidebar-collapsed", 1440, "panel=closed", false);
    wide("issues", "issues", 820, "panel=closed&tip=1", false);
    wide("expanded", "sidebar-collapsed", 820, "panel=open", true);
    out.push({ id: `${theme}-390-issues`, shot: `${theme}-390/issues.png`, theme, width: 390, query: "tip=1", regions: [{ name: "header", box: [0, 0, 390, 48], masks: ["pill-avatar"] }, { name: "launcher", box: [346, 800, 32, 32] }] });
    out.push({ id: `${theme}-390-drawer`, shot: `${theme}-390/nav-drawer-open.png`, theme, width: 390, query: "drawer=1", regions: [{ name: "drawer", box: [0, 0, 325, 844], masks: ["inbox-age"] }] });
  }
  return out;
}

/** Runs in the page: boxes of every drawn icon (svg, 1px apron), to split icon-glyph pixels from the rest */
function iconBoxes(): [number, number, number, number][] {
  return Array.from(document.querySelectorAll("svg"))
    .map((s) => s.getBoundingClientRect())
    .filter((r) => r.width > 0 && getComputedStyle(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) ?? document.body).opacity !== "0")
    .map((r) => [Math.floor(r.x) - 1, Math.floor(r.y) - 1, Math.ceil(r.width) + 2, Math.ceil(r.height) + 2] as [number, number, number, number]);
}

/** Runs in the page: boxes of the masks the render has */
function findMasks(ids: string[]): Record<string, [number, number, number, number] | null> {
  const box = (el: Element | null | undefined): [number, number, number, number] | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [Math.floor(r.x), Math.floor(r.y), Math.ceil(r.right) - Math.floor(r.x), Math.ceil(r.bottom) - Math.floor(r.y)];
  };
  const out: Record<string, [number, number, number, number] | null> = {};
  for (const id of ids) {
    if (id === "pill-avatar") {
      const b = box(document.querySelector('[aria-label$=" working"] > span > span'));
      out[id] = b && [b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4];
    }
    else if (id === "ask-brand") out[id] = box(document.querySelector('footer[aria-label="Status bar"] > div:last-child > button:first-child'));
    else if (id === "inbox-age") out[id] = box(Array.from(document.querySelectorAll('[data-slot="space-panel"] li a > span')).find((s) => /^\d+m$/.test(s.textContent ?? "")));
  }
  return out;
}

interface DiffResult { pixels: number; over16: number; maxDelta: number; masked: number; icon: number; montage: string }

/** Runs in the page: crops both PNGs to the region, paints masks magenta in both, counts differing pixels, draws baseline | HX-UI | diff */
function diffInPage(arg: { base: string; hx: string; box: [number, number, number, number]; masks: [number, number, number, number][]; icons: [number, number, number, number][]; scale: number }): Promise<DiffResult> {
  const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
  return Promise.all([load(arg.base), load(arg.hx)]).then(([a, b]) => {
    const [x, y, w, h] = arg.box;
    const crop = (img: HTMLImageElement) => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d")!;
      g.drawImage(img, -x, -y);
      g.fillStyle = "#ff00ff";
      for (const [mx, my, mw, mh] of arg.masks) g.fillRect(mx - x, my - y, mw, mh);
      return c;
    };
    const ca = crop(a), cb = crop(b);
    const da = ca.getContext("2d")!.getImageData(0, 0, w, h), db = cb.getContext("2d")!.getImageData(0, 0, w, h);
    const diff = new ImageData(w, h);
    let pixels = 0, over16 = 0, maxDelta = 0, masked = 0, icon = 0;
    const inIcon = new Uint8Array(w * h);
    for (const [ix, iy, iw, ih] of arg.icons)
      for (let yy = Math.max(0, iy - y); yy < Math.min(h, iy - y + ih); yy++) for (let xx = Math.max(0, ix - x); xx < Math.min(w, ix - x + iw); xx++) inIcon[yy * w + xx] = 1;
    for (let i = 0; i < da.data.length; i += 4) {
      const isMask = da.data[i] === 255 && da.data[i + 1] === 0 && da.data[i + 2] === 255 && db.data[i] === 255 && db.data[i + 1] === 0 && db.data[i + 2] === 255;
      if (isMask) { masked++; diff.data.set([255, 0, 255, 255], i); continue; }
      const d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]));
      const grey = 255 - Math.round((255 - (da.data[i] + da.data[i + 1] + da.data[i + 2]) / 3) * 0.25);
      if (d > 0) pixels++;
      if (d > 0 && inIcon[i / 4]) icon++;
      if (d > 16) over16++;
      maxDelta = Math.max(maxDelta, d);
      diff.data.set(d > 16 ? [255, 0, 64, 255] : d > 0 ? [255, 170, 0, 255] : [grey, grey, grey, 255], i);
    }
    const s = arg.scale, gap = 8;
    const m = document.createElement("canvas");
    m.width = (w * 3 + gap * 2) * s; m.height = h * s;
    const g = m.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#808080";
    g.fillRect(0, 0, m.width, m.height);
    const dc = document.createElement("canvas");
    dc.width = w; dc.height = h;
    dc.getContext("2d")!.putImageData(diff, 0, 0);
    [ca, cb, dc].forEach((src, k) => g.drawImage(src, k * (w + gap) * s, 0, w * s, h * s));
    return { pixels, over16, maxDelta, masked, icon, montage: m.toDataURL("image/png") };
  });
}

const server = await createServer({ root: ROOT, logLevel: "error", server: { host: "127.0.0.1", port: 0, watch: null } });
await server.listen();
const origin = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? "/home/hx/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" });
mkdirSync(OUT, { recursive: true });
const differ = await (await browser.newContext()).newPage();
const rows: { case: string; region: string; shot: string; size: string; pixels: number; icon: number; over16: number; maxDelta: number; masked: number; masks: string }[] = [];

try {
  for (const c of cases()) {
    const want = c.regions.filter((r) => `${c.id}.${r.name}`.includes(filter));
    if (!want.length) continue;
    const ctx = await browser.newContext({ viewport: { width: c.width, height: HEIGHT(c.width) }, deviceScaleFactor: 1, colorScheme: c.theme, locale: "en-US", timezoneId: "Asia/Singapore", reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${origin}site/parity-workbench.html?theme=${c.theme}&${c.query}`, { waitUntil: "networkidle", timeout: 90_000 });
    await page.waitForSelector("html[data-ready]");
    await page.evaluate(() => document.fonts.ready);
    if (!c.query.includes("tip=1")) await page.mouse.move(c.width - 1, HEIGHT(c.width) - 200);
    await page.waitForTimeout(700);
    const hx: Buffer = await page.screenshot();
    writeFileSync(join(OUT, `${c.id}.hx.png`), hx);
    const masks = await page.evaluate(findMasks, [...new Set(want.flatMap((r) => r.masks ?? []))]);
    const icons = await page.evaluate(iconBoxes, undefined);
    for (const [k, v] of Object.entries(masks)) if (!v) console.log(`  mask ${k} not found in ${c.id}`);
    await ctx.close();
    const base = readFileSync(join(SHOTS, c.shot));
    for (const r of want) {
      const boxes = (r.masks ?? []).map((m) => masks[m]).filter((b): b is [number, number, number, number] => b !== null);
      const scale = r.box[2] * 3 > 2400 ? 1 : 2;
      const d: DiffResult = await differ.evaluate(diffInPage, { base: `data:image/png;base64,${base.toString("base64")}`, hx: `data:image/png;base64,${hx.toString("base64")}`, box: r.box, masks: boxes, icons, scale });
      writeFileSync(join(OUT, `${c.id}.${r.name}.montage.png`), Buffer.from(d.montage.split(",")[1], "base64"));
      const row = { case: c.id, region: r.name, shot: c.shot, size: `${r.box[2]}x${r.box[3]}`, pixels: d.pixels, icon: d.icon, over16: d.over16, maxDelta: d.maxDelta, masked: d.masked, masks: (r.masks ?? []).join(" ") };
      rows.push(row);
      const share = ((d.pixels / (r.box[2] * r.box[3] - d.masked)) * 100).toFixed(2);
      console.log(`${d.pixels === 0 ? "ok  " : "DIFF"} ${`${c.id}.${r.name}`.padEnd(30)} ${String(d.pixels).padStart(6)} px (${share}%)  icons ${String(d.icon).padStart(5)}  rest ${String(d.pixels - d.icon).padStart(5)}  >16: ${String(d.over16).padStart(6)}  max ${String(d.maxDelta).padStart(3)}  ${row.size}  ${c.shot}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}

writeFileSync(join(OUT, "results.json"), JSON.stringify(rows, null, 1));
const md = [
  "| case | region | size | differing px | share | in icon boxes | rest | px with delta > 16 | max delta | masks |",
  "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
  ...rows.map((r) => { const [w, h] = r.size.split("x").map(Number); return `| ${r.case} | ${r.region} | ${r.size} | ${r.pixels} | ${((r.pixels / (w * h - r.masked)) * 100).toFixed(2)}% | ${r.icon} | ${r.pixels - r.icon} | ${r.over16} | ${r.maxDelta} | ${r.masks} |`; }),
  "",
  "Masks:",
  ...Object.entries(MASK_WHY).map(([k, v]) => `- ${k}: ${v}`),
  "- outside every region: the page canvas (board, table and the rest of the next waves) and, at 390, the page under the drawer scrim",
];
writeFileSync(join(OUT, "results.md"), md.join("\n") + "\n");
process.exit(rows.some((r) => r.pixels > 0) ? 1 : 0);
