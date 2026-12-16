// Screenshots the HX-UI Multica landing page for each state, the same viewports as the walk: out/hx/<theme>-<width>/<state>.png
//   SITE=http://127.0.0.1:5191/ WIDTH=1440 [THEMES=light,dark] [ONLY=issues] node scripts/multica-landing/shoot.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { pw, CHROME, OUT, PUBLIC } from './lib.mjs';
const SITE = process.env.SITE || 'http://127.0.0.1:5191/';
const W = Number(process.env.WIDTH || 1440);
const THEMES = (process.env.THEMES || 'light,dark').split(',');
const pack = JSON.parse(readFileSync(process.env.PACK || `${PUBLIC}${W}.json`, 'utf8'));
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const baseOf = n => { while (pack.states[n].parent) n = pack.states[n].parent; return n; };
const hashOf = n => { const b = pack.states[baseOf(n)]; return '#/landing/multica' + b.url + (baseOf(n) === n ? '' : (b.url.includes('?') ? '&' : '?') + 'view=' + encodeURIComponent(n)); };
const names = Object.keys(pack.states).filter(n => !ONLY || ONLY.has(n));
const browser = await pw.chromium.launch({ headless: true, executablePath: CHROME });
for (const theme of THEMES) {
  mkdirSync(`${OUT}hx/${theme}-${W}`, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 }, deviceScaleFactor: 1, colorScheme: theme, reducedMotion: 'reduce', locale: 'zh-CN' });
  await ctx.addInitScript(t => localStorage.setItem('hx-docs-theme', JSON.stringify({ mode: t })), theme);
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 160)));
  let first = true;
  for (const n of names) {
    if (first) { await p.goto(SITE + hashOf(n), { waitUntil: 'load' }); first = false; } else await p.evaluate(h => { location.hash = h; }, hashOf(n));
    await p.waitForFunction(n => { const f = document.querySelector('iframe'); return f?.contentDocument?.documentElement.dataset.mzState === n && f.contentDocument.fonts.status === 'loaded'; }, n, { timeout: 20000 }).catch(() => console.log('timeout', n));
    await p.waitForTimeout(Number(process.env.WAIT || 250));
    await p.mouse.move(W - 2, 2);
    await p.screenshot({ path: `${OUT}hx/${theme}-${W}/${n}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log('shot', names.length * THEMES.length);
