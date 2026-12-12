import type { DocEntry } from "../types";

export const quietLanding: DocEntry = {
  slug: "quiet-landing",
  name: "QuietLanding",
  en: "Quiet vs Native",
  title: "支付产品落地页",
  section: "pages",
  group: "金融",
  description:
    "同一张支付产品落地页的三种材质; Quiet 用页面内自写的控件: 近黑的冷灰底, 白色低透明度描边, 顶部一道内高光, 内外圆角套嵌, 用白色透明度分文字层级, 弹簧动效; Native 只用 @hx/ui 原生组件和默认皮肤; Native + quiet 是同一份原生代码换上 quiet 皮肤 (data-skin=\"quiet\"); 文案, 布局, 交互完全一致, 只换材质; 并排视图左右对比, 地址参数 style=quiet|native|native-quiet|split|split-quiet",
  file: "site/src/docs/entries/quiet-landing/quiet-page.tsx",
  importFrom: "site/src/docs/entries/quiet-landing",
  demo: () => import("./quiet-landing.demo"),
  source: () => import("./quiet-landing/quiet-kit.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 640,
  remountOnChange: false,
  fullPage: { label: "支付产品落地页", load: () => import("./quiet-landing.full") },
  defaults: { style: "quiet" },
  componentDefaults: {},
  demoOnly: ["style"],
  presets: [
    { label: "Quiet", values: { style: "quiet" } },
    { label: "Native", values: { style: "native" } },
    { label: "Native + quiet", values: { style: "native-quiet" } },
    { label: "并排", values: { style: "split" } },
    { label: "并排 quiet", values: { style: "split-quiet" } },
  ],
  controls: [{ type: "select", key: "style", label: "材质", options: [{ value: "quiet", label: "Quiet" }, { value: "native", label: "Native" }, { value: "native-quiet", label: "Native + quiet" }, { value: "split", label: "并排" }, { value: "split-quiet", label: "并排 quiet" }] }],
  usage: () => `// 整页: #/pages/quiet-landing/full?style=quiet | native | native-quiet | split | split-quiet
// Native + quiet 不改页面代码, 只给 <html> 加 data-skin="quiet"
// Quiet 的控件在 site/src/docs/entries/quiet-landing/quiet-kit.tsx, 不进库导出
import { QButton, QSegmented, QSwitch, QInput, SwapText } from "./quiet-landing/quiet-kit";`,
  props: [
    { name: "style", type: "\"quiet\" | \"native\" | \"native-quiet\" | \"split\" | \"split-quiet\"", default: "\"quiet\"", description: "地址查询串里的材质: quiet 自写控件, native 原生组件 + 默认皮肤, native-quiet 原生组件 + quiet 皮肤; split 并排 quiet 与 native, split-quiet 并排 quiet 与 native-quiet (桌面端左右, 窄屏上下)" },
    { name: "embed", type: "\"1\"", description: "隐藏底部的材质切换条, 并排视图里的两个 iframe 用它" },
  ],
};
