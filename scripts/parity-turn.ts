/**
 * Pixel parity of the agent turn (MessageList) against the DSH 0.3 element shots of the PARITY-A turn.
 * Serves site/parity-turn.html through Vite, clicks each case's rows open, crops the case's element with the DSH capture's 6px pad, diffs it against the baseline,
 * and writes <case>.hx.png, <case>.montage.png (DSH | HX-UI | diff) and results.json. Cases: site/src/parity/turn-cases.ts.
 *
 *   node scripts/parity-turn.ts [case-id-substring] [light|dark] [1440|390]
 *   HX_DSH_SHOTS   baseline folder holding <theme>-<width>/<name>.png (default .tmp-check/parity/dsh/shots)
 *   HX_PARITY_OUT  output folder (default .tmp-check/parity/turn)
 *   HX_PARITY_LEFT override the column's x inside the shot frame (default from TURN_SIZES), to probe a sub-pixel offset
 *   HX_PLAYWRIGHT  node_modules folder that holds playwright-core; CHROME  Chromium binary
 * Exits 1 when any case differs by a single pixel; a missing baseline is reported and skipped.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";
import { TURN_CASES, TURN_SIZES, type TurnCase } from "../site/src/parity/turn-cases.ts";

const ROOT = resolve(import.meta.dirname, "..");
const SHOTS = resolve(ROOT, process.env.HX_DSH_SHOTS ?? ".tmp-check/parity/dsh/shots");
const OUT = resolve(ROOT, process.env.HX_PARITY_OUT ?? ".tmp-check/parity/turn");
const require = createRequire(join(process.env.HX_PLAYWRIGHT ?? "/data/library/img-to-react/web/node_modules", "noop.js"));
const { chromium } = require("playwright-core");
const [filter = "", themeArg, widthArg] = process.argv.slice(2);
const THEMES = (themeArg ? [themeArg] : ["light", "dark"]) as ("light" | "dark")[];
const SIZES = TURN_SIZES.filter((s) => !widthArg || String(s.viewport) === widthArg);

interface DiffResult {
  width: number;
  height: number;
  pixels: number;
  maxDelta: number;
  montage: string;
}

/** Runs in the page: decodes both PNGs, counts differing pixels, draws DSH | HX-UI | diff at 2x */
function diffInPage([baseUrl, hxUrl]: [string, string]): Promise<DiffResult> {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fail;
      img.src = src;
    });
  return Promise.all([load(baseUrl), load(hxUrl)]).then(([a, b]) => {
    const w = Math.max(a.width, b.width);
    const h = Math.max(a.height, b.height);
    const read = (img: HTMLImageElement) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, w, h);
    };
    const da = read(a);
    const db = read(b);
    const diff = new ImageData(w, h);
    let pixels = 0;
    let maxDelta = 0;
    for (let i = 0; i < da.data.length; i += 4) {
      const d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]), Math.abs(da.data[i + 3] - db.data[i + 3]));
      const grey = 255 - Math.round((255 - (da.data[i] + da.data[i + 1] + da.data[i + 2]) / 3) * 0.25);
      if (d > 0) pixels++;
      maxDelta = Math.max(maxDelta, d);
      diff.data.set(d > 0 ? [255, 0, 64, 255] : [grey, grey, grey, 255], i);
    }
    const s = w > 600 ? 1 : 2;
    const gap = 8;
    const m = document.createElement("canvas");
    m.width = (w * 3 + gap * 2) * s;
    m.height = h * s;
    const g = m.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#ff00ff";
    g.fillRect(0, 0, m.width, m.height);
    const dc = document.createElement("canvas");
    dc.width = w;
    dc.height = h;
    dc.getContext("2d")!.putImageData(diff, 0, 0);
    [a, b, dc].forEach((src, k) => g.drawImage(src, k * (w + gap) * s, 0, (src === dc ? w : src.width) * s, (src === dc ? h : src.height) * s));
    return { width: w, height: h, pixels, maxDelta, montage: m.toDataURL("image/png") };
  });
}

type Box = { x: number; y: number; width: number; height: number };

/**
 * Names a fixture element and returns its border box and its row in viewport coordinates.
 * scroll "center" centers the element like the DSH capture's scrollIntoView before a shot; "row" scrolls a row out of a clipping scroller like a Playwright click does
 */
function locate(page: { evaluate: (fn: (a: [string, string]) => unknown, arg: [string, string]) => Promise<unknown> }, name: string, scroll: "center" | "row" | "none" = "none"): Promise<{ box: Box; row: Box } | null> {
  return page.evaluate(([n, how]: [string, string]) => {
    const r = (window as unknown as { hxParity: { resolve: (n: string) => { box: HTMLElement; row: HTMLElement } | null } }).hxParity.resolve(n);
    if (!r) return null;
    if (how === "center") r.box.scrollIntoView({ block: "center" });
    if (how === "row") {
      const b = r.row.getBoundingClientRect();
      let clipped = b.top < 0 || b.bottom > window.innerHeight;
      for (let e = r.row.parentElement; e && !clipped; e = e.parentElement) {
        const s = getComputedStyle(e).overflowY;
        if (s !== "auto" && s !== "scroll") continue;
        const c = e.getBoundingClientRect();
        clipped = b.top < c.top || b.bottom > c.bottom;
      }
      if (clipped) r.row.scrollIntoView({ block: "center" });
    }
    const rect = (e: HTMLElement) => {
      const b = e.getBoundingClientRect();
      return { x: b.x, y: b.y, width: b.width, height: b.height };
    };
    return { box: rect(r.box), row: rect(r.row) };
  }, [name, scroll]) as Promise<{ box: Box; row: Box } | null>;
}

