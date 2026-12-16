// Shared helpers of the Multica landing capture: headless Chromium against a local Multica v0.16.0 self-host, UI in zh-Hans
// Env: PLAYWRIGHT_CORE (playwright-core folder), CHROME (browser binary), APP (web origin), PROFILE (dev-fixtures profile json), MZ_OUT (output folder)
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
export const pw = require(process.env.PLAYWRIGHT_CORE || '/data/library/img-to-react/web/node_modules/playwright-core');
export const CHROME = process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
export const APP = process.env.APP || 'http://127.0.0.1:38130';
export const OUT = process.env.MZ_OUT || fileURLToPath(new URL('../../.tmp-check/parity/multica-zh/out/', import.meta.url));
export const PUBLIC = fileURLToPath(new URL('../../site/public/landing/multica/', import.meta.url));
const STATE = '/tmp/multica-zh-state.json';
const H = w => (w === 390 ? 844 : 900);

/** Read-only API client over the dev-fixtures profile (token + workspace) the demo seed wrote */
export function api() {
  const profile = JSON.parse(readFileSync(process.env.PROFILE || '/tmp/multica-parity-profiles/northwind/config.json', 'utf8'));
  const get = async path => {
    const r = await fetch(profile.server_url + path, { headers: { Authorization: `Bearer ${profile.token}`, 'X-Workspace-ID': profile.workspace_id } });
    if (!r.ok) throw new Error(`GET ${path} -> ${r.status}`);
    return r.json();
  };
  return { get, profile, listOf: (r, k) => (Array.isArray(r) ? r : r?.[k] ?? r?.items ?? r?.data ?? []) };
}

// Multica polls, so networkidle never comes: wait until no skeleton shows and the text stops changing
export async function settle(p, ms = 900) {
  await p.waitForFunction(() => {
    const w = window; const t = document.body.innerText.length + ':' + document.querySelectorAll('[data-slot=skeleton]').length;
    const ok = w.__mzLast === t && !document.querySelector('[data-slot=skeleton]') && document.body.innerText.length > 80; w.__mzLast = t; return ok;
  }, null, { polling: 300, timeout: Math.max(ms * 4, 3000) }).catch(() => {});
  await p.waitForTimeout(Math.min(ms, 400));
}

// The UI language comes from the multica-locale cookie; the account's own language stays unset, so nothing on the server changes
async function login(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  await ctx.addCookies([{ name: 'multica-locale', value: 'zh-Hans', url: APP }]);
  const p = await ctx.newPage();
  await p.goto(APP + '/login', { waitUntil: 'networkidle' });
  await p.getByRole('textbox').first().fill(process.env.MZ_EMAIL || 'mira@northwind.dev');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1500);
  const otp = p.locator('input[autocomplete="one-time-code"], input[inputmode="numeric"]');
  const code = process.env.MZ_CODE || '888888';
  if ((await otp.count()) > 1) { for (let i = 0; i < 6; i++) await otp.nth(i).fill(code[i]); }
  else await ((await otp.count()) ? otp.first() : p.getByRole('textbox').first()).fill(code);
  await p.keyboard.press('Enter').catch(() => {});
  await p.waitForURL(u => !/\/login/.test(String(u)), { timeout: 20000 });
  await settle(p);
  await ctx.storageState({ path: STATE });
  await ctx.close();
}

export async function open({ width = 1440, theme = 'light', anon = false } = {}) {
  const browser = await pw.chromium.launch({ headless: true, executablePath: CHROME });
  if (!anon && (!existsSync(STATE) || process.env.RELOGIN)) await login(browser);
  const ctx = await browser.newContext({ viewport: { width, height: H(width) }, deviceScaleFactor: 1, colorScheme: theme, storageState: anon ? undefined : STATE, locale: 'zh-CN', timezoneId: 'Asia/Singapore', reducedMotion: 'reduce' });
  await ctx.addCookies([{ name: 'multica-locale', value: 'zh-Hans', url: APP }]);
  return { browser, ctx };
}
