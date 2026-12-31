/**
 * seed 皮肤的纯函数自检 (src/hooks/seed-theme.ts) 与 seed.css 的一致性.  Run: node scripts/seed-check.ts
 * 覆盖: hex 解析与 OKLab 混色 (预乘 alpha), 三色扩 14 seed, seed.css 里的默认 seed 与 seedsFrom3 一致, 推导出的令牌与 seed.css 声明的一一对应,
 * 对比度 (默认两套, v4 原型 8 个预设在对比度 0 / 0.5 / 1 下都达标), 输入变量,
 * 图表 5 色 (固定分类色板, 近灰强调色不再让 5 个系列同色, 每个系列对 sheet >= 3:1, seed.css 的常数与纯函数一致).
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
const THEME_CSS = readFileSync(join(import.meta.dirname, "../src/styles/theme.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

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

/* ---------------- 图表 5 色 ---------------- */

/** HX-AIOA 的默认深色强调色是近灰 #E4E4E7: 2.32.0 里 5 个系列都由强调色转色相得来, 全是同一个灰 */
const GREY = { dark: { bg: "#17181A", fg: "#E6E6E3", accent: "#E4E4E7" }, light: { bg: "#FAFAF9", fg: "#1C1D1F", accent: "#18181B" } };
const oklab = (hex: string) => {
  const { l, c, h } = s.hexOklch(hex);
  return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
};
/** OKLab 欧氏距离; 0.02 左右人眼刚能分清, 图表系列要大得多 */
const deltaE = (x: string, y: string) => Math.hypot(...oklab(x).map((v, i) => v - oklab(y)[i]));
const charts = (t: Record<string, string>) => [1, 2, 3, 4, 5].map((n) => t[`chart-${n}`]);
const minPairDE = (c: string[]) => Math.min(...c.flatMap((x, i) => c.slice(i + 1).map((y) => deltaE(x, y))));
const allThemes = () => [
  ...Object.entries(PRESETS).map(([n, [bg, fg, accent]]) => [n, { bg, fg, accent }] as const),
  ["浅色默认", s.SEED_DEFAULT_INPUT.light] as const,
  ["HX-AIOA 灰 (深)", GREY.dark] as const,
  ["HX-AIOA 灰 (浅)", GREY.light] as const,
];

check("图表: 色板与 default / quiet / multica 皮肤同一组色相; 深色一档就是 theme.css 的暗色值 (chart-1 = 暗色 brand)", () => {
  const lch = (v: string) => v.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/)!.slice(1).map(Number);
  const [p1, ...rest] = s.SEED_CHART_PALETTE;
  /* theme.css 里同一选择器的块合起来 (选择器前可能挂着上一条 @ 规则的尾巴, 取最后一段) */
  const block = (sel: string) => Object.fromEntries([...THEME_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(";").pop()!.trim() === sel).flatMap((m) => [...m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])));
  const themeRoot = block(":root");
  assert.deepEqual(lch(block(".dark").brand), [p1.dark, p1.c, p1.h]);
  rest.forEach((p, i) => assert.deepEqual(lch(themeRoot[`chart-${i + 2}`]), [p.dark, p.c, p.h], `chart-${i + 2}`));
});

check("图表: seed.css 的 --chart-1..5 用的常数与 SEED_CHART_* 一致 (亮度两档, 色度, 色相, 门槛, 底线, 撞色距离)", () => {
  const rule = declared('[data-skin="seed"], .dark*');
  const lift = s.SEED_CHART_LIFT;
  assert.equal(rule["hx-s-chart-on"], `clamp(0, (c - ${s.SEED_CHART_CHROMA_MIN}) * 100000, 1)`);
  assert.equal(rule["hx-s-chart-on-ab"], `clamp(0, (hypot(a, b) - ${s.SEED_CHART_CHROMA_MIN}) * 100000, 1)`);
  assert.equal(rule["hx-s-chart-dk"], "clamp(0, (0.5 - l) * 100000, 1)");
  const [p1, ...rest] = s.SEED_CHART_PALETTE;
  const c1 = rule["chart-1"];
  for (const frag of [`(1 - b * 2) * ${p1.dark}, (l * 2 - 0.5) + ${lift})`, `(1 - b * 2) * ${p1.light}, (l * 2 - 0.5) - ${lift})`, `* ${p1.c})`, `* ${p1.h})`]) assert.ok(c1.includes(frag), `chart-1 缺 ${frag}`);
  rest.forEach((p, i) => {
    const v = rule[`chart-${i + 2}`];
    assert.ok(rule[`hx-s-chart-d${p.h}`]?.startsWith(`min(max(h - ${p.h}, ${p.h} - h)`), `d${p.h}`);
    for (const frag of [`max(${p.dark}, l + ${lift})`, `min(${p.light}, l - ${lift})`, `calc(${p.c} + `, `calc(${p.h} + `, `(${s.SEED_CHART_HUE_GAP} - var(--hx-s-chart-d${p.h}))`, `* ${p.h === 330 ? -55 : p1.h - p.h})`]) {
      assert.ok(v.includes(frag), `chart-${i + 2} 缺 ${frag}`);
    }
  });
});

