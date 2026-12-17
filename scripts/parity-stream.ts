/**
 * Records the PARITY-A turn streaming in HX-UI (site/parity-stream.html) in Chromium and Firefox, opening each program call as it appears like the DSH capture's EXPAND run.
 *
 *   node scripts/parity-stream.ts [chromium|firefox] [light|dark]
 *   HX_PARITY_OUT  output folder (default .tmp-check/parity/stream): <browser>-<theme>.webm and <browser>-<theme>.json (send time, done time)
 *   HX_PLAYWRIGHT  node_modules folder that holds playwright-core; CHROME  Chromium binary
 */
import { createRequire } from "node:module";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(ROOT, process.env.HX_PARITY_OUT ?? ".tmp-check/parity/stream");
const require = createRequire(join(process.env.HX_PLAYWRIGHT ?? "/data/library/img-to-react/web/node_modules", "noop.js"));
const pw = require("playwright-core");
const [browserArg, themeArg] = process.argv.slice(2);
const BROWSERS = browserArg ? [browserArg] : ["chromium", "firefox"];
const THEMES = themeArg ? [themeArg] : ["light", "dark"];
const VIEW = { width: 1440, height: 900 };

const server = await createServer({ root: ROOT, logLevel: "error", server: { host: "127.0.0.1", port: 0, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0];
mkdirSync(OUT, { recursive: true });

/** Clicks every program call row not opened yet; returns how many it opened */
const expandLive = () =>
  [...document.querySelectorAll<HTMLElement>("[data-program-call] > * > [data-disclosure-header] > [data-disclosure-row]")].filter((row) => {
    if (row.dataset.parityOpened || row.getAttribute("aria-expanded") === "true") return false;
    row.dataset.parityOpened = "1";
    row.click();
    return true;
  }).length;

try {
  for (const name of BROWSERS)
    for (const theme of THEMES) {
      const browser = await pw[name].launch({ headless: true, ...(name === "chromium" ? { executablePath: process.env.CHROME ?? "/home/hx/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" } : {}) });
      const dir = join(OUT, `${name}-${theme}-raw`);
      const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, colorScheme: theme, locale: "zh-CN", timezoneId: "Asia/Singapore", recordVideo: { dir, size: VIEW } });
      const page = await ctx.newPage();
      await page.goto(`${base}site/parity-stream.html?theme=${theme}&auto=0`, { waitUntil: "networkidle", timeout: 90_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(800);
      const t0 = Date.now();
      await page.evaluate(() => (window as unknown as { hxStart: () => void }).hxStart());
      let doneAt = 0;
      while (Date.now() - t0 < 90_000) {
        await page.waitForTimeout(150);
        await page.evaluate(expandLive);
        if (!doneAt && (await page.locator("[data-slot='turn-header']").count())) doneAt = Date.now() - t0;
        if (doneAt && Date.now() - t0 > doneAt + 2500) break;
      }
      await page.screenshot({ path: join(OUT, `${name}-${theme}-end.png`) });
      const video = page.video();
      await ctx.close();
      await browser.close();
      renameSync(await video.path(), join(OUT, `${name}-${theme}.webm`));
      writeFileSync(join(OUT, `${name}-${theme}.json`), JSON.stringify({ sendAt: 0, doneAt }, null, 1));
      console.log(`${name} ${theme} done at ${doneAt} ms`);
    }
} finally {
  await server.close();
}
