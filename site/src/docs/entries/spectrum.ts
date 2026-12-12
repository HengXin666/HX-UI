import type { DocEntry } from "../types";

export const SPECTRUM_DEMO_PALETTES: Record<string, { label: string; value?: string | string[] }> = {
  auto: { label: "按模式" },
  spectral: { label: "光谱", value: "spectral" },
  rainbow: { label: "彩虹", value: "rainbow" },
  aurora: { label: "极光", value: "aurora" },
  prism: { label: "棱镜", value: "prism" },
  brand: { label: "品牌", value: ["var(--brand)", "var(--chart-2)", "var(--chart-4)"] },
  success: { label: "成功", value: ["var(--success)", "var(--spectrum-5)", "var(--spectrum-3)", "var(--success)"] },
};

const D = { trigger: "always", palette: "auto", speed: 1, intensity: 1, spread: 0 };

export const spectrum: DocEntry = {
  slug: "spectrum",
  name: "Spectrum",
  title: "光谱",
  section: "visual",
  group: "交互",
  description: "一套彩虹光的底层效果：edge 沿圆角边缘流动的白芯灯丝，带棱镜色边和外层辉光；band 从按下处扩散的色带，可以把上面的图标一起染色，也能做成跟着音量起伏的点阵；distort 把内容融成模糊与 RGB 色散，在最看不清的一刻换成新状态。颜色全走 --spectrum-1..7 令牌，触屏按住等同悬停，系统减弱动效时给静态画面。",
  file: "src/effects/spectrum.tsx",
  importFrom: "@/effects/spectrum",
  demo: () => import("./spectrum.demo"),
  source: () => import("@/effects/spectrum.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 480,
  remountOnChange: false,
  defaults: { ...D, scene: "button" },
  componentDefaults: D,
  demoOnly: ["scene"],
  presets: [
    { label: "彩虹按钮", values: { ...D, scene: "button" } },
    { label: "悬停才亮", values: { ...D, scene: "button", trigger: "hover", palette: "brand", spread: 20 } },
    { label: "点击染色", values: { ...D, scene: "logos", trigger: "play" } },
    { label: "悬停扩散", values: { ...D, scene: "logos", trigger: "hover" } },
    { label: "语音点阵", values: { ...D, scene: "voice" } },
    { label: "付款成功", values: { ...D, scene: "transfer", trigger: "play" } },
    { label: "绿色过渡", values: { ...D, scene: "transfer", trigger: "play", palette: "success", speed: 0.8 } },
  ],
  controls: [
    { type: "select", key: "scene", label: "场景", options: [{ value: "button", label: "AI 按钮 (edge)" }, { value: "logos", label: "复制到 (band ring)" }, { value: "voice", label: "语音输入 (band dots)" }, { value: "transfer", label: "转账 (distort)" }] },
    { type: "select", key: "trigger", label: "触发", options: [{ value: "always", label: "循环" }, { value: "hover", label: "悬停 / 按住" }, { value: "once", label: "挂载时一次" }, { value: "play", label: "每次点击" }, { value: "value", label: "跟随数值" }] },
    { type: "select", key: "palette", label: "配色", options: Object.entries(SPECTRUM_DEMO_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "number", key: "speed", label: "速度", min: 0.25, max: 3, step: 0.05 },
    { type: "number", key: "intensity", label: "强度", min: 0, max: 2, step: 0.05 },
    { type: "number", key: "spread", label: "扩散", min: 0, max: 80, step: 1, unit: "px" },
  ],
  usage: (v) => {
    const pal = SPECTRUM_DEMO_PALETTES[String(v.palette)].value;
    const p: string[] = [];
    const trigger = v.scene === "logos" && v.trigger === "always" ? "play" : v.trigger;
    if (trigger !== "always") p.push(`trigger="${trigger}"`);
    if (pal) p.push(typeof pal === "string" ? `palette="${pal}"` : `palette={[${pal.map((c) => `"${c}"`).join(", ")}]}`);
    if (v.speed !== 1) p.push(`speed={${v.speed}}`);
    if (v.intensity !== 1) p.push(`intensity={${v.intensity}}`);
    if (Number(v.spread) > 0) p.push(`spread={${v.spread}}`);
    const extra = p.length ? " " + p.join(" ") : "";
    const scenes: Record<string, string> = {
      button: `<Spectrum as="button" mode="edge"${extra} className="rounded-[20px] bg-black px-6 py-4 text-white">\n  Think with AI\n</Spectrum>`,
      logos: `<Spectrum mode="band" shape="ring" ink origin="28px 50%"${extra} className="rounded-full bg-muted">\n  <Logos />\n</Spectrum>`,
      voice: `<Spectrum mode="band" shape="dots" trigger="value" value={micLevel}${extra.replace(/ trigger="\w+"/, "")} className="rounded-3xl bg-card">\n  <Composer />\n</Spectrum>`,
      transfer: `<Spectrum mode="distort" play={runs} onPeak={() => setSent(true)}${extra} className="rounded-3xl bg-card">\n  {sent ? <Receipt /> : <Sending />}\n</Spectrum>`,
    };
    return `import { Spectrum } from "@hx/ui/effects/spectrum";\n\n${scenes[String(v.scene)]}\n\n/* CSS: recolor every Spectrum under a node */\n.promo { --hx-spectrum-1: var(--brand); --hx-spectrum-core: white; }`;
  },
  props: [
    { name: "mode", type: '"edge" | "band" | "distort"', default: '"edge"', description: "edge 边缘灯丝 + 辉光；band 色带（shape 选形状）；distort 模糊 + 色散过渡。" },
    { name: "shape", type: '"ring" | "dots"', default: '"ring"', description: "band 专用：ring 从 origin 扩散的波前；dots 底边的点阵，按 value 或节奏起伏。" },
    { name: "trigger", type: '"always" | "hover" | "once" | "play" | "value"', default: '"always"', description: "always 循环；hover 悬停、按住或键盘聚焦时（ring 每次进入放一圈，不停住）；once 挂载时一次；play 每当 play 变大一次；value 跟随 value。ring 的 once / play / hover 每圈都是独立的一层，从当时的 origin 出发，连按不会打断上一圈。" },
    { name: "play", type: "number", default: "0", description: "trigger=\"play\" 的计数，0 不播。" },
    { name: "value", type: "number", default: "0", description: "0–1。edge 亮度，ring 半径占比，dots 音量，distort 进度。" },
    { name: "palette", type: '"spectral" | "rainbow" | "aurora" | "prism" | string[]', default: "按模式", description: "命名色板或任意 CSS 颜色；edge 默认 spectral，dots 默认 rainbow，ring 默认 aurora，distort 默认 prism。" },
    { name: "speed", type: "number", default: "1", description: "时间倍数。1 是参考节奏：边光一圈 5.1 s，波前扩散 840 ms、停 60 ms、收回 330 ms，过渡 2.2 s。" },
    { name: "intensity", type: "number", default: "1", description: "亮度倍数，0–2；distort 时同时放大模糊和色散。" },
    { name: "spread", type: "number", default: "按模式", description: "px。edge 辉光范围 14；ring 不设时色带随半径等比放大，设了就是固定厚度；dots 最高 34；distort 峰值模糊 12。" },
    { name: "width", type: "number", default: "2", description: "边光线宽，px。" },
    { name: "origin / reach", type: "string / number", default: '"50% 50%" / 对角线', description: "ring 的圆心（CSS 位置）和最远走多远（px）；dots 的 origin 横向是亮格飞进飞出的位置，默认 92%。" },
    { name: "ink", type: "boolean", default: "false", description: "ring 同时染上层内容：浅色主题 lighten、深色 darken，深色笔画变成色带的颜色。" },
    { name: "density / split", type: "number", default: "3 / 3", description: "dots 的格子边长（间距为格子的 1/3）；distort 的峰值 RGB 错位，px。" },
    { name: "scan / exit", type: "boolean", default: "false", description: "dots 专用：scan 一团光沿底边来回扫（思考中）；exit 亮格拖着光尾飞向 origin 后隐藏，改回 false 时从 origin 飞进来。" },
    { name: "onPeak", type: "() => void", description: "distort 在最模糊的一刻调用，在这里切换内容。减弱动效时立即调用。" },
    { name: "as", type: "ElementType", default: '"div"', description: "外层元素；外层就是发光的表面，圆角和底色写在 className 上。" },
    { name: "--hx-spectrum-1..7 / --hx-spectrum-core", type: "CSS 变量", default: "--spectrum-1..7 / 近白", description: "彩虹色序与灯丝颜色，默认取主题令牌，可在任意祖先上覆盖。" },
  ],
};
