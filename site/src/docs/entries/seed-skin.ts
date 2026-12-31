import type { DocEntry } from "../types";

const PRESET_OPTIONS = [
  { value: "default", label: "默认" },
  { value: "nord", label: "Nord" },
  { value: "tokyo", label: "Tokyo Night" },
  { value: "ocean", label: "Ocean Dusk" },
  { value: "gruvbox", label: "Gruvbox Material" },
  { value: "onedark", label: "One Dark Pro" },
  { value: "vesper", label: "Vesper" },
  { value: "monokai", label: "Monokai" },
  { value: "light", label: "浅色默认" },
  { value: "grey", label: "灰强调色 (HX-AIOA 默认)" },
  { value: "grey-light", label: "灰强调色 (浅色)" },
  { value: "custom", label: "自定义三色" },
];

export const seedSkin: DocEntry = {
  slug: "seed-skin",
  name: "SeedSkin",
  en: "Seed skin",
  title: "Seed 皮肤",
  section: "ui",
  group: "展示",
  description:
    "第四套皮肤, 给 \"主题即插件\" 用: <html data-skin=\"seed\"> 之后, 宿主只写 14 个 --hx-seed-* 输入变量 (canvas sidebar sheet card border text text-muted accent accent-text link success warning danger code-bg) 和 --hx-contrast (0..1), 其余令牌 (含悬停底 --accent, --input, --ring, --sidebar-*, --brand-soft) 全部用 color-mix(in oklab, ...) 推导, 换任何配色都没有残块。没写的 seed 取默认值: 深色优先, 就是 HX-AIOA v4 外观原型的默认预设。纯函数 seedsFrom3 把用户给的 背景 / 前景 / 强调色 扩成 14 个 seed (次文字不够 4.5 时自动往前景收), deriveSeedTokens 算出与 CSS 同样的色值给安卓与图表, themeContrast 按 9 组文字与底色检查可读性。图表 5 色是固定的分类色板 (靛 青 琥珀 品红 绿, 同其它皮肤), 强调色 OKLCH 色度 >= 0.04 时 chart-1 跟强调色, 近灰的强调色 (HX-AIOA 默认的 #E4E4E7) 不再让 5 个系列同色; 每个系列对 sheet 至少 3:1, seedChartColors 算出同样的色值。新令牌 --canvas (窗口外壳底) 与 --code-bg (代码块底), 其它皮肤里分别指向 --sidebar 与 --muted, 画面不变。",
  file: "src/styles/seed.css",
  importFrom: "@hx/ui/theme",
  demo: () => import("./seed-skin.demo"),
  source: () => import("@/styles/seed.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 640,
  defaults: { preset: "default", contrast: 0.5, bg: "#17181A", fg: "#E6E6E3", accent: "#5ED3C3" },
  componentDefaults: {},
  demoOnly: ["preset", "contrast", "bg", "fg", "accent"],
  presets: [
    { label: "默认", values: { preset: "default" } },
    { label: "Nord", values: { preset: "nord" } },
    { label: "Gruvbox", values: { preset: "gruvbox" } },
    { label: "浅色", values: { preset: "light" } },
    { label: "灰强调色", values: { preset: "grey" } },
  ],
  controls: [
    { type: "select", key: "preset", label: "预设", options: PRESET_OPTIONS },
    { type: "number", key: "contrast", label: "对比度", min: 0, max: 1, step: 0.05 },
    { type: "text", key: "bg", label: "背景 (自定义)" },
    { type: "text", key: "fg", label: "前景 (自定义)" },
    { type: "text", key: "accent", label: "强调色 (自定义)" },
  ],
  usage: () => `import { seedsFrom3, seedVars, themeContrast } from "@hx/ui/theme";

// 用户在外观页给的三色 + 对比度 -> 14 个 seed -> 写到 <html> 上
const seeds = seedsFrom3({ bg: "#2E3440", fg: "#ECEFF4", accent: "#88C0D0" }, 0.5);
const root = document.documentElement;
root.dataset.skin = "seed";
for (const [k, v] of Object.entries(seedVars(seeds, 0.5))) root.style.setProperty(k, v);

// 主题插件给全 14 个 seed 时直接写 seedVars(theme.dark.seeds); 上架前查可读性
themeContrast(seeds).ok; // text >= 4.5, textMuted >= 4.5, accent 对 sheet >= 3, accentText 对 accent >= 4.5

// 不跑 CSS 的端: 同样的色值
import { deriveSeedTokens } from "@hx/ui/theme";
deriveSeedTokens(seeds, 0.5).background; // "#343a46"`,
  props: [
    { name: "data-skin=\"seed\"", type: "attribute", description: "写在 <html> 上, 与 seed 输入变量同一个元素。" },
    { name: "--hx-seed-*", type: "#RRGGBB(AA)", description: "14 个输入变量; 名字是 SEED_VARS 的值 (textMuted -> --hx-seed-text-muted)。没写的取默认 seed (深色 / 浅色各一套)。" },
    { name: "--hx-contrast", type: "0..1", default: "0.5", description: "悬停 / 选中底, 输入框与强描边, 第三级文字的深浅; 次文字在 0.5 以上往前景收。" },
    { name: "seedsFrom3(input, contrast?, mode?)", type: "(SeedInput, number, SeedMode) => ThemeSeeds", description: "三色扩成 14 个 seed; 模式不给时按底色亮度判断。" },
    { name: "deriveSeedTokens(seeds, contrast?)", type: "(ThemeSeeds, number) => Record<string, string>", description: "与 seed.css 同一套公式, 输出 sRGB hex (半透明带 alpha), 键是不带 -- 的变量名。" },
    { name: "seedChartColors(sheet, accent)", type: "(string, string) => string[]", description: "图表 5 色: 固定色板, 亮度按 sheet 判模式并过底线 (对 sheet >= 3:1); 强调色色度 >= SEED_CHART_CHROMA_MIN (0.04) 时 chart-1 是强调色, 色相离它 < 30 度的那一色换成靛。deriveSeedTokens 的 chart-1..5 就是它。" },
    { name: "themeContrast(seeds, contrast?)", type: "(ThemeSeeds, number) => { ok, failed, checks }", description: "9 组可读性检查, 半透明的面先叠在 canvas 上。" },
    { name: "seedVars(seeds, contrast?)", type: "(ThemeSeeds, number) => Record<string, string>", description: "要写到根元素 style 上的 15 个变量。" },
    { name: "SEED_DEFAULTS / SEED_DEFAULT_INPUT", type: "Record<SeedMode, ThemeSeeds>", description: "默认 seed 与它们的出处三色; tokens.json 的 seed 段是同一份。" },
    { name: "--canvas / --code-bg", type: "color", description: "新令牌 (bg-canvas, bg-code-bg): 窗口外壳底与代码块底。" },
    { name: "--hx-hover / --hx-selected / --hx-border-subtle / --hx-border-strong / --hx-text-faint", type: "color", description: "宿主外壳用的派生令牌; 其它皮肤里指向 --accent, --border, --input, --muted-foreground。" },
  ],
};
