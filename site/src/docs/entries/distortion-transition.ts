import type { DocEntry } from "../types";

export const DISTORT_DEMO_PALETTES: Record<string, { label: string; value?: string | string[] }> = {
  auto: { label: "按场景" },
  prism: { label: "棱镜", value: "prism" },
  success: { label: "成功绿", value: ["var(--success)", "var(--spectrum-4)", "var(--spectrum-5)", "var(--spectrum-3)", "var(--success)"] },
  ocean: { label: "深海蓝", value: ["var(--spectrum-5)", "var(--spectrum-6)", "var(--spectrum-6)"] },
  brand: { label: "品牌", value: ["var(--brand)", "var(--chart-2)", "var(--chart-4)"] },
};

const D = { sweep: "auto", palette: "auto", speed: 1, intensity: 1, blur: 14, split: 3 };

export const distortionTransition: DocEntry = {
  slug: "distortion-transition",
  name: "DistortionTransition",
  en: "Distortion",
  title: "失真过渡",
  section: "visual",
  group: "交互",
  description:
    "状态切换时，内容先出现 RGB 色散和细微的波纹，一道柔和的珠光拱从底边升起，把经过的地方磨成毛玻璃；在完全看不清的那一刻换成新状态，再清晰回来，边缘留一圈余光慢慢退去。通知胶囊用 wipe：波前从左扫到右，身后已是新内容。按钮放在 footer 里不被模糊。颜色全走 --spectrum 令牌，触屏与鼠标一样，系统减弱动效时直接换状态。",
  file: "src/effects/distortion-transition.tsx",
  importFrom: "@/effects/distortion-transition",
  demo: () => import("./distortion-transition.demo"),
  source: () => import("@/effects/distortion-transition.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: false,
  defaults: { ...D, scene: "transfer" },
  componentDefaults: D,
  demoOnly: ["scene"],
  presets: [
    { label: "转账确认", values: { ...D, scene: "transfer" } },
    { label: "加密通知", values: { ...D, scene: "crypto" } },
    { label: "积分到账", values: { ...D, scene: "credits" } },
    { label: "慢放", values: { ...D, scene: "transfer", speed: 0.4 } },
    { label: "强失真", values: { ...D, scene: "transfer", intensity: 1.5, blur: 22, split: 6 } },
    { label: "卡片也扫过去", values: { ...D, scene: "transfer", sweep: "wipe", palette: "ocean" } },
    { label: "品牌色", values: { ...D, scene: "credits", palette: "brand" } },
  ],
  controls: [
    { type: "select", key: "scene", label: "场景", options: [{ value: "transfer", label: "转账卡片" }, { value: "crypto", label: "加密货币通知" }, { value: "credits", label: "购买积分" }] },
    { type: "select", key: "sweep", label: "扫法", options: [{ value: "auto", label: "按场景" }, { value: "melt", label: "melt 整体融化" }, { value: "wipe", label: "wipe 波前扫过" }] },
    { type: "select", key: "palette", label: "配色", options: Object.entries(DISTORT_DEMO_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "number", key: "speed", label: "速度", min: 0.25, max: 3, step: 0.05 },
    { type: "number", key: "intensity", label: "强度", min: 0, max: 2, step: 0.05 },
    { type: "number", key: "blur", label: "模糊", min: 0, max: 40, step: 1, unit: "px" },
    { type: "number", key: "split", label: "色散", min: 0, max: 12, step: 0.5, unit: "px" },
  ],
  usage: (v) => {
    const pal = DISTORT_DEMO_PALETTES[String(v.palette)].value;
    const p: string[] = [];
    if (v.sweep !== "auto") p.push(`sweep="${v.sweep}"`);
    else if (v.scene === "crypto") p.push(`sweep="wipe"`);
    if (pal) p.push(typeof pal === "string" ? `palette="${pal}"` : `palette={[${pal.map((c) => `"${c}"`).join(", ")}]}`);
    for (const k of ["speed", "intensity", "blur", "split"] as const) if (v[k] !== D[k]) p.push(`${k}={${v[k]}}`);
    const extra = p.length ? " " + p.join(" ") : "";
    return (
      `import { DistortionTransition } from "@hx/ui/effects/distortion-transition";\n\n` +
      `<DistortionTransition\n  state={sent}${extra}\n  footer={<Button onClick={confirm}>{sent ? "Done" : "Confirm"}</Button>}\n  className="rounded-[30px] bg-card p-4"\n>\n  {sent ? <Receipt /> : <Review />}\n</DistortionTransition>\n\n` +
      `/* CSS: recolor the light under any node */\n.wallet { --hx-spectrum-3: var(--brand); --hx-spectrum-core: white; }`
    );
  },
  props: [
    { name: "state", type: "string | number | boolean", description: "当前状态的标识。每变一次播一次过渡；旧内容留在屏幕上，直到光把它盖住才换成新内容。" },
    { name: "children", type: "ReactNode", description: "当前状态要显示的内容，会被模糊、色散。" },
    { name: "footer", type: "ReactNode", description: "放在光上方、始终清晰的控件（如按钮），随状态一起换。标签可以用 opacity: var(--hx-distort-label) 在换的那一刻淡出淡入。" },
    { name: "sweep", type: '"melt" | "wipe"', default: '"melt"', description: "melt 珠光拱从底边升起，整块磨砂后在峰值换内容；wipe 波前从 origin 扫过，只磨砂波前，身后已是新内容，适合胶囊通知。" },
    { name: "palette", type: '"prism" | "rainbow" | "aurora" | string[]', default: '"prism"', description: "命名色板或任意 CSS 颜色。第一个是拱的外缘，中间一个是内缘，最后一个落在左侧；余光沿边缘按同样的顺序分布。" },
    { name: "speed", type: "number", default: "1", description: "时间倍数。1 是参考节奏：一轮 2.2 s，melt 在 0.8 s 换内容，wipe 在波前扫过右端的 1.06 s 换内容。" },
    { name: "intensity", type: "number", default: "1", description: "亮度倍数，0–2；同时放大模糊和色散。" },
    { name: "blur", type: "number", default: "14", description: "峰值毛玻璃半径，px。" },
    { name: "split", type: "number", default: "3", description: "峰值 RGB 错位，px；波纹幅度跟着它走。" },
    { name: "width", type: "number", default: "2", description: "余光的基准宽度，px；余光向内渗进约 7 倍。" },
    { name: "origin / reach", type: "string / number", default: '"50% 92%" / 自动', description: "melt 珠光拱的圆心（CSS 位置）与最远半径；默认走到最远的角再多一条光带。wipe 总是从左扫到右。" },
    { name: "onSwap", type: "(state) => void", description: "新状态上屏时调用。减弱动效时立即调用。" },
    { name: "as", type: "ElementType", default: '"div"', description: "外层元素；外层就是发光的表面，圆角和底色写在 className 上。" },
    { name: "--hx-spectrum-1..7 / --hx-spectrum-core", type: "CSS 变量", default: "--spectrum-1..7 / 近白", description: "色板令牌与光带中心的近白色，可在任意祖先上覆盖。" },
  ],
};
