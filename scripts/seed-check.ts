/**
 * seed 皮肤的纯函数自检 (src/hooks/seed-theme.ts) 与 seed.css 的一致性.  Run: node scripts/seed-check.ts
 * 覆盖: hex 解析与 OKLab 混色 (预乘 alpha), 三色扩 14 seed, seed.css 里的默认 seed 与 seedsFrom3 一致, 推导出的令牌与 seed.css 声明的一一对应,
 * 对比度 (默认两套, v4 原型 8 个预设在对比度 0 / 0.5 / 1 下都达标), 输入变量.
 * 浏览器里 color-mix 的计算值与 deriveSeedTokens 的差别在文档站 #/ui/seed-skin 里看.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { join } from "node:path";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); }
  catch (e) {
    if (spec.startsWith(".") && !/\\.[cm]?[jt]sx?$/.test(spec)) return next(spec + ".ts", ctx);
    throw e;
  }
}`),
);

const s = await import("../src/hooks/seed-theme.ts");
const { THEME_SKINS } = await import("../src/hooks/theme-script.ts");
const CSS = readFileSync(join(import.meta.dirname, "../src/styles/seed.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/* HX-AIOA v4 外观原型的 8 个预设 (底, 前景, 强调色), 主题插件 T1 的出发点 */
const PRESETS: Record<string, [string, string, string]> = {
  默认: ["#17181A", "#E6E6E3", "#5ED3C3"],
  Nord: ["#2E3440", "#ECEFF4", "#88C0D0"],
  "Tokyo Night": ["#1A1B26", "#C0CAF5", "#7AA2F7"],
  "Ocean Dusk": ["#0F172A", "#E2E8F0", "#A78BFA"],
  "Gruvbox Material": ["#282828", "#D4BE98", "#A9B665"],
  "One Dark Pro": ["#282C34", "#ABB2BF", "#61AFEF"],
  Vesper: ["#101010", "#FFFFFF", "#FFC799"],
  Monokai: ["#272822", "#F8F8F2", "#A6E22E"],
};

