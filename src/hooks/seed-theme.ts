/**
 * seed 皮肤 (data-skin="seed") 的纯函数部分: 14 个 seed 的名字与 CSS 变量, 三色扩成 14 色, 推导全部令牌, 对比度检查.
 * 和 src/styles/seed.css 是同一套公式: CSS 用 color-mix(in oklab, ...) 在浏览器里算, 这里给不跑 CSS 的地方
 * (安卓, 图表 canvas, <meta name="theme-color">, 主题校验与测试) 算出同样的 sRGB 色值. 两边一致由 scripts/seed-check.ts 守.
 * 不写 "use client": 没有 hook 与浏览器全局, 服务端和 Node 脚本都能直接用.
 */
import { SEED_CHART_PALETTE, SEED_DEFAULT_CONTRAST, SEED_DEFAULT_INPUT } from "../styles/seed-defaults";

export type SeedMode = "light" | "dark";

/** 每个模式 14 个 seed, 名字与 HX-AIOA 主题文件 (hxTheme 1) 的 seeds 一致 */
export type SeedKey =
  | "canvas"
  | "sidebar"
  | "sheet"
  | "card"
  | "border"
  | "text"
  | "textMuted"
  | "accent"
  | "accentText"
  | "link"
  | "success"
  | "warning"
  | "danger"
  | "codeBg";

export type ThemeSeeds = Record<SeedKey, string>;

/** 用户只给三色时的输入: 底 (窗口底), 前景, 强调色 */
export interface SeedInput {
  bg: string;
  fg: string;
  accent: string;
}

export const SEED_KEYS: readonly SeedKey[] = [
  "canvas", "sidebar", "sheet", "card", "border", "text", "textMuted",
  "accent", "accentText", "link", "success", "warning", "danger", "codeBg",
];

const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** seed -> 宿主写在根元素上的输入变量, 如 textMuted -> --hx-seed-text-muted */
export const SEED_VARS = Object.fromEntries(SEED_KEYS.map((k) => [k, `--hx-seed-${kebab(k)}`])) as Record<SeedKey, `--hx-seed-${string}`>;

/** 对比度输入变量, 0..1, 不写时 0.5 */
export const SEED_CONTRAST_VAR = "--hx-contrast";

export { SEED_CHART_PALETTE, SEED_DEFAULT_CONTRAST, SEED_DEFAULT_INPUT };

/* ---------------- 颜色: sRGB <-> OKLab, 与 CSS Color 4 / 5 同一套矩阵 ---------------- */

/** 非预乘 sRGB, 0..1, 带 alpha */
interface Rgba { r: number; g: number; b: number; a: number }
interface Lab { L: number; a: number; b: number; alpha: number }

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const clampK = (k: number) => (Number.isFinite(k) ? clamp01(k) : SEED_DEFAULT_CONTRAST);

/** #RGB #RGBA #RRGGBB #RRGGBBAA, 大小写都收; 不合法时抛错 */
export function parseHex(hex: string): Rgba {
  const s = hex.trim().replace(/^#/, "");
  if (!/^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) throw new Error(`不是 #RRGGBB(AA) 颜色: ${hex}`);
  const full = s.length <= 4 ? [...s].map((c) => c + c).join("") : s;
  const n = (i: number) => parseInt(full.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? n(6) : 1 };
}

export function isSeedColor(v: unknown): v is string {
  return typeof v === "string" && /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v.trim());
}

const h2 = (x: number) => Math.round(clamp01(x) * 255).toString(16).padStart(2, "0");

/** 统一成小写 #rrggbb, alpha < 1 时 #rrggbbaa; 超出 sRGB 的分量直接截断 (与浏览器绘制一致) */
export function toHex(c: Rgba): string {
  const a = Math.round(clamp01(c.a) * 255);
  return `#${h2(c.r)}${h2(c.g)}${h2(c.b)}${a < 255 ? a.toString(16).padStart(2, "0") : ""}`;
}

const toLin = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const fromLin = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.sign(x) * Math.abs(x) ** (1 / 2.4) - 0.055);

function toLab(c: Rgba): Lab {
  const r = toLin(c.r), g = toLin(c.g), b = toLin(c.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    alpha: c.a,
  };
}

