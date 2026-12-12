import type { DocEntry } from "../types";

const D = { size: 136, intensity: 1, speed: 1, scatter: 1, rimWidth: 1, rimGap: 1, rimSoftness: 1, palette: "original", draggable: true, followSite: false };

/** Docs knobs scale the measured rim (mean of the dark and light defaults, as a share of the thumb); the component itself takes px */
export const RIM_WIDTH = 0.0225;
export const RIM_GAP = 0.019;
export const rimPx = (size: number, k: number, ratio: number) => Math.round(size * ratio * k * 10) / 10;

export const TOGGLE_PALETTES: Record<string, { label: string; warm?: string; cool?: string }> = {
  original: { label: "日光 / 月光" },
  ember: { label: "炉火 / 冰川", warm: "#ff7a45", cool: "#5ad8ff" },
  brand: { label: "品牌色", warm: "var(--chart-4)", cool: "var(--brand)" },
};

export const themeToggle: DocEntry = {
  slug: "theme-toggle",
  name: "ThemeToggle",
  title: "明暗切换",
  section: "visual",
  group: "交互",
  description:
    "凸起的方形滑块在凹槽里滑动, 像素太阳和月亮散成颗粒再重新聚拢; 滑块外隔一道细缝有一条锐利的弧形边缘光, 两端在圆角里淡出, 外面再晕开一层暖黄或冷蓝的光。光先追着运动方向, 再落回太阳在上, 月光在下。拖到一半整个场景跟着变暗, 松手吸到最近的一侧; 颜色走 CSS 变量, 尺寸, 光强, 速度, 散开程度, 光弧粗细, 缝宽和锐度都可调。",
  file: "src/components/ui/theme-toggle.tsx",
  importFrom: "@/components/ui/theme-toggle",
  demo: () => import("./theme-toggle.demo"),
  source: () => import("@/components/ui/theme-toggle.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 520,
  remountOnChange: false,
  defaults: D,
  componentDefaults: { size: 64, intensity: 1, speed: 1, scatter: 1, rimWidth: 1, rimGap: 1, rimSoftness: 1, palette: "original", draggable: true, followSite: false },
  demoOnly: ["palette", "followSite"],
  presets: [
    { label: "原版", values: { ...D } },
    { label: "导航栏", values: { ...D, size: 40, intensity: 0.8 } },
    { label: "柔光慢放", values: { ...D, intensity: 0.6, speed: 0.4, scatter: 1.6, rimSoftness: 2.5 } },
    { label: "细线锐光", values: { ...D, rimWidth: 0.6, rimGap: 1.6, rimSoftness: 0 } },
    { label: "霓虹灯管", values: { ...D, rimWidth: 1.8, rimGap: 0.5, rimSoftness: 1.6, intensity: 1.3 } },
    { label: "炉火冰川", values: { ...D, palette: "ember", intensity: 1.4 } },
    { label: "跟随站点", values: { ...D, size: 96, followSite: true } },
  ],
  controls: [
    { type: "number", key: "size", label: "滑块边长", min: 32, max: 180, step: 4, unit: "px" },
    { type: "number", key: "intensity", label: "光强", min: 0, max: 2, step: 0.1 },
    { type: "number", key: "speed", label: "速度", min: 0.2, max: 2, step: 0.1 },
    { type: "number", key: "scatter", label: "像素散开", min: 0, max: 2.5, step: 0.1 },
    { type: "number", key: "rimWidth", label: "光弧粗细", min: 0.3, max: 3, step: 0.1, unit: "x" },
    { type: "number", key: "rimGap", label: "光弧缝宽", min: 0, max: 3, step: 0.1, unit: "x" },
    { type: "number", key: "rimSoftness", label: "光弧柔化", min: 0, max: 3, step: 0.1 },
    { type: "select", key: "palette", label: "光色", options: Object.entries(TOGGLE_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "toggle", key: "draggable", label: "可拖动" },
    { type: "toggle", key: "followSite", label: "切换整站主题" },
  ],
  usage: (v) => {
    const p = TOGGLE_PALETTES[String(v.palette)];
    const attrs = [
      v.size !== 64 ? ` size={${v.size}}` : "",
      v.intensity !== 1 ? ` intensity={${v.intensity}}` : "",
      v.speed !== 1 ? ` speed={${v.speed}}` : "",
      v.scatter !== 1 ? ` scatter={${v.scatter}}` : "",
      v.rimWidth !== 1 ? ` rimWidth={${rimPx(Number(v.size), Number(v.rimWidth), RIM_WIDTH)}}` : "",
      v.rimGap !== 1 ? ` rimGap={${rimPx(Number(v.size), Number(v.rimGap), RIM_GAP)}}` : "",
      v.rimSoftness !== 1 ? ` rimSoftness={${v.rimSoftness}}` : "",
      p.warm ? ` warm="${p.warm}" cool="${p.cool}"` : "",
      v.draggable ? "" : " draggable={false}",
    ].join("");
    return (
      `import { ThemeToggle } from "@hx/ui/ui/theme-toggle";\n\n` +
      `// 在 <ThemeProvider> 里不传 value, 直接切换整站明暗\n<ThemeToggle${attrs} />\n\n` +
      `// 受控: 自己管值, onProgressChange 拿到 0 (暗) .. 1 (亮) 的实时进度给背景做渐变\n` +
      `<ThemeToggle value={mode} onValueChange={setMode} onProgressChange={(p) => scene.style.setProperty("--p", String(p))}${attrs} />\n\n` +
      `/* CSS: 颜色都可覆盖 */\n.my-toggle { --hx-tt-warm: #f4bd3c; --hx-tt-cool: #8790f6; --hx-tt-ink-light: #3a3936; --hx-tt-ink-dark: #fefcfd; --hx-tt-rim-width: 2px; --hx-tt-rim-gap: 1.5px; --hx-tt-rim-soft: 1; }\n`
    );
  },
  props: [
    { name: "value / defaultValue", type: '"light" | "dark"', description: "受控 / 非受控的值。都不给且在 ThemeProvider 里时, 读写站点主题。" },
    { name: "onValueChange", type: "(value) => void", description: "点击, 拖动松手, 键盘切换时调用。" },
    { name: "onProgressChange", type: "(p: number) => void", description: "每帧给出滑块进度 0 (暗) .. 1 (亮), 拖动中也有; 用它让背景, 卡片跟着渐变。" },
    { name: "size", type: "number", default: "64", description: "滑块边长 (px); 轨道是 2.18 x 1.13 个滑块。" },
    { name: "intensity", type: "number", default: "1", description: "边缘光和光晕强度, 0 .. 2。" },
    { name: "speed", type: "number", default: "1", description: "动画速度倍数; 滑动约 240ms, 光回落约 600ms。" },
    { name: "scatter", type: "number", default: "1", description: "像素变形时散开的程度, 0 直接走直线。" },
    { name: "rimWidth", type: "number", default: "暗 size x 0.03, 亮 x 0.015", description: "边缘光弧的粗细 (px), 中间是近白的芯, 两侧是光色; 不传时暗侧粗, 亮侧细, 和原版一样。" },
    { name: "rimGap", type: "number", default: "暗 size x 0.0125, 亮 x 0.026", description: "光弧和滑块之间的缝宽 (px); 缝里也被照亮, 只是比光弧暗。" },
    { name: "rimSoftness", type: "number", default: "1", description: "光弧边缘的模糊程度, 0 锐利如刀, 1 原版, 3 像柔和的灯管。" },
    { name: "warm / cool", type: "string", description: "亮 / 暗两侧的光色, 等同设置 --hx-tt-warm / --hx-tt-cool。" },
    { name: "glyphs", type: "{ light?: PixelGlyph; dark?: PixelGlyph }", description: "换掉像素太阳和月亮; 用 glyphFromRows([\"..#..\", ...]) 从字符画生成。" },
    { name: "draggable", type: "boolean", default: "true", description: "允许拖动滑块; 关掉只剩点击和键盘。" },
    { name: "--hx-tt-warm / -cool / -mid", type: "CSS 变量", default: "#f4bd3c, #8790f6, #f7ebf0", description: "亮侧, 暗侧, 拖到一半时的光色。" },
    { name: "--hx-tt-track-* / -thumb-* / -ink-* / -core-* / -hot-*", type: "CSS 变量", default: "-light / -dark 各一", description: "轨道, 滑块, 像素图标, 光弧亮芯, 滑块受光边在亮 / 暗两侧的颜色, 中间按进度混合。" },
    { name: "--hx-tt-amber / -lemon / -hot-glow", type: "CSS 变量", default: "#e4901c, #f2ec68, #a9e8f6", description: "亮侧光晕与缝里的琥珀色, 亮侧光弧两边的柠檬色, 暗侧受光边外圈的青白色。" },
    { name: "--hx-tt-rim-width / -gap / -soft", type: "CSS 变量", description: "同 rimWidth / rimGap / rimSoftness, 可在样式表里统一设置。" },
  ],
};
