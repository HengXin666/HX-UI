import type { DocEntry } from "../types";

export const glow: DocEntry = {
  slug: "glow",
  name: "Glow",
  title: "流光",
  section: "ui",
  group: "反馈",
  description: "一道渐变光扫过内容：ink 只染文字笔画，放在任何底上，Agent 的“工作中”都用它；blend 给不透明的卡片、胶囊混合着色。颜色只取令牌，扫 1600ms 停 600ms，系统减弱动效时不出光。",
  file: "src/effects/glow.tsx",
  importFrom: "@/effects/glow",
  demo: () => import("./glow.demo"),
  source: () => import("@/effects/glow.tsx?raw").then((m) => m.default),
  defaults: { look: "ink", trigger: "always" },
  componentDefaults: { look: "blend", trigger: "hover" },
  presets: [
    { label: "工作中", values: { look: "ink", trigger: "always" } },
    { label: "悬停卡片", values: { look: "blend", trigger: "hover" } },
    { label: "复制成功", values: { look: "blend", trigger: "once" } },
  ],
  controls: [
    { type: "select", key: "look", label: "样子", options: [{ value: "ink", label: "ink 只染字" }, { value: "blend", label: "blend 混合着色" }] },
    { type: "select", key: "trigger", label: "触发", options: [{ value: "always", label: "常驻" }, { value: "hover", label: "悬停" }, { value: "once", label: "扫一次" }] },
  ],
  usage: (v) =>
    `import { Glow } from "@/effects/glow";\n\n<Glow look="${v.look}" trigger="${v.trigger}"${v.trigger === "once" ? " play={copied}" : ""}>正在运行 npm test</Glow>\n\n` +
    `// 整件换掉 Agent 组件里的“工作中”文字效果, 或只改颜色与时长\nimport { HxProvider } from "@hx/ui";\n\n<HxProvider effects={{ working: ({ children, className }) => <MyGlow className={className}>{children}</MyGlow> }}>\n  <App />\n</HxProvider>\n\n` +
    `/* CSS */\n:root { --hx-glow-1: var(--brand); --hx-glow-duration: 2600ms; }\n`,
  props: [
    { name: "look", type: '"blend" | "ink"', default: '"blend"', description: "ink 渐变裁到字上，光带外是字自己的颜色；blend 浅色主题 lighten、深色主题 darken，要放在不透明的底上。" },
    { name: "trigger", type: '"always" | "hover" | "once"', default: '"hover"', description: "always 常驻循环；hover 指针停留时循环，只在有悬停的设备上；once 每当 play 变大扫一次。" },
    { name: "play", type: "number", default: "0", description: "trigger=\"once\" 的播放计数，0 不扫。" },
    { name: "as", type: '"span" | "div"', default: '"span"', description: "外层元素；包块级内容用 div。" },
    { name: "--hx-glow-1..3", type: "CSS 变量", default: "info, chart-4, chart-3", description: "光的三段颜色，默认取令牌。" },
    { name: "--hx-glow-duration", type: "CSS 变量", default: "2200ms", description: "一轮总时长，前 8/11 扫、后 3/11 停。" },
    { name: "HxProvider effects.working", type: "(props: { children, className }) => ReactNode", description: "替换 Agent 组件里所有“工作中”文字（WorkingIndicator、输入框上方、工具行、计划当前步、运行中的折叠标题、图表渲染中）。" },
  ],
};