function fromLab(c: Lab): Rgba {
  const l = (c.L + 0.3963377774 * c.a + 0.2158037573 * c.b) ** 3;
  const m = (c.L - 0.1055613458 * c.a - 0.0638541728 * c.b) ** 3;
  const s = (c.L - 0.0894841775 * c.a - 1.291485548 * c.b) ** 3;
  return {
    r: fromLin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    a: c.alpha,
  };
}

/** OKLCH (L 0..1, C, H 度) -> hex */
export function oklchHex(L: number, C: number, H: number, alpha = 1): string {
  const r = (H * Math.PI) / 180;
  return toHex(fromLab({ L, a: C * Math.cos(r), b: C * Math.sin(r), alpha }));
}

/** hex -> OKLCH */
export function hexOklch(hex: string): { l: number; c: number; h: number; alpha: number } {
  const lab = toLab(parseHex(hex));
  const c = Math.hypot(lab.a, lab.b);
  const h = c < 1e-6 ? 0 : ((Math.atan2(lab.b, lab.a) * 180) / Math.PI + 360) % 360;
  return { l: lab.L, c, h, alpha: lab.alpha };
}

/** 透明 (CSS 的 transparent) */
export const TRANSPARENT = toHex({ r: 0, g: 0, b: 0, a: 0 });

/**
 * color-mix(in oklab, a p, b): p 是 a 的占比 (0..1). 按 CSS Color 5 预乘 alpha 插值,
 * 所以和 transparent 混等于只降 alpha.
 */
export function mixOklab(a: string, p: number, b: string): string {
  const A = toLab(parseHex(a)), B = toLab(parseHex(b));
  const q = clamp01(p), r = 1 - q;
  const alpha = A.alpha * q + B.alpha * r;
  if (alpha <= 0) return TRANSPARENT;
  const pre = (x: number, y: number) => (x * A.alpha * q + y * B.alpha * r) / alpha;
  return toHex(fromLab({ L: pre(A.L, B.L), a: pre(A.a, B.a), b: pre(A.b, B.b), alpha }));
}

/** 半透明色叠在不透明底上 (sRGB 普通混合), 对比度按叠好的颜色算 */
export function over(fg: string, bg: string): string {
  const f = parseHex(fg), b = parseHex(bg);
  const k = (x: number, y: number) => x * f.a + y * (1 - f.a);
  return toHex({ r: k(f.r, b.r), g: k(f.g, b.g), b: k(f.b, b.b), a: 1 });
}

function luminance(hex: string): number {
  const c = parseHex(hex);
  return 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b);
}

