/**
 * Shoots a landing page's parity states from its manifest, and diffs them against a reference capture when one is given.
 *
 *   node scripts/parity/run.ts <slug> [--ref <dir>] [--out <dir>] [--only a,b] [--browser chromium|firefox]
 *   --ref      captures laid out as <theme>-<width>/<state>.png: the reference site, or an earlier run of this script
 *   --out      default .tmp-check/parity/<slug>/<browser>; shots go to <theme>-<width>/<state>.png
 *   HX_PLAYWRIGHT  node_modules folder that holds playwright-core; CHROME  Chromium binary
 * With --ref it writes montage/<theme>-<width>/<state>.png (reference | ours | diff) and report.md, and exits 1 when any state differs.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import type { LandingManifest, ParityStep } from "../../site/src/landing/manifest.ts";
import { diffInPage, type DiffResult } from "./diff.ts";

const ROOT = resolve(import.meta.dirname, "../..");
const { positionals, values: opt } = parseArgs({
  allowPositionals: true,
  options: { ref: { type: "string" }, out: { type: "string" }, only: { type: "string" }, browser: { type: "string", default: "chromium" } },
});
const slug = positionals[0];
if (!slug) throw new Error("usage: node scripts/parity/run.ts <slug> [--ref <dir>] [--out <dir>] [--only a,b] [--browser chromium|firefox]");
const OUT = resolve(ROOT, opt.out ?? `.tmp-check/parity/${slug}/${opt.browser}`);
const REF = opt.ref && resolve(ROOT, opt.ref);
const only = opt.only?.split(",") ?? [];
const require = createRequire(join(process.env.HX_PLAYWRIGHT ?? "/data/library/img-to-react/web/node_modules", "noop.js"));
const pw = require("playwright-core");

/** Every run sees the same clock, so relative times in seed data do not drift between runs */
const CLOCK = new Date("2026-12-01T10:00:00+08:00");

const server = await createServer({ root: ROOT, logLevel: "error", server: { host: "127.0.0.1", port: 0, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
const { manifest } = (await server.ssrLoadModule(`/site/src/landing/${slug}/manifest.ts`)) as { manifest: LandingManifest };
const browser = await (opt.browser === "firefox" ? pw.firefox.launch() : pw.chromium.launch({ executablePath: process.env.CHROME ?? "/home/hx/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" }));
const differ = await browser.newPage();

type Page = { keyboard: { press: (k: string) => Promise<void> }; getByRole: (r: string, o: { name: string; exact?: boolean }) => { first: () => { click: () => Promise<void> } } };
async function step(page: Page, s: ParityStep) {
  if ("press" in s) await page.keyboard.press(s.press);
  else await page.getByRole(s.click.role, { name: s.click.name, exact: s.click.exact }).first().click();
}

const dataUrl = (png: Buffer) => `data:image/png;base64,${png.toString("base64")}`;
const rows: { state: string; band: string; pixels: number; maxDelta: number; size: string; note?: string }[] = [];
try {
  for (const theme of manifest.themes)
    for (const vp of manifest.viewports) {
      const band = `${theme}-${vp.width}`;
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: "reduce", locale: "zh-CN", timezoneId: "Asia/Shanghai" });
      await ctx.clock.setFixedTime(CLOCK);
      await ctx.addInitScript((t: string) => localStorage.setItem("hx-docs-theme", JSON.stringify({ mode: t })), theme);
      for (const s of manifest.states) {
        if (only.length && !only.includes(s.id)) continue;
        if (s.minWidth && vp.width < s.minWidth) continue;
        const file = join(band, `${s.id}.png`);
        const page = await ctx.newPage();
        try {
          await page.goto(`${base}#/landing/${slug}${s.path}`);
          await page.waitForSelector(manifest.ready);
          await page.evaluate(() => document.fonts.ready);
          for (const x of s.steps ?? []) await step(page, x);
          await page.waitForTimeout(250);
          const png: Buffer = await page.screenshot();
          mkdirSync(join(OUT, band), { recursive: true });
          writeFileSync(join(OUT, file), png);
          if (!REF) {
            console.log(`shot ${file}`);
            continue;
          }
          if (!existsSync(join(REF, file))) {
            rows.push({ state: s.id, band, pixels: -1, maxDelta: -1, size: "", note: "no reference" });
            console.log(`skip ${file} no reference`);
            continue;
          }
          const r: DiffResult = await differ.evaluate(diffInPage, [dataUrl(readFileSync(join(REF, file))), dataUrl(png)] as [string, string]);
          const montage = join(OUT, "montage", file);
          mkdirSync(dirname(montage), { recursive: true });
          writeFileSync(montage, Buffer.from(r.montage.split(",")[1], "base64"));
          rows.push({ state: s.id, band, pixels: r.pixels, maxDelta: r.maxDelta, size: `${r.width}x${r.height}` });
          console.log(`${r.pixels === 0 ? "ok  " : "DIFF"} ${file.padEnd(40)} ${String(r.pixels).padStart(8)} px  max ${r.maxDelta}`);
        } catch (e) {
          rows.push({ state: s.id, band, pixels: -1, maxDelta: -1, size: "", note: String(e).split("\n")[0] });
          console.log(`FAIL ${file} ${String(e).split("\n")[0]}`);
        } finally {
          await page.close();
        }
      }
      await ctx.close();
    }
} finally {
  await browser.close();
  await server.close();
}

if (REF) {
  const table = rows.map((r) => `| ${r.state} | ${r.band} | ${r.pixels} | ${r.maxDelta} | ${r.size} | ${r.note ?? ""} |`);
  const differing = rows.filter((r) => r.pixels !== 0).length;
  const head = `# ${manifest.title} parity, ${opt.browser}\n\nReference: ${REF}\nOurs: ${OUT}\nStates: ${rows.length}, differing: ${differing}, max delta: ${Math.max(0, ...rows.map((r) => r.maxDelta))}\n\n| state | band | pixels | max delta | size | note |\n|---|---|---|---|---|---|`;
  writeFileSync(join(OUT, "report.md"), `${head}\n${table.join("\n")}\n`);
  writeFileSync(join(OUT, "report.json"), JSON.stringify(rows, null, 1));
  console.log(`report ${join(OUT, "report.md")}: ${differing} of ${rows.length} differ`);
  process.exit(differing ? 1 : 0);
}
