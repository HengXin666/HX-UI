import type { DocEntry, Values } from "../types";

/** Panel palettes: scene keeps each card's own (prism, ember, tide) */
export const DT_PALETTES: Record<string, { label: string; name?: string; colors?: readonly string[] }> = {
  scene: { label: "原版" },
  prism: { label: "棱镜", name: "prism" },
  ember: { label: "余烬", name: "ember" },
  tide: { label: "潮汐", name: "tide" },
  brand: { label: "品牌", colors: ["var(--chart-2)", "var(--brand)", "var(--brand)", "var(--chart-4)", "var(--brand)"] },
  mono: { label: "单色", colors: ["var(--foreground)", "var(--muted-foreground)"] },
};

const D = { scene: "all", palette: "scene", pixelScale: 1, density: 1, speed: 1, glitch: 1, glow: 0.35, ring: true, lift: true };

function usage(v: Values) {
  const p = DT_PALETTES[String(v.palette)];
  const x = Number(v.pixelScale);
  const props = [
    `state={done ? "boarding-pass" : "flight"}`,
    p?.name ? `palette="${p.name}"` : p?.colors ? `palette={[${p.colors.map((c) => `"${c}"`).join(", ")}]}` : "",
    x !== 1 ? `pixelSize={${4 * x}}` : "",
    Number(v.density) !== 1 ? `density={${v.density}}` : "",
    Number(v.speed) !== 1 ? `speed={${v.speed}}` : "",
    Number(v.glitch) !== 1 ? `glitch={${v.glitch}}` : "",
    Number(v.glow) !== 0.35 ? `glow={${v.glow}}` : "",
    v.ring ? "" : "ring={0}",
    v.lift ? "" : "lift={0}",
    `className="rounded-[28px] bg-card"`,
  ].filter(Boolean);
  return `import { DitherTransition } from "@hx/ui/effects/dither-transition";

const [done, setDone] = useState(false);

{/* 换 state 就换内容: 波从按下的按钮出发, 旧内容在前沿外故障散去, 新内容在前沿后显影 */}
<DitherTransition
  ${props.join("\n  ")}
>
  {done ? <BoardingPass /> : <Flight onConfirm={() => setDone(true)} />}
</DitherTransition>

{/* 胶囊条: 横向扫过 */}
<DitherTransition state={joined} shape="linear" direction={-90} palette="tide" className="rounded-full bg-card">…</DitherTransition>`;
}

export const ditherTransition: DocEntry = {
  slug: "dither-transition",
  name: "DitherTransition",
  title: "抖动波切换",
  section: "visual",
  group: "交互",
  description:
    "状态切换的像素波: 按下按钮, 按钮先被有序抖动吃掉, 一团彩色像素雾在它周围聚起, 随后一道密集的多彩前沿扫过整张卡, 前沿外的旧内容 RGB 分离着故障散去, 前沿后新内容带着故障显影再稳定, 卡片边框的像素点最后才褪; 包住任何卡片, 换 state 即触发, 配色只取主题令牌, 像素大小, 密度, 速度, 故障强度, 光晕, 边框与起点都可调",
  file: "src/effects/dither-transition.tsx",
  importFrom: "@/effects/dither-transition",
  demo: () => import("./dither-transition.demo"),
  source: () => import("@/effects/dither-transition.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: false,
  defaults: D,
  componentDefaults: D,
  presets: [
    { label: "原版 · 三个场景", values: { ...D } },
    { label: "值机 → 登机牌", values: { ...D, scene: "flight" } },
    { label: "部署 → 已上线", values: { ...D, scene: "deploy" } },
    { label: "设计评审 → 已入会", values: { ...D, scene: "call" } },
    { label: "品牌色大像素", values: { ...D, palette: "brand", pixelScale: 1.75, glow: 0.6 } },
    { label: "安静版", values: { ...D, palette: "mono", glitch: 0, ring: false, lift: false, speed: 1.3 } },
  ],
  controls: [
    { type: "select", key: "scene", label: "场景", options: [{ value: "all", label: "全部" }, { value: "flight", label: "值机" }, { value: "deploy", label: "部署" }, { value: "call", label: "会议" }] },
    { type: "select", key: "palette", label: "配色", options: Object.entries(DT_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "number", key: "pixelScale", label: "像素倍数", min: 0.5, max: 3, step: 0.25, unit: "×" },
    { type: "number", key: "density", label: "密度", min: 0.3, max: 2, step: 0.05, unit: "×" },
    { type: "number", key: "speed", label: "速度", min: 0.25, max: 3, step: 0.05, unit: "×" },
    { type: "number", key: "glitch", label: "故障", min: 0, max: 2, step: 0.1, unit: "×" },
    { type: "number", key: "glow", label: "光晕", min: 0, max: 1, step: 0.05 },
    { type: "toggle", key: "ring", label: "边框余光" },
    { type: "toggle", key: "lift", label: "按下浮起" },
  ],
  usage,
  props: [
    { name: "state", type: "React.Key", description: "内容的身份; 变化时播一次: 旧 children 留在前沿外故障散去, 新 children 在前沿后显影" },
    { name: "children", type: "ReactNode", description: "当前状态的内容; 布局写在 children 里, 外层只负责卡片表面 (背景, 圆角)" },
    { name: "origin", type: '"control" | [number, number]', default: '"control"', description: "control 从刚按下 (或键盘聚焦) 的按钮中心出发, 没有就从底边中点; 也可给相对区域的 0–1 坐标" },
    { name: "shape", type: '"radial" | "linear"', default: '"radial"', description: "radial 从起点向外扩; linear 沿 direction 平推, 适合胶囊条" },
    { name: "direction", type: "number", default: "0", description: "linear 的行进方向, 度; 0 向上, 90 向右, -90 向左" },
    { name: "palette", type: '"prism" | "ember" | "tide" | string[]', default: '"prism"', description: "从前沿到尾迹的颜色, 支持 var(--token); prism 绿黄边, 橙红带, 品红紫尾; ember 暖色; tide 青绿到蓝紫; 每个都能用 --hx-dither-1..8 覆盖" },
    { name: "speed", type: "number", default: "1", description: "时间倍数" },
    { name: "density", type: "number", default: "1", description: "像素波强度倍数, 0–2" },
    { name: "pixelSize", type: "number", default: "4", description: "像素格距, px" },
    { name: "gap", type: "number", default: "0.5", description: "格间隙, px" },
    { name: "glitch", type: "number", default: "1", description: "内容的 RGB 分离与扭曲强度, 0–2; 0 关闭" },
    { name: "glow", type: "number", default: "0.35", description: "像素周围的柔光, 0–1" },
    { name: "ring", type: "number", default: "2.5", description: "前沿过后边框上闪烁的像素圈, 单位格; 0 关闭" },
    { name: "lift", type: "number", default: "0.02", description: "播放时卡片放大的比例, 0 关闭" },
    { name: "onDone", type: "() => void", description: "波播完时调用" },
  ],
};
