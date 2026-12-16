// Packs the walked snapshots of one width into <dest>/<width>.json: shared subtrees stored once (<mz-ref k>), asset urls rewritten to __MZ__/media
//   node scripts/multica-landing/build-data.mjs [width...]   (writes site/public/landing/multica)
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { pw, CHROME, OUT, PUBLIC } from './lib.mjs';
const dest = process.env.MZ_DEST || PUBLIC;
const ws = process.argv.slice(2);
const widths = ws.length ? ws.map(Number) : [1440, 820, 390];
const media = JSON.parse(readFileSync(`${OUT}assets/media.json`, 'utf8'));
mkdirSync(dest, { recursive: true });
const browser = await pw.chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage();
for (const W of widths) {
  const edges = JSON.parse(readFileSync(`${OUT}edges-${W}.json`, 'utf8'));
  const snaps = readdirSync(`${OUT}snap/${W}`).sort().map(f => JSON.parse(readFileSync(`${OUT}snap/${W}/${f}`, 'utf8')));
  for (const s of snaps) s.html = s.html.replace(/(src|href)="(\/[^"]+)"/g, (m, a, u) => (media[u] ? `${a}="__MZ__/media/${media[u]}"` : m));
  const packed = await page.evaluate(({ snaps, MIN }) => {
    const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
    const RAW = /^(style|script|xmp|iframe|noembed|noframes|plaintext)$/i;
    const esc = t => t.replace(/&/g, '&amp;').replace(/\u00a0/g, '&nbsp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const shell = el => { const o = el.cloneNode(false).outerHTML; if (VOID.test(el.localName) && el.namespaceURI === 'http://www.w3.org/1999/xhtml') return [o, '']; const end = `</${el.localName}>`; return o.endsWith(end) ? [o.slice(0, -end.length), end] : [o, '']; };
    const hashStr = s => { let a = 0x811c9dc5, b = 0x12345; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) + 1; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
    const info = new Map(); // el -> { h, len }
    const count = new Map(); // h -> occurrences
    const text = (n, parent) => (n.nodeType === 3 ? (RAW.test(parent.localName) ? n.data : esc(n.data)) : n.nodeType === 8 ? `<!--${n.data}-->` : '');
    const hashEl = el => {
      const [a, z] = shell(el); let parts = a, len = a.length + z.length;
      const kids = el.localName === 'template' ? el.content.childNodes : el.childNodes;
      for (const c of kids) { if (c.nodeType === 1) { const i = hashEl(c); parts += '#' + i.h; len += i.len; } else { const t = text(c, el); parts += t; len += t.length; } }
      const h = hashStr(parts + z); info.set(el, { h, len }); count.set(h, (count.get(h) || 0) + 1); return info.get(el);
    };
    const roots = snaps.map(s => { const t = document.createElement('template'); t.innerHTML = s.html; for (const c of t.content.children) hashEl(c); return t; });
    const dict = {}, ids = new Map();
    const emit = el => {
      const i = info.get(el);
      if (i.len >= MIN && count.get(i.h) > 1) { if (!ids.has(i.h)) { const k = ids.size.toString(36); ids.set(i.h, k); dict[k] = build(el); } return `<mz-ref k="${ids.get(i.h)}"></mz-ref>`; }
      return build(el);
    };
    const inner = el => { let s = ''; for (const c of el.localName === 'template' ? el.content.childNodes : el.childNodes) s += c.nodeType === 1 ? emit(c) : text(c, el); return s; };
    const build = el => { const [a, z] = shell(el); return a + inner(el) + z; };
    const out = {};
    roots.forEach((t, n) => { let s = ''; for (const c of t.content.childNodes) s += c.nodeType === 1 ? emit(c) : text(c, t); out[snaps[n].name] = s; });
    // proof: expanding gives back what the browser serializes for the snapshot
    const memo = {}; const ex = k => (memo[k] ??= dict[k].replace(/<mz-ref k="(\w+)"><\/mz-ref>/g, (_, j) => ex(j)));
    const bad = snaps.filter((s, n) => out[s.name].replace(/<mz-ref k="(\w+)"><\/mz-ref>/g, (_, j) => ex(j)) !== roots[n].innerHTML).map(s => s.name);
    return { out, dict, bad };
  }, { snaps, MIN: 300 });
  // each click edge also carries the control's label, so the same control on a sibling screen leads to the same place
  const labels = await page.evaluate(({ snaps, edges }) => {
    const out = {};
    for (const s of snaps) {
      const es = edges[s.name]; if (!es) continue;
      const t = document.createElement('template'); t.innerHTML = s.html;
      for (const [to, e] of Object.entries(es)) {
        if (!e.path) continue;
        let el = { children: t.content.children };
        for (const i of e.path) el = el?.children?.[i];
        if (!el?.getAttribute) continue;
        const label = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (label) (out[s.name] ||= {})[to] = label;
      }
    }
    return out;
  }, { snaps, edges });
  for (const [from, m] of Object.entries(labels)) for (const [to, l] of Object.entries(m)) edges[from][to].label = l;
  if (packed.bad.length) console.log(W, 'roundtrip mismatch', packed.bad);
  const states = {}, urls = {};
  for (const s of snaps) {
    states[s.name] = { url: s.url, parent: s.parent, title: s.title, bodyClass: s.bodyClass, bodyStyle: s.bodyStyle, scroll: s.scroll, html: packed.out[s.name] };
    if (!s.parent && !urls[s.url]) urls[s.url] = s.name;
  }
  const htmlClass = snaps.find(s => s.name === 'issues')?.htmlClass ?? '';
  const json = JSON.stringify({ v: 1, width: W, htmlClass, urls, edges, dict: packed.dict, states });
  writeFileSync(`${dest}/${W}.json`, json);
  const raw = snaps.reduce((n, s) => n + s.html.length, 0);
  console.log(W, 'states', snaps.length, 'raw', (raw / 1e6).toFixed(1), 'MB -> packed', (json.length / 1e6).toFixed(2), 'MB, dict', Object.keys(packed.dict).length);
}
await browser.close();
// styles (urls relative to the css file), the fonts and images they use, and Multica's LICENSE beside them
writeFileSync(`${dest}/multica.css`, readFileSync(`${OUT}assets/multica.css`, 'utf8').replaceAll('__MZ__/', ''));
rmSync(`${dest}/media`, { recursive: true, force: true });
cpSync(`${OUT}assets/media`, `${dest}/media`, { recursive: true });
cpSync(`${process.env.MULTICA_SRC || `${process.env.HOME}/.cache/hx-parity/multica`}/LICENSE`, `${dest}/LICENSE`);
