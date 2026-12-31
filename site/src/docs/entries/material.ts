import type { DocEntry } from "../types";

export const material: DocEntry = {
  slug: "material",
  name: "Material",
  en: "Window material",
  title: "窗口材质与字号",
  section: "ui",
  group: "展示",
  description:
    "和皮肤 (颜色) 正交的另一条轴: <html data-material=\"flat | paper | glass | relief | solid\"> 换外壳的质感, 每档是一组数值令牌 (圆角, 内容面与外壳的缝, 发丝边, 投影, 模糊, 透明度, 噪点), 只作用在 Sidebar variant=\"inset\" + SidebarInset, 卡片, 浮层, 以及宿主自己打了 data-hx-region=\"window | sidebar | sheet | popover | dialog\" 的元素; 组件代码不分叉, 不写 data-material 时画面完全不变。外观页三档用 SHELL_LOOKS: 平面 = flat 且缝为 0 (只靠间距分区, Codex 式), 嵌板 = flat (内容浮在圆角面里, Antigravity 式), 壁纸 = glass + ShellBackdrop (壁纸层, 侧栏和内容面半透明)。基准字号 --hx-font-size: text-sm 就是它, text-xs / base / lg / xl 按原来的差值跟着走, 不写时与 Tailwind 默认值相同。系统减少透明度时模糊归零, 面不透明。",
  file: "src/styles/material.css",
  importFrom: "@hx/ui/theme",
  demo: () => import("./material.demo"),
  source: () => import("@/styles/material.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  defaults: { look: "inset", fontSize: 14, backdrop: true },
  componentDefaults: {},
  demoOnly: ["look", "fontSize", "backdrop"],
  presets: [
    { label: "平面", values: { look: "flat" } },
    { label: "嵌板", values: { look: "inset" } },
    { label: "壁纸", values: { look: "wallpaper" } },
  ],
  controls: [
    {
      type: "select", key: "look", label: "材质",
      options: [
        { value: "flat", label: "平面 (flat, 无缝)" },
        { value: "inset", label: "嵌板 (flat)" },
        { value: "wallpaper", label: "壁纸 (glass + 壁纸层)" },
        { value: "paper", label: "paper" },
        { value: "glass", label: "glass" },
        { value: "relief", label: "relief" },
        { value: "solid", label: "solid" },
      ],
    },
    { type: "number", key: "fontSize", label: "字号", min: 12, max: 15, step: 1, unit: "px" },
    { type: "toggle", key: "backdrop", label: "glass / relief 铺壁纸层" },
  ],
  usage: () => `import { shellLookAttrs, THEME_MATERIALS } from "@hx/ui/theme";
import { ShellBackdrop } from "@hx/ui/ui/shell-backdrop";

// 外观页的三档 + 字号 -> 写到 <html> 上
const { "data-material": material, style } = shellLookAttrs("wallpaper", 13);
document.documentElement.dataset.material = material; // "glass"
for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);

// 壁纸档: 外壳最前面铺一层; 不给 image 时用强调色画抽象渐变
<ShellBackdrop image="/wallpapers/arches.webp" dim={0.35} blur={0} />

// 宿主自己的外壳: 打稳定的区域属性, 材质就能作用上去
<div data-hx-region="window"><aside data-hx-region="sidebar" /><main data-hx-region="sheet" /></div>`,
  props: [
    { name: "data-material", type: "\"flat\" | \"paper\" | \"glass\" | \"relief\" | \"solid\"", description: "写在 <html> (或外壳容器) 上; 不写时一切照旧。" },
    { name: "--hx-sheet-gap / --hx-sheet-radius", type: "length", default: "0.5rem / 0.75rem (flat)", description: "内容面与外壳的缝和圆角。" },
    { name: "--hx-sheet-edge / --hx-sheet-shadow / --hx-sheet-bg", type: "box-shadow / color", description: "发丝边 (含高光), 投影, 内容面底色 (平面档取外壳底)。" },
    { name: "--hx-sheet-alpha / --hx-sidebar-alpha / --hx-shell-alpha", type: "percentage", default: "100%", description: "面的不透明度; glass 只在有 ShellBackdrop 时变透。" },
    { name: "--hx-blur-sidebar / --hx-blur-surface / --hx-blur-overlay", type: "length", default: "0px", description: "侧栏, 内容面, 浮层的背景模糊 (glass 18 / 14 / 24px)。" },
    { name: "--hx-elevation-card / --hx-elevation-float / --hx-noise", type: "box-shadow / number", description: "卡片与浮层投影, 纸面噪点强度。" },
    { name: "--hx-font-size", type: "length", default: "0.875rem", description: "基准字号 (text-sm); text-xs -2px, base +2px, lg +4px, xl +6px。写在 <html> 上整站生效。" },
    { name: "SHELL_LOOKS / shellLookAttrs(look, fontSize?)", type: "Record<ShellLook, ShellLookSpec>", description: "外观页三档 flat (平面) / inset (嵌板) / wallpaper (壁纸) 到材质与覆盖变量的映射。" },
    { name: "ShellBackdrop", type: "{ image?, variant?: \"aurora\" | \"none\", dim?, blur?, calm?: \"start\" | \"none\", position? }", description: "壁纸层: 外壳底色 + 图片或强调色渐变 + 压暗 + 侧栏一侧渐隐; 变量 --hx-wallpaper, --hx-wallpaper-dim, --hx-wallpaper-blur。" },
  ],
};
