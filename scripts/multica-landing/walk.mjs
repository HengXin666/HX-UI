// Walks every state of states.mjs in zh-Hans at one width: baseline shots (light + dark), the light DOM snapshot, and the edges between states
//   WIDTH=1440 [ONLY=issues,issue] node scripts/multica-landing/walk.mjs
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { open, APP, OUT, settle, api } from './lib.mjs';
import { states } from './states.mjs';
const W = Number(process.env.WIDTH || 1440);
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const log = (...a) => console.log(`[${W}]`, ...a);

const { get, listOf, profile } = api();
const req = (_, path) => get(path);
const issues = listOf(await req('GET', '/api/issues?limit=200'), 'issues');
const byTitle = t => issues.find(i => i.title.startsWith(t))?.identifier;
const agents = listOf(await req('GET', '/api/agents'), 'agents');
const members = listOf(await req('GET', `/api/workspaces/${profile.workspace_id}/members`), 'members');
const sessions = listOf(await req('GET', '/api/chat/sessions'), 'sessions');
const L = async (path, k) => listOf(await req('GET', path), k);
const projects = await L('/api/projects', 'projects'), squads = await L('/api/squads', 'squads'), autopilots = await L('/api/autopilots', 'autopilots');
const docs = (await req('GET', '/api/docs')).docs ?? [], skills = await L('/api/skills', 'skills');
const ids = {
  boardBug: byTitle('Board columns jump'), running: byTitle('Fixture: agent task in progress'), review: byTitle('Inbox: group notifications'),
  issues: issues.map(i => i.identifier), agents: agents.map(a => a.id), members: members.map(m => m.id), sessions: sessions.map(s => s.id),
  projects: projects.map(x => x.id), squads: squads.map(x => x.id), autopilots: autopilots.map(x => x.id), docs: docs.map(x => x.id), skills: skills.map(x => x.id),
};
const all = states(ids).filter(s => !(s.mobile && W >= 768) && !(s.wide && W < 768));
const key = s => s.url + '|' + JSON.stringify(s.steps);
const byKey = new Map(all.map(s => [key(s), s.name]));
const parentOf = s => (s.steps.length ? byKey.get(s.url + '|' + JSON.stringify(s.steps.slice(0, -1))) : null);

function loc(p, spec) {
  if (spec.css) return p.locator(spec.css).first();
  if (spec.t) return p.getByText(new RegExp(spec.t)).first();
  const re = new RegExp(spec.n);
  const roles = (spec.role || 'button|tab|link|menuitem|menuitemradio|menuitemcheckbox|radio|option|combobox').split('|');
  return p.locator(roles.map(r => `role=${r}[name=/${spec.n.replace(/\//g, '\\/')}/]`).join(' >> visible=true , ')).first();
}
async function find(p, spec) {
  if (spec.css || spec.t) return loc(p, spec);
  const re = new RegExp(spec.n);
  for (const r of (spec.role || 'button|tab|link|menuitem|menuitemradio|menuitemcheckbox|radio|option|combobox').split('|')) {
    const l = p.getByRole(r, { name: re });
    const n = await l.count();
    for (let i = 0; i < n; i++) if (await l.nth(i).isVisible()) return l.nth(i);
  }
  throw new Error('no control ' + spec.n);
}
async function step(p, st, edge) {
  const [kind, a, b] = st;
  if (kind === 'key') { if (edge) edge.key = a; await p.keyboard.press(a); await p.waitForTimeout(800); return; }
  if (kind === 'scroll') { await p.evaluate(y => { const els = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); els.sort((x, z) => z.clientHeight * z.clientWidth - x.clientHeight * x.clientWidth); (els[0] || document.scrollingElement).scrollTop = y; }, a); await p.waitForTimeout(400); return; }
  const el = await find(p, a);
  if (edge) edge.path = await el.evaluate(e => { const out = []; while (e && e !== document.body) { out.unshift([...e.parentNode.children].filter(c => !c.matches('script, noscript, next-route-announcer, iframe, link[rel=preload]')).indexOf(e)); e = e.parentNode; } return out; });
  if (kind === 'type') { if (edge) edge.text = b; await el.fill(b); await p.waitForTimeout(500); return; }
  await el.hover({ timeout: 2000 }).catch(() => {});
  await el.click({ timeout: 3000 }).catch(() => el.click({ force: true, timeout: 3000 }));
  await settle(p, 700);
}

