import type { DocEntry, Values } from "../types";
import { PF_PALETTES } from "./pixel-field.knobs";

const D = { scene: "wave", palette: "scene", pixelScale: 1, density: 1, speed: 1, glow: 1, dither: "bayer4", round: false };

const paletteCode = (v: Values, scene: string) => {
  const c = PF_PALETTES[String(v.palette)]?.colors;
  if (c) return `palette={[${c.map((x) => `"${x}"`).join(", ")}]}`;
  return scene === "galaxy" ? `palette={["var(--chart-2)", "var(--chart-4)", "var(--brand)"]}` : scene === "storage" ? `palette={["var(--info)"]}` : scene === "glyph" ? `palette={["var(--foreground)"]}` : "";
};

function usage(v: Values) {
  const s = String(v.scene), x = Number(v.pixelScale);
  const common = [
    paletteCode(v, s),
    Number(v.density) !== 1 ? `density={${v.density}}` : "",
    Number(v.speed) !== 1 ? `speed={${v.speed}}` : "",
    v.dither !== "bayer4" ? `dither="${v.dither}"` : "",
  ];
  const by: Record<string, string[]> = {
    wave: [`mode={{ kind: "wave", shape: "radial" }}`, `trigger="play"`, `play={plays}`, `origin={[0.5, 0.9]}`, `pixelSize={${4 * x}}`, `glow={${0.3 * Number(v.glow)}}`],
    galaxy: [`mode={{ kind: "field", level: 0.85, ramp: 0.85, twinkle: 0.4, edge: 0.8 }}`, `trigger="progress"`, `progress={value}`, `direction={90}`, `pixelSize={${8 * x}}`, `gap={${2 * x}}`, `glow={${0.35 * Number(v.glow)}}`],
    storage: [`mode={{ kind: "field", level: 0.42, ramp: 0.65, rampDirection: 180, twinkle: 0.55, edge: scanning ? 1 : 0 }}`, `trigger="progress"`, `progress={scanned}`, `direction={90}`, `ghost={0.2}`, `pixelSize={${5.5 * x}}`, `glow={${0.45 * Number(v.glow)}}`],
    glyph: [`mode={{ kind: "glyph", glyph: dark ? MOON_GLYPH : SUN_GLYPH }}`, `bleed={40}`],
  };
  const props = [...by[s], ...common].filter(Boolean);
  const imp = s === "glyph" ? `import { PixelField } from "@hx/ui/effects/pixel-field";\nimport { MOON_GLYPH, SUN_GLYPH } from "@hx/ui/effects";` : `import { PixelField } from "@hx/ui/effects/pixel-field";`;
  return `${imp}\n\n{/* 放进任何 position: relative 的容器, 圆角跟随容器 */}\n<div className="relative rounded-2xl">\n  <PixelField\n    ${props.join("\n    ")}\n  />\n</div>`;
}

