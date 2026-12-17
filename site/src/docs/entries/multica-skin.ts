import type { DocEntry } from "../types";

export const multicaSkin: DocEntry = {
  slug: "multica-skin",
  name: "MulticaSkin",
  en: "Multica skin",
  title: "Multica 皮肤",
  section: "ui",
  group: "展示",
  description:
    "第三套皮肤, 和强调色正交: <html data-skin=\"multica\"> 或任意容器上写 data-skin=\"multica\", 原生组件就换成 Multica (multica.ai) 的样子, 和复刻页 #/landing/multica 同一套令牌。亮色是浅灰外壳 (侧栏) 上放近白画布和白卡片, 近黑主按钮, 0.5rem 圆角, Inter 字体; 暗色是三级锌灰, 外壳最深, 画布, 卡片, 浮层依次亮一级。菜单和弹层 12px 圆角加表面描边和菜单投影, 对话框用浮层底色和大投影, 分段选中项是画布色加贴边浅影。颜色, 圆角, 阴影, 字体都是令牌 (theme.css), 令牌够不着的材质在 multica.css, 组件代码不分叉; Agent 组件仍是 DSH。顶栏的皮肤下拉框可整站切换。",
  file: "src/styles/multica.css",
  importFrom: "@hx/ui/theme",
  demo: () => import("./multica-skin.demo"),
  source: () => import("@/styles/multica.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 720,
  defaults: { skin: "multica" },
  componentDefaults: {},
  demoOnly: ["skin"],
  presets: [
    { label: "Multica", values: { skin: "multica" } },
    { label: "跟随站点", values: { skin: "site" } },
  ],
  controls: [{ type: "select", key: "skin", label: "皮肤", options: [{ value: "multica", label: "Multica" }, { value: "site", label: "跟随站点" }] }],
  usage: () => `import "@hx/ui/styles.css";
import "@hx/ui/fonts.css"; // Inter, multica 的 --font-sans; 不引就退回系统字体
import { ThemeProvider, useTheme, themeScript } from "@hx/ui/theme";

// 整站: 用户没选过时就是 multica; 选择存进 localStorage, themeScript 首屏写好 data-skin
<ThemeProvider defaultSkin="multica">{children}</ThemeProvider>

// 不经过 ThemeProvider 也行: 写死在标记里, 用户选过之前一直有效
<html data-skin="multica">

// 局部: 只换一块
<section data-skin="multica">...</section>`,
  props: [
    { name: "data-skin", type: "\"default\" | \"quiet\" | \"multica\"", description: "写在 <html> 上整站生效, 写在容器上只换那一块。" },
    { name: "ThemeProvider.defaultSkin", type: "ThemeSkin", default: "\"default\"", description: "用户没选过时的皮肤; 选过之后以 localStorage 里的为准。" },
    { name: "useTheme().skin / setSkin", type: "ThemeSkin", description: "读写当前皮肤, 和 accent / setAccent 互不影响。" },
    { name: "--multica-hover / --multica-selected", type: "color", description: "列表行, 导航项的悬停与选中底; 自己的列表想和 Multica 一致时直接用。" },
    { name: "--multica-edge", type: "color", description: "卡片, 菜单, 对话框的表面描边 (比 --border 深一级)。" },
    { name: "--multica-menu-shadow / --multica-scrim", type: "box-shadow / color", description: "菜单与弹层的投影, 对话框遮罩。卡片投影和对话框投影就是 --shadow-soft / --shadow-float。" },
    { name: "--multica-tooltip / --multica-faint", type: "color", description: "提示底色 (已接到 --hx-tooltip-bg) 与第三级文字 (占位符)。" },
  ],
};
