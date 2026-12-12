import type { DocEntry } from "../types";

export const AI_BUTTON_PALETTES: Record<string, { label: string; value?: string | string[] }> = {
  spectral: { label: "光谱" },
  rainbow: { label: "彩虹", value: "rainbow" },
  aurora: { label: "极光", value: "aurora" },
  brand: { label: "品牌", value: ["var(--brand)", "var(--chart-2)", "var(--chart-4)", "var(--brand)"] },
  ice: { label: "冰蓝", value: ["var(--spectrum-5)", "var(--spectrum-6)", "var(--spectrum-7)", "var(--spectrum-5)"] },
};

const D = { trigger: "always", palette: "spectral", size: "md", speed: 1, intensity: 1, spread: 14, split: 7, boost: 1.6 };

export const aiButton: DocEntry = {
  slug: "ai-button",
  name: "AiButton",
  en: "AI Button",
  title: "AI 按钮",
  section: "ui",
  group: "操作",
  description: "给 AI 操作用的深色按钮：白热的灯丝沿圆角边缘游走、呼吸，变细的地方散成棱镜色边并碎成短划，外面一层柔光和淡淡的竖向漏光；图标和文字始终不动。悬停、按住或键盘聚焦时光跑得更快更亮，busy 时进入工作状态。颜色全走 --spectrum-1..7 和 --hx-ai-* 变量，触屏按住等同悬停，系统减弱动效时停在一帧静态光上。",
  file: "src/components/ui/ai-button.tsx",
  importFrom: "@/components/ui/ai-button",
  demo: () => import("./ai-button.demo"),
  source: () => import("@/components/ui/ai-button.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: false,
  defaults: D,
  componentDefaults: D,
  presets: [
    { label: "原作", values: D },
    { label: "悬停才亮", values: { ...D, trigger: "hover", boost: 1 } },
    { label: "长色边", values: { ...D, split: 9, spread: 18 } },
    { label: "安静", values: { ...D, speed: 0.5, intensity: 0.7, spread: 8, boost: 1.2 } },
    { label: "品牌色", values: { ...D, palette: "brand", split: 7 } },
    { label: "小号", values: { ...D, size: "sm", spread: 10 } },
  ],
  controls: [
    { type: "select", key: "trigger", label: "触发", options: [{ value: "always", label: "常驻" }, { value: "hover", label: "悬停 / 按住" }, { value: "once", label: "挂载时一次" }] },
    { type: "select", key: "palette", label: "配色", options: Object.entries(AI_BUTTON_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "select", key: "size", label: "尺寸", options: [{ value: "sm", label: "sm 40" }, { value: "md", label: "md 54" }, { value: "lg", label: "lg 64" }] },
    { type: "number", key: "speed", label: "速度", min: 0.25, max: 3, step: 0.05 },
    { type: "number", key: "intensity", label: "强度", min: 0, max: 2, step: 0.05 },
    { type: "number", key: "spread", label: "辉光", min: 0, max: 40, step: 1, unit: "px" },
    { type: "number", key: "split", label: "色边", min: 0, max: 16, step: 0.25, unit: "px" },
    { type: "number", key: "boost", label: "悬停加速", min: 1, max: 3, step: 0.1 },
  ],
  usage: (v) => {
    const pal = AI_BUTTON_PALETTES[String(v.palette)]?.value;
    const p: string[] = [];
    if (v.trigger !== D.trigger) p.push(`trigger="${v.trigger}"`);
    if (pal) p.push(typeof pal === "string" ? `palette="${pal}"` : `palette={[${pal.map((c) => `"${c}"`).join(", ")}]}`);
    if (v.size !== D.size) p.push(`size="${v.size}"`);
    for (const k of ["speed", "intensity", "spread", "split", "boost"] as const) if (v[k] !== D[k]) p.push(`${k}={${v[k]}}`);
    return `import { AiButton } from "@hx/ui/ui/ai-button";\n\n<AiButton${p.length ? " " + p.join(" ") : ""} busy={thinking} onClick={summarize}>\n  Think with AI\n</AiButton>\n\n/* CSS: recolor under any ancestor */\n.report { --hx-ai-face: black; --hx-ai-icon: var(--brand); --hx-spectrum-core: white; }`;
  },
  props: [
    { name: "children", type: "ReactNode", description: "按钮文字。" },
    { name: "icon", type: "ReactNode | null", default: "AiSparkle", description: "前置图标；null 不显示。AiSparkle 也单独导出。" },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "高 40 / 54 / 64 px，圆角、内边距、字号和线宽跟着变；md 与原作同尺寸。" },
    { name: "busy", type: "boolean", default: "false", description: "工作中：光至少以两倍速、更亮地流动，按钮带 aria-busy。" },
    { name: "boost", type: "number", default: "1.6", description: "悬停、按住或键盘聚焦时的速度倍数，亮度随之提高约三成；1 表示不变。" },
    { name: "trigger", type: '"always" | "hover" | "once" | "play" | "value"', default: '"always"', description: "always 常驻；hover 只在悬停、按住、聚焦时亮；once 挂载时亮一圈；play 每当 play 变大亮一圈；value 亮度跟随 value。" },
    { name: "palette", type: '"spectral" | "rainbow" | "aurora" | "prism" | string[]', default: '"spectral"', description: "色边的色序（灯丝前端到尾端），任意 CSS 颜色或令牌；spectral 是白光过棱镜的红到蓝，rainbow 多一段紫；全部叠在一起时是 --hx-spectrum-core。" },
    { name: "speed", type: "number", default: "1", description: "时间倍数，1 是一圈 5.1 s。" },
    { name: "intensity", type: "number", default: "1", description: "亮度倍数，0–2；超过 1 时更多的段过曝成白色。" },
    { name: "spread", type: "number", default: "14", description: "px，外层柔光的范围。" },
    { name: "split", type: "number", default: "7", description: "px，相邻色带沿边缘的错位；越大色边越长。0 只剩白光。" },
    { name: "width", type: "number", default: "按尺寸", description: "灯丝线宽，px；按尺寸 2.5 / 3.25 / 4。" },
    { name: "--hx-ai-face / --hx-ai-label / --hx-ai-icon", type: "CSS 变量", default: "由 --spectrum-7 混出", description: "按钮底色、文字色、图标与聚焦环颜色，可在任意祖先上覆盖。" },
  ],
};