let passed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${e instanceof Error ? (e.stack ?? e.message) : String(e)}`);
    process.exit(1);
  }
}

/** seed.css 里某条规则声明的变量; 选择器以 * 结尾时按开头匹配, 否则整串相等 */
function declared(selector: string): Record<string, string> {
  for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    if (selector.endsWith("*") ? !sel.startsWith(selector.slice(0, -1)) : sel !== selector) continue;
    return Object.fromEntries([...m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
  }
  return {};
}

const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

check("parseHex / toHex: 3 / 4 / 6 / 8 位, 大小写, 非法值抛错", () => {
  assert.equal(s.mixOklab("#ABC", 1, "#000"), "#aabbcc");
  assert.equal(s.mixOklab("#FFFFFF80", 1, "#000"), "#ffffff80");
  assert.ok(s.isSeedColor("#12abEF") && s.isSeedColor("#12abef80"));
  assert.ok(!s.isSeedColor("#abc") && !s.isSeedColor("red") && !s.isSeedColor("#12345g"));
  assert.throws(() => s.seedsFrom3({ bg: "rgb(0 0 0)", fg: "#fff", accent: "#0af" }));
});

check("mixOklab: 黑白各半是 OKLab L 0.5 的中灰; 和 transparent 混只降 alpha; 端点等于原色", () => {
  assert.equal(s.mixOklab("#000000", 0.5, "#ffffff"), "#636363");
  assert.equal(s.mixOklab("#e6e6e3", 0.07, s.TRANSPARENT), "#e6e6e312");
  assert.equal(s.mixOklab("#5ed3c3", 0, "#17181a"), "#17181a");
  assert.equal(s.mixOklab("#5ed3c3", 1, "#17181a"), "#5ed3c3");
});

check("contrastRatio: 黑白 21, 同色 1, 半透明先叠在底上", () => {
  assert.equal(Math.round(s.contrastRatio("#000000", "#ffffff") * 10) / 10, 21);
  assert.equal(s.contrastRatio("#777777", "#777777"), 1);
  assert.equal(s.contrastRatio("#ffffff00", "#000000"), 1);
});

check("onAccent: 亮强调色上用深字, 暗强调色上用浅字, 都过 4.5", () => {
  for (const a of ["#5ed3c3", "#ffc799", "#a6e22e", "#0b7d70", "#3b5bdb", "#b3261e"]) {
    assert.ok(s.contrastRatio(s.onAccent(a), a) >= 4.5, `${a} -> ${s.onAccent(a)}`);
  }
  assert.ok(s.hexOklch(s.onAccent("#5ed3c3")).l < 0.3);
  assert.ok(s.hexOklch(s.onAccent("#0b7d70")).l > 0.9);
});

check("seedsFrom3: 14 个键齐全, 深色里 canvas = 侧栏 = bg, 内容面比 canvas 亮一级, 卡片再亮一级", () => {
  const d = s.seedsFrom3({ bg: "#17181A", fg: "#E6E6E3", accent: "#5ED3C3" });
  assert.deepEqual(Object.keys(d).sort(), [...s.SEED_KEYS].sort());
  assert.equal(d.canvas, "#17181a");
  assert.equal(d.sidebar, d.canvas);
  const L = (x: string) => s.hexOklch(x).l;
  assert.ok(L(d.canvas) < L(d.sheet) && L(d.sheet) < L(d.card));
  assert.equal(s.seedModeOf("#17181a"), "dark");
  assert.equal(s.seedModeOf("#fafaf9"), "light");
  const l = s.seedsFrom3({ bg: "#fafaf9", fg: "#1c1d1f", accent: "#0b7d70" });
  assert.equal(l.sheet, "#fafaf9");
  assert.ok(L(l.canvas) < L(l.sheet) && L(l.sheet) < L(l.card));
});

check("seedsFrom3: 对比度越高, 内容面离底越远, 描边越实; 越界钳到 0..1", () => {
  const input = { bg: "#17181A", fg: "#E6E6E3", accent: "#5ED3C3" };
  const lo = s.seedsFrom3(input, 0), hi = s.seedsFrom3(input, 1);
  assert.ok(s.hexOklch(lo.sheet).l < s.hexOklch(hi.sheet).l);
  assert.ok(s.hexOklch(lo.border).alpha < s.hexOklch(hi.border).alpha);
  assert.deepEqual(s.seedsFrom3(input, 7), hi);
  assert.deepEqual(s.seedsFrom3(input, Number.NaN), s.seedsFrom3(input));
});

check("默认 seed: 深色优先 = v4 默认预设经 seedsFrom3; seed.css 的 --hx-seed-d-* 与之逐项一致", () => {
  assert.deepEqual(s.SEED_DEFAULTS.dark, s.seedsFrom3({ bg: "#17181A", fg: "#E6E6E3", accent: "#5ED3C3" }, 0.5, "dark"));
  const light = declared('[data-skin="seed"]'), dark = declared(".dark[data-skin*");
  for (const k of s.SEED_KEYS) {
    assert.equal(light[`hx-seed-d-${kebab(k)}`], s.SEED_DEFAULTS.light[k], `light ${k}`);
    assert.equal(dark[`hx-seed-d-${kebab(k)}`], s.SEED_DEFAULTS.dark[k], `dark ${k}`);
  }
});

check("推导: deriveSeedTokens 的每个令牌 seed.css 都声明了, seed.css 推导块里也没有它不认识的令牌", () => {
  const rule = declared('[data-skin="seed"], .dark*');
  const css = Object.keys(rule).filter((k) => !/^(hx-s-|hx-k$|radius$|font-sans$)/.test(k)).sort();
  assert.deepEqual(css, Object.keys(s.deriveSeedTokens(s.SEED_DEFAULTS.dark)).sort());
  for (const k of s.SEED_KEYS) assert.ok(rule[`hx-s-${kebab(k)}`]?.includes(s.SEED_VARS[k]), `输入 ${s.SEED_VARS[k]}`);
  assert.equal(rule["hx-k"], `var(${s.SEED_CONTRAST_VAR}, 0.5)`);
});

check("推导块写在 <html> 上也生效: 带 :root[data-skin=\"seed\"][data-skin] (0,3,0), 高过 :root / .dark / .dark[data-theme] (seed.css 排在它们前面)", () => {
  const sel = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => m[1].trim()).find((x) => x.startsWith('[data-skin="seed"], .dark'));
  assert.ok(sel, "推导块");
  assert.ok(sel!.split(",").map((x) => x.trim()).includes(':root[data-skin="seed"][data-skin]'), sel);
});

check("推导: 对比度 0.5 时次文字就是 seed, 面与语义色直给, 半透明的只有交互底与线", () => {
  const seeds = s.SEED_DEFAULTS.dark;
  const t = s.deriveSeedTokens(seeds);
  assert.equal(t["muted-foreground"], seeds.textMuted);
  assert.equal(t.background, seeds.sheet);
  assert.equal(t.canvas, seeds.canvas);
  assert.equal(t.info, seeds.link);
  assert.equal(t.destructive, seeds.danger);
  const alpha = Object.entries(t).filter(([, v]) => v.length === 9).map(([k]) => k).sort();
  assert.deepEqual(alpha, ["accent", "border", "brand-soft", "hx-border-strong", "hx-border-subtle", "hx-hover", "hx-selected", "input", "sidebar-accent", "sidebar-border"]);
  const hi = s.deriveSeedTokens(seeds, 1), lo = s.deriveSeedTokens(seeds, 0);
  assert.ok(s.contrastRatio(hi["muted-foreground"], seeds.sheet) > s.contrastRatio(lo["muted-foreground"], seeds.sheet));
});

check("themeContrast: 默认两套达标; v4 的 8 个预设在对比度 0 / 0.5 / 1 下全部达标", () => {
  for (const m of ["dark", "light"] as const) assert.ok(s.themeContrast(s.SEED_DEFAULTS[m]).ok, m);
  for (const [name, [bg, fg, accent]] of Object.entries(PRESETS)) {
    for (const k of [0, 0.5, 1]) {
      const r = s.themeContrast(s.seedsFrom3({ bg, fg, accent }, k), k);
      assert.ok(r.ok, `${name} @${k}: ${r.checks.filter((c) => !c.ok).map((c) => `${c.name} ${c.ratio}`).join(", ")}`);
    }
  }
});

check("themeContrast: 能抓到不达标的主题 (浅灰字在白底上)", () => {
  const bad = { ...s.SEED_DEFAULTS.light, text: "#bbbbbb", textMuted: "#dddddd" };
  const r = s.themeContrast(bad);
  assert.ok(!r.ok);
  assert.ok(r.checks.some((c) => c.name === "text/sheet" && !c.ok));
  assert.equal(r.failed, r.checks.filter((c) => !c.ok).length);
});

check("seedVars: 14 个 --hx-seed-* 加 --hx-contrast, 值规范成小写 hex, 对比度钳到 0..1", () => {
  const v = s.seedVars({ ...s.SEED_DEFAULTS.dark, accent: "#5ED3C3" }, 2);
  assert.equal(Object.keys(v).length, 15);
  assert.equal(v["--hx-seed-text-muted"], s.SEED_DEFAULTS.dark.textMuted);
  assert.equal(v["--hx-seed-accent"], "#5ed3c3");
  assert.equal(v["--hx-contrast"], "1");
  assert.ok(THEME_SKINS.includes("seed"));
});

console.log(`\n${passed} checks passed`);