const server = await createServer({ root: ROOT, logLevel: "error", server: { host: "127.0.0.1", port: 0, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? "/home/hx/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" });
mkdirSync(OUT, { recursive: true });
const differ = await (await browser.newContext()).newPage();
const results: { id: string; shot: string; pixels: number; maxDelta: number; size: string; note?: string }[] = [];

async function cropPng(png: Buffer, clip: { width: number; height: number }): Promise<Buffer> {
  const url = await differ.evaluate(
    ([src, w, h]: [string, number, number]) =>
      new Promise<string>((ok) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          c.getContext("2d")!.drawImage(img, 0, 0);
          ok(c.toDataURL("image/png"));
        };
        img.src = src;
      }),
    [`data:image/png;base64,${png.toString("base64")}`, clip.width, clip.height] as [string, number, number],
  );
  return Buffer.from(url.split(",")[1], "base64");
}

async function run(c: TurnCase, theme: "light" | "dark", size: (typeof TURN_SIZES)[number], baseline: Buffer) {
  const bw = baseline.readUInt32BE(16);
  const bh = baseline.readUInt32BE(20);
  const tall = /^(program|read-sub|edit-sub)/.test(c.id);
  const ctx = await browser.newContext({ viewport: { width: size.viewport, height: tall ? 2600 : size.viewport < 600 ? 844 : 900 }, deviceScaleFactor: 1, colorScheme: theme, locale: "zh-CN", timezoneId: "Asia/Shanghai", reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  await page.goto(`${base}site/parity-turn.html?theme=${theme}&width=${size.width}&left=${336 + Number(process.env.HX_PARITY_LEFT ?? size.left)}`, { waitUntil: "networkidle", timeout: 90_000 });
  await page.waitForSelector("[data-slot='assistant-message']");
  await page.evaluate(() => document.fonts.ready);
  let last: Box | null = null;
  for (const name of c.clicks) {
    if (name === "groups") {
      for (let g = 0; ; g++) {
        const at = await locate(page, `g${g}`, "row");
        if (!at) break;
        await page.mouse.click(at.row.x + at.row.width / 2, at.row.y + at.row.height / 2);
        await page.waitForTimeout(250);
      }
      continue;
    }
    const at = await locate(page, name, "row");
    if (!at) throw new Error(`${c.id}: no element ${name}`);
    last = at.row;
    await page.mouse.click(at.row.x + at.row.width / 2, at.row.y + at.row.height / 2);
    await page.waitForTimeout(250);
  }
  if (c.pointer !== "last" || !last) await page.mouse.move(Math.round(size.viewport / 2), 4);
  await page.waitForTimeout(300);
  const at = await locate(page, c.target, "center");
  await page.waitForTimeout(350);
  if (!at) throw new Error(`${c.id}: no target ${c.target}`);
  const clip = { x: Math.round(at.box.x) - 6, y: Math.round(at.box.y) - 6, width: bw, height: bh };
  if (clip.y + bh > page.viewportSize().height || clip.y < 0) throw new Error(`${c.id}: element outside the viewport`);
  const hx = await page.screenshot({ clip });
  const note = Math.round(at.box.width) + 12 !== bw || Math.round(at.box.height) + 12 !== bh ? `box ${at.box.width.toFixed(1)}x${at.box.height.toFixed(1)} vs DSH ${bw - 12}x${bh - 12}` : undefined;
  await ctx.close();
  const r = await differ.evaluate(diffInPage, [`data:image/png;base64,${(await cropPng(baseline, clip)).toString("base64")}`, `data:image/png;base64,${hx.toString("base64")}`] as [string, string]);
  return { hx, r, note };
}

try {
  for (const size of SIZES)
    for (const theme of THEMES)
      for (const c of TURN_CASES.filter((x) => x.id.includes(filter))) {
        const shot = `${theme}-${size.viewport}/${c.shot}.png`;
        const id = `${c.id}-${theme}-${size.viewport}`;
        if (!existsSync(join(SHOTS, shot))) {
          console.log(`skip ${id.padEnd(34)} no baseline ${shot}`);
          continue;
        }
        try {
          const { hx, r, note } = await run(c, theme, size, readFileSync(join(SHOTS, shot)));
          writeFileSync(join(OUT, `${id}.hx.png`), hx);
          writeFileSync(join(OUT, `${id}.montage.png`), Buffer.from(r.montage.split(",")[1], "base64"));
          results.push({ id, shot, pixels: r.pixels, maxDelta: r.maxDelta, size: `${r.width}x${r.height}`, note });
          console.log(`${r.pixels === 0 ? "ok  " : "DIFF"} ${id.padEnd(34)} ${String(r.pixels).padStart(7)} px  max ${String(r.maxDelta).padStart(3)}  ${r.width}x${r.height}${note ? `  ${note}` : ""}`);
        } catch (e) {
          results.push({ id, shot, pixels: -1, maxDelta: -1, size: "", note: String(e) });
          console.log(`FAIL ${id.padEnd(34)} ${String(e).split("\n")[0]}`);
        }
      }
} finally {
  await browser.close();
  await server.close();
}
writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 1));
process.exit(results.some((r) => r.pixels !== 0) ? 1 : 0);
