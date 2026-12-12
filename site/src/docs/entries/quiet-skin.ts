import type { DocEntry } from "../types";

export const quietSkin: DocEntry = {
  slug: "quiet-skin",
  name: "QuietSkin",
  en: "Quiet skin",
  title: "Quiet 皮肤",
  section: "ui",
  group: "展示",
  description:
    "第二套皮肤, 和强调色正交: <html data-skin=\"quiet\"> 或任意容器上写 data-skin=\"quiet\", 原生组件就换成 inspora / Linear / OpenAI 那种安静的材质。暗色是近黑冷灰底 #09090b 和 #18181b 卡片, 7% 白描边, 顶部一道内高光, 大而柔的投影; 亮色是浅灰底上放白卡片, 8% 黑描边。文字按 92 / 58 / 40 / 25% 分层, 标题字距收紧到 -3%, 按钮和输入框变胶囊, 按下时渐变翻转并缩到 0.97, 开关和分段滑块用临界阻尼弹簧到位, 不过冲。颜色, 圆角, 阴影, 字距都是令牌 (theme.css), 令牌够不着的材质在 quiet.css, 组件代码不分叉; 不写 data-skin 时一切照旧。顶栏的皮肤下拉框可整站切换。",
  file: "src/styles/quiet.css",
  importFrom: "@hx/ui/theme",
  demo: () => import("./quiet-skin.demo"),
  source: () => import("@/styles/quiet.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  defaults: { skin: "quiet" },
  componentDefaults: {},
  demoOnly: ["skin"],
  presets: [
    { label: "Quiet", values: { skin: "quiet" } },
    { label: "跟随站点", values: { skin: "site" } },
  ],
  controls: [{ type: "select", key: "skin", label: "皮肤", options: [{ value: "quiet", label: "Quiet" }, { value: "site", label: "跟随站点" }] }],
  usage: () => `import { ThemeProvider, useTheme } from "@hx/ui/theme";

// 整站: 让 ThemeProvider 管, 选择存进 localStorage, themeScript 首屏就写好 data-skin
<ThemeProvider defaultSkin="quiet">{children}</ThemeProvider>

function SkinPicker() {
  const { skin, setSkin } = useTheme(); // "default" | "quiet"
  return <button onClick={() => setSkin(skin === "quiet" ? "default" : "quiet")}>{skin}</button>;
}

// 局部: 只换一块, 不经过 ThemeProvider
<section data-skin="quiet">...</section>`,
  props: [
    { name: "data-skin", type: "\"default\" | \"quiet\"", description: "写在 <html> 上整站生效, 写在容器上只换那一块。在 quiet 区域里再套一块 default 不会变回默认。" },
    { name: "ThemeProvider.defaultSkin", type: "\"default\" | \"quiet\"", default: "\"default\"", description: "用户没选过时的皮肤; 选过之后以 localStorage 里的为准。" },
    { name: "useTheme().skin / setSkin", type: "ThemeSkin", description: "读写当前皮肤, 和 accent / setAccent 互不影响, 两者可以任意组合。" },
    { name: "--quiet-edge / --quiet-lift", type: "box-shadow", description: "顶部内高光与卡片投影, 自己的面板想和卡片一个材质时直接用。" },
    { name: "--quiet-well / --quiet-thumb", type: "color", description: "凹槽 (输入框, 分段轨道) 与滑块的底色。" },
    { name: "--quiet-faint / --quiet-ghost", type: "color", description: "第三, 四级文字 (占位符, 禁用); 第一, 二级就是 foreground / muted-foreground。" },
    { name: "--ease-settle / --dur-settle", type: "easing / time", description: "临界阻尼弹簧 (stiffness 520, damping 46) 的 CSS 采样, 400ms; 默认皮肤也能用。" },
  ],
};
