/**
 * Pixel parity of the agent flow rows against DSH 0.3 baseline shots.
 * Serves site/parity.html through Vite, shoots each case of site/src/parity/flow-cases.ts at the shot's size in headless Chromium (DPR 1),
 * and diffs it pixel by pixel against the baseline; writes <case>.hx.png, <case>.montage.png (DSH | HX-UI | diff) and results.json.
 *
 *   node scripts/parity-flow-rows.ts [case-id-substring]
 *   HX_DSH_SHOTS   baseline folder holding <theme>-<width>/<name>.png (default .tmp-check/parity/dsh/shots)
 *   HX_PARITY_OUT  output folder (default .tmp-check/parity/flow-rows)
 *   HX_PARITY_PROBE=1  also shoot each case at 6 + k/8 px (k -4..3), or at the listed x offsets (HX_PARITY_PROBE=5.375,5.5), and report each count
 *   HX_PLAYWRIGHT  node_modules folder that holds playwright-core; CHROME  Chromium binary
 * Exits 1 when any case differs by a single pixel.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";
import { FLOW_CASES } from "../site/src/parity/flow-cases.ts";

const ROOT = resolve(import.meta.dirname, "..");
const SHOTS = resolve(ROOT, process.env.HX_DSH_SHOTS ?? ".tmp-check/parity/dsh/shots");
const OUT = resolve(ROOT, process.env.HX_PARITY_OUT ?? ".tmp-check/parity/flow-rows");
const require = createRequire(join(process.env.HX_PLAYWRIGHT ?? "/data/library/img-to-react/web/node_modules", "noop.js"));
const { chromium } = require("playwright-core");
const filter = process.argv[2] ?? "";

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
    const s = 2;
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

const server = await createServer({ root: ROOT, logLevel: "error", server: { host: "127.0.0.1", port: 0, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? "/home/hx/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" });
mkdirSync(OUT, { recursive: true });
const differ = await (await browser.newContext()).newPage();
const results: { id: string; shot: string; pixels: number; maxDelta: number; size: string }[] = [];
type Case = (typeof FLOW_CASES)[number];

/** Shoots one case and diffs it against its baseline */
async function run(c: Case, baseline: Buffer, left?: number): Promise<{ hx: Buffer; r: DiffResult }> {
  const bw = baseline.readUInt32BE(16);
  const bh = baseline.readUInt32BE(20);
  const clip = { x: 0, y: 0, width: c.crop?.width ?? bw, height: c.crop?.height ?? bh };
  const ctx = await browser.newContext({ viewport: { width: c.viewport, height: 900 }, deviceScaleFactor: 1, colorScheme: c.theme, locale: "zh-CN", reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  const at = left === undefined ? "" : `&left=${left}`;
  await page.goto(`${base}site/parity.html?case=${encodeURIComponent(c.id)}&theme=${c.theme}${at}`, { waitUntil: "networkidle", timeout: 90_000 });
  await page.waitForSelector("[data-parity-subject] .hx-flow-row");
  await page.evaluate(() => document.fonts.ready);
  const box = (await page.locator(".hx-flow-row").first().boundingBox())!;
  if (c.hover) await page.mouse.move(box.x + 30, box.y + box.height / 2);
  else await page.mouse.move(c.viewport - 1, 899);
  await page.waitForTimeout(400);
  const hx = await page.screenshot({ clip });
  await ctx.close();
  const ref = c.crop ? await cropPng(baseline, clip) : baseline;
  const r = await differ.evaluate(diffInPage, [`data:image/png;base64,${ref.toString("base64")}`, `data:image/png;base64,${hx.toString("base64")}`] as [string, string]);
  return { hx, r };
}

try {
  for (const c of FLOW_CASES.filter((x) => x.id.includes(filter))) {
    const baseline = readFileSync(join(SHOTS, c.shot));
    if (process.env.HX_PARITY_PROBE) {
      const probes: string[] = [];
      const lefts = process.env.HX_PARITY_PROBE.includes(",") ? process.env.HX_PARITY_PROBE.split(",").map(Number) : [-4, -3, -2, -1, 0, 1, 2, 3].map((k) => 6 + k / 8);
      for (const x of lefts) probes.push(`${x}:${(await run(c, baseline, x)).r.pixels}`);
      console.log(`probe ${c.id.padEnd(28)} ${probes.join("  ")}`);
    }
    const { hx, r } = await run(c, baseline);
    writeFileSync(join(OUT, `${c.id}.hx.png`), hx);
    writeFileSync(join(OUT, `${c.id}.montage.png`), Buffer.from(r.montage.split(",")[1], "base64"));
    results.push({ id: c.id, shot: c.shot, pixels: r.pixels, maxDelta: r.maxDelta, size: `${r.width}x${r.height}` });
    console.log(`${r.pixels === 0 ? "ok  " : "DIFF"} ${c.id.padEnd(28)} ${String(r.pixels).padStart(6)} px  max ${String(r.maxDelta).padStart(3)}  ${r.width}x${r.height}  ${c.shot}`);
  }
} finally {
  await browser.close();
  await server.close();
}
writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 1));

/** Crops a PNG through the differ page's canvas */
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

process.exit(results.some((r) => r.pixels > 0) ? 1 : 0);