check("图表: 近灰强调色 (#E4E4E7 / #18181B) 时 5 个系列两两分得清, chart-1 是色板的靛, 不再是强调色的灰 (2.32.0 的回归)", () => {
  for (const m of ["dark", "light"] as const) {
    const seeds = s.seedsFrom3(GREY[m], 0.5, m);
    const c = charts(s.deriveSeedTokens(seeds));
    assert.equal(new Set(c).size, 5, `${m}: ${c.join(" ")}`);
    assert.ok(minPairDE(c) >= 0.08, `${m}: 最近两色 ΔE ${minPairDE(c).toFixed(3)}`);
    const p1 = s.SEED_CHART_PALETTE[0];
    assert.equal(c[0], s.oklchHex(p1[m], p1.c, p1.h), `${m} chart-1`);
    for (const x of c) assert.ok(s.hexOklch(x).c > 0.08, `${m}: ${x} 太灰`);
  }
});

check("图表: 强调色够鲜艳时 chart-1 就是强调色 (8 个预设 + 浅色默认); 门槛按 OKLCH 色度 0.04", () => {
  for (const [name, input] of allThemes().filter(([n]) => !n.startsWith("HX-AIOA"))) {
    const seeds = s.seedsFrom3(input);
    assert.equal(s.deriveSeedTokens(seeds)["chart-1"], seeds.accent, name);
  }
  const sheet = s.SEED_DEFAULTS.dark.sheet, p1 = s.SEED_CHART_PALETTE[0];
  assert.equal(s.seedChartColors(sheet, s.oklchHex(0.75, 0.035, 30))[0], s.oklchHex(p1.dark, p1.c, p1.h), "色度 0.035 不跟");
  assert.equal(s.seedChartColors(sheet, s.oklchHex(0.75, 0.045, 30))[0], s.oklchHex(0.75, 0.045, 30), "色度 0.045 跟");
});

check("图表: 强调色色相撞上色板某色时那一色换成靛; 青绿都近时只换更近的一个", () => {
  const sheet = s.SEED_DEFAULTS.dark.sheet;
  const [p1, teal, amber, , green] = s.SEED_CHART_PALETTE;
  const hue = (x: string) => Math.round(s.hexOklch(x).h);
  const c = charts(s.deriveSeedTokens(s.SEED_DEFAULTS.dark));
  assert.ok(Math.abs(hue(c[1]) - p1.h) <= 2, `默认青强调色: chart-2 ${c[1]} 应换成靛`);
  assert.ok(Math.abs(hue(c[2]) - amber.h) <= 2 && Math.abs(hue(c[4]) - green.h) <= 2);
  const between = (h: number) => s.seedChartColors(sheet, s.oklchHex(0.75, 0.12, h)).map(hue);
  const near = between(165), far = between(178);
  assert.ok(Math.abs(near[4] - p1.h) <= 2 && Math.abs(near[1] - teal.h) <= 2, `165: ${near}`);
  assert.ok(Math.abs(far[1] - p1.h) <= 2 && Math.abs(far[4] - green.h) <= 2, `178: ${far}`);
  const tie = between(170);
  assert.equal([tie[1], tie[4]].filter((x) => Math.abs(x - p1.h) <= 2).length, 1, `170: ${tie}`);
  const grey = s.seedChartColors(sheet, "#e4e4e7").map(hue);
  assert.ok(Math.abs(grey[1] - teal.h) <= 2, "近灰时不换");
});

check(`图表: 每个系列对 sheet >= ${s.SEED_CHART_MIN_CONTRAST}:1, 两两 ΔE >= 0.06 (预设与灰强调色, 对比度 0 / 0.5 / 1)`, () => {
  for (const [name, input] of allThemes()) {
    for (const k of [0, 0.5, 1]) {
      const seeds = s.seedsFrom3(input, k);
      const c = charts(s.deriveSeedTokens(seeds, k));
      for (const x of c) assert.ok(s.contrastRatio(x, seeds.sheet) >= s.SEED_CHART_MIN_CONTRAST, `${name} @${k}: ${x} 对 ${seeds.sheet} ${s.contrastRatio(x, seeds.sheet).toFixed(2)}`);
      assert.ok(minPairDE(c) >= 0.06, `${name} @${k}: ${c.join(" ")} 最近 ${minPairDE(c).toFixed(3)}`);
    }
  }
});

check(`图表: 底线对任意灰度 sheet 都成立 (L 0..1 每 0.01, 74 个强调色), 系列对 sheet >= ${s.SEED_CHART_MIN_CONTRAST}:1`, () => {
  const accents = ["#e4e4e7", "#18181b", ...[0.5, 0.75].flatMap((l) => Array.from({ length: 36 }, (_, i) => s.oklchHex(l, 0.13, i * 10)))];
  let worst = 99, at = "";
  for (let i = 0; i <= 100; i++) {
    const sheet = s.oklchHex(i / 100, 0, 0);
    for (const a of accents) {
      const c = s.seedChartColors(sheet, a);
      const fixed = s.hexOklch(a).c < s.SEED_CHART_CHROMA_MIN ? c : c.slice(1);
      for (const x of fixed) {
        const r = s.contrastRatio(x, sheet);
        if (r < worst) { worst = r; at = `sheet ${sheet} accent ${a} -> ${x}`; }
      }
    }
  }
  assert.ok(worst >= s.SEED_CHART_MIN_CONTRAST, `${worst.toFixed(2)} at ${at}`);
});

console.log(`\n${passed} checks passed`);