export const pixelField: DocEntry = {
  slug: "pixel-field",
  name: "PixelField",
  title: "像素场",
  section: "visual",
  group: "背景",
  description:
    "有序抖动 (Bayer) 的多彩像素场: 让一道像素波扫过圆角卡片, 让一段进度长成会闪烁的像素星系, 让分类色块随扫描点亮, 清理时碎成粒子飞走, 或让像素图标散开再拼成另一个; 颜色只取主题令牌, 像素大小, 密度, 速度, 方向, 触发方式与遮罩都可调",
  file: "src/effects/pixel-field.tsx",
  importFrom: "@/effects/pixel-field",
  demo: () => import("./pixel-field.demo"),
  source: () => import("@/effects/pixel-field.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 520,
  remountOnChange: false,
  defaults: D,
  componentDefaults: D,
  presets: [
    { label: "抖动波 · 值机", values: { ...D, scene: "wave" } },
    { label: "像素星系 · 推理强度", values: { ...D, scene: "galaxy" } },
    { label: "存储扫描", values: { ...D, scene: "storage" } },
    { label: "像素图标 · 外观", values: { ...D, scene: "glyph" } },
    { label: "品牌色大像素波", values: { ...D, scene: "wave", palette: "brand", pixelScale: 1.75, round: true, glow: 1.6 } },
    { label: "余烬星系", values: { ...D, scene: "galaxy", palette: "ember", pixelScale: 0.75, density: 1.2, speed: 1.6, dither: "bayer8" } },
  ],
  controls: [
    { type: "select", key: "scene", label: "场景", options: [{ value: "wave", label: "抖动波" }, { value: "galaxy", label: "像素星系" }, { value: "storage", label: "存储扫描" }, { value: "glyph", label: "像素图标" }] },
    { type: "select", key: "palette", label: "配色", options: Object.entries(PF_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "select", key: "dither", label: "抖动", options: [{ value: "bayer4", label: "Bayer 4×4" }, { value: "bayer8", label: "Bayer 8×8" }, { value: "none", label: "不抖动" }] },
    { type: "number", key: "pixelScale", label: "像素倍数", min: 0.5, max: 3, step: 0.25, unit: "×" },
    { type: "number", key: "density", label: "密度", min: 0.2, max: 2, step: 0.05, unit: "×" },
    { type: "number", key: "speed", label: "速度", min: 0.25, max: 3, step: 0.05, unit: "×" },
    { type: "number", key: "glow", label: "光晕", min: 0, max: 3, step: 0.1, unit: "×" },
    { type: "toggle", key: "round", label: "圆角像素" },
  ],
  usage,
  props: [
    { name: "mode", type: "PixelWaveMode | PixelNoiseMode | PixelGlyphMode | PixelSweepMode", description: '画什么: { kind: "wave" } 一道从起点扫过的像素波, 前沿密, 身后渐散, 边框最后褪; { kind: "sweep" } 按毫秒计时的状态切换波, 起点先聚一团像素雾再放出前沿 (DitherTransition 用它); { kind: "field" } 沿方向长到 progress 的抖动场, 可带渐变, 闪烁和亮前沿; { kind: "glyph", glyph } 像素图标, 换 glyph 时散开再拼成新的' },
    { name: "trigger", type: '"always" | "once" | "play" | "progress"', default: '"always"', description: "always 常驻 (波循环); once 挂载后播一次; play 每当 play 变大重播; progress 跟随 progress" },
    { name: "play", type: "number", default: "0", description: 'trigger="play" 的播放计数' },
    { name: "progress", type: "number", default: "0", description: 'trigger="progress" 时的时间轴位置, 0–1: 波的前沿, 场的长度, 图标的拼合程度' },
    { name: "reverse", type: "boolean", default: "false", description: "倒放: 场从前沿退回去, 图标散掉; 配合 shed 做碎掉的效果" },
    { name: "duration", type: "number", description: "一轮时长, 毫秒; 默认 wave 1300, field 900, glyph 650" },
    { name: "palette", type: "string[]", default: "主题令牌彩虹", description: "颜色, 支持 var(--token); 默认 destructive → warning → chart-3 → success → chart-2 → info → brand → chart-4, 每个都能用 --hx-pixel-1..8 覆盖" },
    { name: "colorBy", type: '"hue" | "random" | "intensity" | "position"', description: "每格怎么取色: hue 随波的相位循环 (wave 默认); random 每格随机挑一个 (field 默认); intensity 由暗到亮 (glyph 默认); position 沿方向渐变" },
    { name: "edgeColor", type: "string", default: '"var(--foreground)"', description: "前沿和波峰向它混色" },
    { name: "pixelSize", type: "number", default: "4", description: "格距, px; glyph 不给时按 fit 自动铺满" },
    { name: "gap", type: "number", default: "1", description: "格与格的间隙, px" },
    { name: "cellRadius", type: "number", default: "0", description: "每格的圆角, px" },
    { name: "density", type: "number", default: "1", description: "抖动前乘到强度上, 0–2" },
    { name: "speed", type: "number", default: "1", description: "时间倍数, 作用于循环, 时间轴和闪烁" },
    { name: "direction", type: "number", default: "0", description: "行进方向, 度; 0 向上, 90 向右; linear 波, 场的生长, 渐变都按它走" },
    { name: "origin", type: "[number, number]", default: "[0.5, 1]", description: "径向波的起点, 相对区域的 0–1" },
    { name: "mask", type: '"fill" | "ring" | "none"', default: '"fill"', description: "fill 铺满圆角区域; ring 只留贴边的一圈; none 不按轮廓裁" },
    { name: "ringWidth", type: "number", default: "2 格", description: 'mask="ring" 时环的厚度, px' },
    { name: "radius", type: "number", default: "父元素圆角", description: "区域的圆角, px; 不给就读父元素的 border-radius" },
    { name: "dither", type: '"bayer4" | "bayer8" | "none"', default: '"bayer4"', description: "有序抖动矩阵; none 时只要强度大于 0 就点亮" },
    { name: "ghost", type: "number", default: "0", description: "未点亮格的透明度, 画出空的网格, 0–1" },
    { name: "rim", type: "number", default: "0", description: "最外一圈格额外的亮度, 0–1" },
    { name: "glow", type: "number", default: "0", description: "点亮格周围的柔光, 0–1" },
    { name: "shed", type: "number", default: "0", description: "格子熄灭时有多大比例变成飘走的粒子, 0–1" },
    { name: "shedDirection", type: "number", default: "0", description: "粒子飘走的方向, 度" },
    { name: "bleed", type: "number", default: "0", description: "画布向外多出的边距, px, 让粒子和散开的图标能飞出区域" },
    { name: "onDone", type: "() => void", description: "once / play 的时间轴播完时调用" },
    { name: "ref", type: "{ play() }", description: "从代码重播, 等同于 play 加一" },
  ],
};
