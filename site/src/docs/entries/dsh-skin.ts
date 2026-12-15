import type { DocEntry } from "../types";
import { DSH_TOKENS } from "./dsh-skin/tokens";

export const dshSkin: DocEntry = {
  slug: "dsh-skin",
  name: "DshSkin",
  en: "DSH skin",
  title: "DSH 皮肤",
  section: "ui",
  group: "展示",
  description: `第三套皮肤, 取自 DeepSeek Harness 0.3 网页端: <html data-skin="dsh"> 或任意容器上写 data-skin="dsh", 颜色, 描边, 圆角, 阴影, 动效与字体换成 DSH 的令牌, 亮暗两套。偏蓝的中性灰阶, 黑 / 白 4 10 12 16% 的描边, 画布 #fff / #151517, 正文 14px, 系统字体栈 (PingFang SC), 等宽 SF Mono / JetBrains Mono。下表是唯一的映射表 (${DSH_TOKENS.length} 个令牌): dsh.css 由它生成, npm run check:dsh 在无头 Chromium 里逐个比对计算值和 DSH 实测值。--hx-agent-* 是对话界面用的令牌, 默认皮肤在 agent.css 里有对应的值, 组件只读令牌就能两边都对。`,
  file: "src/styles/dsh.css",
  importFrom: "@hx/ui/theme",
  demo: () => import("./dsh-skin.demo"),
  source: () => import("@/styles/dsh.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  defaults: { skin: "dsh" },
  componentDefaults: {},
  demoOnly: ["skin"],
  presets: [
    { label: "DSH", values: { skin: "dsh" } },
    { label: "跟随站点", values: { skin: "site" } },
  ],
  controls: [{ type: "select", key: "skin", label: "皮肤", options: [{ value: "dsh", label: "DSH" }, { value: "site", label: "跟随站点" }] }],
  usage: () => `import { ThemeProvider } from "@hx/ui/theme";

// 整站
<ThemeProvider defaultSkin="dsh">{children}</ThemeProvider>

// 局部: 只换一块
<section data-skin="dsh">...</section>

// 组件里读对话令牌, 默认皮肤和 dsh 都有值
<span className="text-[length:var(--hx-agent-flow-text)] leading-[var(--hx-agent-flow-leading)] text-[var(--hx-agent-label-tertiary)]" />`,
  props: [
    { name: "data-skin", type: "\"default\" | \"quiet\" | \"dsh\"", description: "写在 <html> 上整站生效, 写在容器上只换那一块; 和 data-theme 强调色同开时中性色与强调色都听 dsh。" },
    { name: "--hx-agent-label-tertiary / -caption", type: "color", description: "过程行与说明文字 (DSH label tertiary / caption)。" },
    { name: "--hx-agent-bubble / -output / -code-block", type: "color", description: "用户气泡, 工具输出卡, 代码块底色。" },
    { name: "--hx-agent-state-running / -done / -idle / -error", type: "color", description: "状态点与状态文字。" },
    { name: "--hx-agent-deep-diving / -shimmer, --hx-agent-label-shimmer", type: "color", description: "进行中标题的蓝色与微光高光。" },
    { name: "--hx-agent-text / -flow-text / -header-text / -code-text ...", type: "length", description: "字号与行高: 正文 14/24, 过程行 13/24, 轮次标题 14/24, 代码 12/19, 代码块 11/19。" },
    { name: "--hx-agent-dur-* / --hx-agent-ease / -ease-enter", type: "time / easing", description: "折叠 70 / 50 / 110ms, 颜色 100ms, 流动 160ms, 进场 140ms; cubic-bezier(0.4, 0, 0.2, 1) 与 (0.2, 0.8, 0.2, 1)。" },
  ],
};