// the DOM as rendered: body markup, html / body classes, scroll offsets, canvases as images, and the urls it needs
const snapshot = p => p.evaluate(() => {
  const pathOf = e => { const out = []; while (e && e !== document.body) { out.unshift([...e.parentNode.children].filter(c => !c.matches('script, noscript, next-route-announcer, iframe, link[rel=preload]')).indexOf(e)); e = e.parentNode; } return out; };
  const scroll = [];
  for (const e of document.body.querySelectorAll('*')) if (e.scrollTop || e.scrollLeft) scroll.push([pathOf(e), e.scrollTop, e.scrollLeft]);
  const clone = document.body.cloneNode(true);
  const liveAll = document.body.querySelectorAll('*'), cloneAll = clone.querySelectorAll('*');
  liveAll.forEach((e, i) => {
    if (e.localName === 'input') { if (e.checked) cloneAll[i].setAttribute('checked', ''); else cloneAll[i].removeAttribute('checked'); if (e.value && !/^(checkbox|radio|file|password)$/.test(e.type)) cloneAll[i].setAttribute('value', e.value); }
    if (e.localName === 'textarea' && e.value) cloneAll[i].textContent = e.value;
    if (e.localName === 'option') cloneAll[i].toggleAttribute('selected', e.selected);
  });
  liveAll.forEach((e, i) => { if (!e.shadowRoot) return; const sp = document.createElement('span'); for (const a of e.attributes) sp.setAttribute(a.name, a.value); sp.setAttribute('data-mz-shadow', e.tagName.toLowerCase()); const r = e.getBoundingClientRect(); if (r.height) sp.setAttribute('style', `${e.getAttribute('style') || ''};display:inline-flex;align-items:center;justify-content:flex-end;height:${r.height}px;min-width:${r.width}px;white-space:nowrap`); const tw = document.createTreeWalker(e.shadowRoot, NodeFilter.SHOW_TEXT); let txt = ''; while (tw.nextNode()) if (!tw.currentNode.parentElement?.closest('[inert], style')) txt += tw.currentNode.data; sp.textContent = txt.trim() || e.getAttribute('aria-label') || ''; cloneAll[i].replaceWith(sp); });
  const live = document.body.querySelectorAll('canvas'), copies = clone.querySelectorAll('canvas');
  copies.forEach((c, i) => { const img = document.createElement('img'); try { img.src = live[i].toDataURL(); } catch {} img.setAttribute('style', c.getAttribute('style') || ''); img.className = c.className; img.width = live[i].width; img.height = live[i].height; c.replaceWith(img); });
  clone.querySelectorAll('script, noscript, next-route-announcer, iframe, link[rel=preload]').forEach(e => e.remove());
  const vals = [];
  document.body.querySelectorAll('input, textarea').forEach(e => { if (e.value) vals.push([pathOf(e), e.value]); });
  return { html: clone.innerHTML, htmlClass: document.documentElement.className, htmlStyle: document.documentElement.getAttribute('style') || '', bodyClass: document.body.className, bodyStyle: document.body.getAttribute('style') || '', scroll, vals, url: location.pathname + location.search, title: document.title };
});

mkdirSync(`${OUT}snap/${W}`, { recursive: true });
for (const t of ['light', 'dark']) mkdirSync(`${OUT}shots/${t}-${W}`, { recursive: true });
const { browser, ctx } = await open({ width: W });
const anon = await open({ width: W, anon: true });
const anonCtx = anon.ctx;
const page = await ctx.newPage();
page.on('pageerror', e => log('pageerror', e.message.slice(0, 120)));
const edgesFile = `${OUT}edges-${W}.json`;
const edges = existsSync(edgesFile) && ONLY ? JSON.parse(readFileSync(edgesFile, 'utf8')) : {};
const report = { ok: [], fail: [] };
const pathJs = e => { const out = []; while (e && e !== document.body) { out.unshift([...e.parentNode.children].filter(c => !c.matches('script, noscript, next-route-announcer, iframe, link[rel=preload]')).indexOf(e)); e = e.parentNode; } return out; };
await page.goto(APP + '/northwind/issues', { waitUntil: 'domcontentloaded' }); await settle(page, 1500);
const LS = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
for (const s of all) {
  if (ONLY && !ONLY.has(s.name)) continue;
  const p = s.anon ? await anonCtx.newPage() : page;
  try {
    await p.emulateMedia({ colorScheme: 'light' });
    await p.goto(APP + s.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await settle(p, 1500);
    const edge = { to: s.name };
    for (let i = 0; i < s.steps.length; i++) await step(p, s.steps[i], i === s.steps.length - 1 ? edge : null);
    for (const [spec, to] of s.go || []) { const el = await find(p, spec).catch(() => null); if (el) (edges[s.name] ||= {})[to] = { path: await el.evaluate(pathJs) }; }
    const par = parentOf(s);
    if (par) { (edges[par] ||= {})[s.name] = { path: edge.path, key: edge.key, text: edge.text }; }
    const snap = await snapshot(p);
    writeFileSync(`${OUT}snap/${W}/${s.name}.json`, JSON.stringify({ name: s.name, parent: par, ...snap }));
    await p.mouse.move(W - 2, 2);
    await p.screenshot({ path: `${OUT}shots/light-${W}/${s.name}.png` });
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}shots/dark-${W}/${s.name}.png` });
    await p.emulateMedia({ colorScheme: 'light' });
    if (s.restore) for (const st of s.restore) await step(p, st).catch(e => log('restore', s.name, e.message.slice(0, 80)));
    report.ok.push(s.name);
  } catch (e) {
    report.fail.push(`${s.name}: ${e.message.split('\n')[0].slice(0, 160)}`);
    await p.screenshot({ path: `${OUT}shots/light-${W}/${s.name}.FAILED.png` }).catch(() => {});
  }
  await p.keyboard.press('Escape').catch(() => {});
  if (s.anon) await p.close();
  else await p.evaluate(ls => { localStorage.clear(); for (const [k, v] of JSON.parse(ls)) localStorage.setItem(k, v); }, LS).catch(() => {});
}
writeFileSync(edgesFile, JSON.stringify(edges, null, 1));
writeFileSync(`${OUT}report-${W}.json`, JSON.stringify({ ids, ...report }, null, 1));
log('ok', report.ok.length, 'FAIL', report.fail.length, '\n' + report.fail.join('\n'));
await browser.close();
await anon.browser.close();