/** WCAG 2 对比度 (1..21); fg 半透明时先叠在 bg 上 */
export function contrastRatio(fg: string, bg: string): number {
  const solid = parseHex(fg).a < 1 ? over(fg, bg) : fg;
  const [x, y] = [luminance(solid), luminance(bg)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/* ---------------- 三色 -> 14 seed ---------------- */

/** 强调色上的文字: 按强调色自身 OKLCH 亮度翻黑白 (与 v4 原型的 --accent-fg 同一个式子) */
export function onAccent(accent: string): string {
  const { l, c, h } = hexOklch(accent);
  return oklchHex(l < 0.68 ? 0.985 : 0.17, c * 0.12, h);
}

/** 语义色: 固定色相, 亮度按模式调 (深色底上亮一些, 浅色底上暗一些) */
const STATE: Record<SeedMode, Record<"success" | "warning" | "danger", [number, number, number]>> = {
  dark: { success: [0.76, 0.14, 152], warning: [0.8, 0.13, 78], danger: [0.69, 0.17, 24] },
  light: { success: [0.55, 0.15, 152], warning: [0.62, 0.14, 70], danger: [0.56, 0.2, 25] },
};

const WHITE = toHex({ r: 1, g: 1, b: 1, a: 1 });

/** 底色亮度判模式: OKLab L < 0.5 算深色 */
export function seedModeOf(bg: string): SeedMode {
  return toLab(parseHex(bg)).L < 0.5 ? "dark" : "light";
}

/**
 * 三色 (底, 前景, 强调色) + 对比度 -> 14 个 seed. 公式照 HX-AIOA v4 外观原型的 shell/tokens.css:
 * 深色: 窗口底 (canvas) 和侧栏就是 bg, 内容面 (sheet) 往前景抬 2.5% ~ 5%, 卡片 5% ~ 8.5%;
 * 浅色: sheet 是 bg, canvas / 侧栏往前景压一档, 卡片往白提.
 * 次文字是前景往内容面混 (不够 4.5 时自动往前景收), 链接取强调色色相 +30 度, 语义色固定色相.
 */
export function seedsFrom3(input: SeedInput, contrast = SEED_DEFAULT_CONTRAST, mode?: SeedMode): ThemeSeeds {
  const k = clampK(contrast);
  const bg = toHex(parseHex(input.bg)), fg = toHex(parseHex(input.fg)), accent = toHex(parseHex(input.accent));
  const m = mode ?? seedModeOf(bg);
  const fgIn = (p: number, base: string) => mixOklab(fg, p, base);
  const a = hexOklch(accent);
  const linkL = m === "dark" ? Math.max(a.l, 0.72) : Math.min(a.l, 0.5);
  const state = (key: "success" | "warning" | "danger") => oklchHex(...STATE[m][key]);
  const dark = m === "dark";
  const canvas = dark ? bg : fgIn(0.03 + k * 0.02, bg);
  const sheet = dark ? fgIn(0.025 + k * 0.025, bg) : bg;
  const card = dark ? fgIn(0.05 + k * 0.035, bg) : mixOklab(WHITE, 0.6, bg);
  return {
    canvas,
    sidebar: canvas,
    sheet,
    card,
    border: fgIn(dark ? 0.06 + k * 0.06 : 0.08 + k * 0.06, TRANSPARENT),
    text: fg,
    textMuted: readableMuted(fg, sheet, card, dark ? 0.62 + k * 0.14 : 0.66 + k * 0.14),
    accent,
    accentText: onAccent(accent),
    link: oklchHex(linkL, Math.max(a.c, 0.08), (a.h + 30) % 360),
    success: state("success"),
    warning: state("warning"),
    danger: state("danger"),
    codeBg: dark ? fgIn(0.015 + k * 0.01, bg) : fgIn(0.04 + k * 0.02, bg),
  };
}

/** 次文字在内容面和卡片上至少 4.5 (留 0.1 余量): 前景偏暗的配色 (One Dark 一类) 自动往前景收 */
const MUTED_MIN = 4.6;
function readableMuted(fg: string, sheet: string, card: string, p: number): string {
  let q = p;
  let c = mixOklab(fg, q, sheet);
  while (q < 1 && Math.min(contrastRatio(c, sheet), contrastRatio(c, card)) < MUTED_MIN) {
    q = Math.min(1, q + 0.01);
    c = mixOklab(fg, q, sheet);
  }
  return c;
}

/** 默认 seed: 深色优先, 两个模式都由 SEED_DEFAULT_INPUT 推出 */
export const SEED_DEFAULTS: Record<SeedMode, ThemeSeeds> = {
  dark: seedsFrom3(SEED_DEFAULT_INPUT.dark, SEED_DEFAULT_CONTRAST, "dark"),
  light: seedsFrom3(SEED_DEFAULT_INPUT.light, SEED_DEFAULT_CONTRAST, "light"),
};

/* ---------------- 图表 5 色 (与 seed.css 的 --chart-1..5 一一对应) ---------------- */

/** chart-1 跟强调色的门槛: 强调色 OKLCH 色度不到它 (近灰, 如 HX-AIOA 默认深色强调色) 时 chart-1 用色板第一色 */
export const SEED_CHART_CHROMA_MIN = 0.04;
/** 强调色色相离色板某色不到这么多度时, 那一色让位给色板第一色 (靛), 免得和 chart-1 撞色 */
export const SEED_CHART_HUE_GAP = 30;
/** 亮度底线: 深色模式里每个系列至少比 sheet 亮这么多 (OKLab L), 浅色模式至少暗这么多 */
export const SEED_CHART_LIFT = 0.34;
/** 每个系列对 sheet 的最低对比度 (WCAG 1.4.11 非文字), 由 SEED_CHART_LIFT 保证, scripts/seed-check.ts 核对 */
export const SEED_CHART_MIN_CONTRAST = 3;

/* CSS 里没有 if: 用 clamp(0, x * 1e5, 1) 当阶跃, 两边写同一个式子, 结果才逐位一致 */
const STEP = 100000;
const step = (x: number) => clamp01(x * STEP);
const hueDist = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** sheet 亮度 sL 上的系列亮度: 深色 (sL < 0.5) 取 max(深色一档, sL + LIFT), 浅色取 min(浅色一档, sL - LIFT) */
function chartL(sL: number, dark: number, light: number): number {
  const dk = step(0.5 - sL);
  return dk * Math.max(dark, sL + SEED_CHART_LIFT) + (1 - dk) * Math.min(light, sL - SEED_CHART_LIFT);
}

/**
 * 图表 5 色. chart-1 = 强调色 (色度够时) 或色板第一色; chart-2..5 = 色板后四色, 色相撞上强调色的那一色换成色板第一色
 * (青和绿只差 40 度, 两个都近时让更近的那个换); 每一色的亮度都过 chartL 的底线, 所以对 sheet 至少 3:1.
 */
export function seedChartColors(sheet: string, accent: string): string[] {
  const sL = hexOklch(sheet).l;
  const a = hexOklch(accent);
  const s = step(a.c - SEED_CHART_CHROMA_MIN);
  const [p1, ...rest] = SEED_CHART_PALETTE;
  const chart1 = oklchHex(
    chartL(sL, s * a.l + (1 - s) * p1.dark, s * a.l + (1 - s) * p1.light),
    s * a.c + (1 - s) * p1.c,
    s * a.h + (1 - s) * p1.h,
  );
  const near = (p: { h: number }) => step(SEED_CHART_HUE_GAP - hueDist(a.h, p.h));
  const dTeal = hueDist(a.h, rest[0].h), dGreen = hueDist(a.h, rest[3].h);
  const tie = [step(dGreen - dTeal), 1, 1, step(dTeal - dGreen + 1 / STEP)];
  return [
    chart1,
    ...rest.map((p, i) => {
      const w = s * near(p) * tie[i];
      return oklchHex(chartL(sL, p.dark, p.light), p.c + w * (p1.c - p.c), p.h + w * (p1.h - p.h));
    }),
  ];
}

/* ---------------- 14 seed -> 全部令牌 (与 seed.css 一一对应) ---------------- */

/**
 * 推导 HX-UI 的全部颜色令牌, 键是不带 -- 的变量名, 值是 sRGB hex (半透明带 alpha).
 * 面 = seed 直给, 悬停 / 选中 / 输入框描边 = 前景的透明度, 字级 = 前景往内容面混, 都乘对比度系数;
 * 图表 5 色 = 固定分类色板 (seedChartColors), 强调色够鲜艳时 chart-1 跟它.
 */
export function deriveSeedTokens(seeds: ThemeSeeds, contrast = SEED_DEFAULT_CONTRAST): Record<string, string> {
  const k = clampK(contrast);
  const s = Object.fromEntries(SEED_KEYS.map((key) => [key, toHex(parseHex(seeds[key]))])) as ThemeSeeds;
  const text = (p: number, base: string) => mixOklab(s.text, p, base);
  /* 次文字: 对比度 <= 0.5 时就是 seed (不往底退, 守住 seed 的可读性), 往上朝前景收, 最多 30% */
  const muted = mixOklab(s.text, Math.min(0.3, Math.max(0, (k - 0.5) * 0.6)), s.textMuted);
  const hover = text(0.04 + k * 0.03, TRANSPARENT);
  const selected = text(0.07 + k * 0.05, TRANSPARENT);
  const chart = seedChartColors(s.sheet, s.accent);
  return {
    background: s.sheet,
    foreground: s.text,
    card: s.card,
    "card-foreground": s.text,
    popover: text(0.02 + k * 0.02, s.card),
    "popover-foreground": s.text,
    primary: s.accent,
    "primary-foreground": s.accentText,
    secondary: text(0.05 + k * 0.035, s.sheet),
    "secondary-foreground": s.text,
    muted: text(0.04 + k * 0.03, s.sheet),
    "muted-foreground": muted,
    accent: hover,
    "accent-foreground": s.text,
    destructive: s.danger,
    success: s.success,
    warning: s.warning,
    info: s.link,
    border: s.border,
    input: text(0.09 + k * 0.06, TRANSPARENT),
    ring: s.accent,
    brand: s.accent,
    "brand-foreground": s.accentText,
    "brand-soft": mixOklab(s.accent, 0.13 + k * 0.06, TRANSPARENT),
    "chart-1": chart[0],
    "chart-2": chart[1],
    "chart-3": chart[2],
    "chart-4": chart[3],
    "chart-5": chart[4],
    sidebar: s.sidebar,
    "sidebar-foreground": text(0.82 + k * 0.12, s.sidebar),
    "sidebar-primary": s.accent,
    "sidebar-primary-foreground": s.accentText,
    "sidebar-accent": selected,
    "sidebar-accent-foreground": s.text,
    "sidebar-border": s.border,
    "sidebar-ring": s.accent,
    canvas: s.canvas,
    "code-bg": s.codeBg,
    "hx-hover": hover,
    "hx-selected": selected,
    "hx-border-subtle": text(0.05 + k * 0.04, TRANSPARENT),
    "hx-border-strong": text(0.15 + k * 0.1, TRANSPARENT),
    "hx-text-faint": text(0.32 + k * 0.12, s.sheet),
  };
}

/** 宿主写到根元素 style 上的输入变量: 14 个 --hx-seed-* 与 --hx-contrast */
export function seedVars(seeds: ThemeSeeds, contrast = SEED_DEFAULT_CONTRAST): Record<string, string> {
  const out: Record<string, string> = Object.fromEntries(SEED_KEYS.map((k) => [SEED_VARS[k], toHex(parseHex(seeds[k]))]));
  out[SEED_CONTRAST_VAR] = String(clampK(contrast));
  return out;
}

/* ---------------- 对比度 ---------------- */

export interface SeedContrastCheck {
  /** 如 "text/sheet" */
  name: string;
  fg: string;
  bg: string;
  ratio: number;
  min: number;
  ok: boolean;
}

/**
 * 主题可读性检查: text 在 canvas / sidebar / sheet / card / 选中底上 >= 4.5, textMuted 在 sheet / card 上 >= 4.5,
 * accent 对 sheet >= 3, accentText 对 accent >= 4.5. 半透明的面先叠在 canvas 上再算.
 */
export function themeContrast(seeds: ThemeSeeds, contrast = SEED_DEFAULT_CONTRAST): { ok: boolean; failed: number; checks: SeedContrastCheck[] } {
  const t = deriveSeedTokens(seeds, contrast);
  const solid = (c: string) => (parseHex(c).a < 1 ? over(c, toHex(parseHex(seeds.canvas))) : toHex(parseHex(c)));
  const sheet = solid(seeds.sheet);
  const surfaces: [string, string][] = [
    ["canvas", solid(seeds.canvas)],
    ["sidebar", solid(seeds.sidebar)],
    ["sheet", sheet],
    ["card", solid(seeds.card)],
    ["selected", over(t["hx-selected"], sheet)],
  ];
  const pairs: [string, string, string, number][] = [
    ...surfaces.map(([n, bg]) => [`text/${n}`, seeds.text, bg, 4.5] as [string, string, string, number]),
    ["textMuted/sheet", t["muted-foreground"], sheet, 4.5],
    ["textMuted/card", t["muted-foreground"], solid(seeds.card), 4.5],
    ["accent/sheet", seeds.accent, sheet, 3],
    ["accentText/accent", seeds.accentText, solid(seeds.accent), 4.5],
  ];
  const checks = pairs.map(([name, fg, bg, min]) => {
    const ratio = Math.round(contrastRatio(fg, bg) * 100) / 100;
    return { name, fg: toHex(parseHex(fg)), bg, ratio, min, ok: ratio >= min };
  });
  const failed = checks.filter((c) => !c.ok).length;
  return { ok: failed === 0, failed, checks };
}
