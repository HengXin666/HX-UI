// Collects every stylesheet Multica loads on the walked urls (in load order), the fonts and images they or the snapshots need
// Writes out/assets/multica.css (urls rewritten to __MZ__/media/<file>) and out/assets/media/*
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { open, APP, OUT, settle } from './lib.mjs';
mkdirSync(`${OUT}assets/media`, { recursive: true });
const snaps = readdirSync(`${OUT}snap/1440`).map(f => JSON.parse(readFileSync(`${OUT}snap/1440/${f}`, 'utf8')));
const urls = [...new Set(snaps.map(s => s.url)), '/login'];
const { browser, ctx } = await open();
const p = await ctx.newPage();
const sheets = [];
const seen = new Set();
for (const u of urls) {
  await p.goto(APP + u, { waitUntil: 'domcontentloaded' }); await settle(p, 1200);
  const list = await p.evaluate(() => [...document.querySelectorAll('link[rel=stylesheet], style')].map(e => (e.tagName === 'LINK' ? { href: e.href } : { text: e.textContent, id: e.id || e.getAttribute('data-n-href') || '' })));
  for (const s of list) { const k = s.href || s.text; if (!seen.has(k)) { seen.add(k); sheets.push({ ...s, from: u }); } }
}
const media = new Map();
const fetchBin = async url => { const r = await p.request.get(url); if (!r.ok()) throw new Error(url + ' ' + r.status()); return r.body(); };
const mediaName = url => { const u = new URL(url, APP); const base = u.pathname.split('/').filter(Boolean).slice(-2).join('-').replace(/[^\w.-]/g, '_'); if (!media.has(u.href)) media.set(u.href, base); return media.get(u.href); };
let css = '';
for (const s of sheets) {
  let text = s.href ? (await (await p.request.get(s.href)).text()) : s.text;
  const base = s.href || APP + '/';
  text = text.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => (u.startsWith('data:') || u.startsWith('#') ? m : `url(__MZ__/media/${mediaName(new URL(u, base).href)})`));
  text = text.replace(/\/\*# sourceMappingURL=[^*]*\*\//g, '');
  css += `/* ${s.href ? new URL(s.href).pathname : 'inline ' + (s.id || s.from)} */\n${text}\n`;
}
for (const sn of snaps) for (const m of sn.html.matchAll(/src="(\/[^"]+)"/g)) mediaName(APP + m[1]);
for (const [url, name] of media) writeFileSync(`${OUT}assets/media/${name}`, await fetchBin(url));
writeFileSync(`${OUT}assets/multica.css`, css);
writeFileSync(`${OUT}assets/media.json`, JSON.stringify(Object.fromEntries([...media].map(([u, n]) => [new URL(u).pathname, n])), null, 1));
console.log('sheets', sheets.length, 'css', css.length, 'media', media.size);
await browser.close();
