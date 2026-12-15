import type { DocEntry } from "../types";
import { DSH_TOKENS } from "./dsh-skin/tokens";

export const dshSkin: DocEntry = {
  slug: "dsh-skin",
  name: "AgentDshTokens",
  en: "Agent DSH tokens",
  title: "Agent 令牌 (对齐 DSH)",
  section: "ui",
  group: "Agent",
  description: `Agent 组件的观感对齐 DeepSeek Harness 0.3 网页端: 对话, 过程行, 状态点, 气泡, 代码块读的 --hx-agent-* 令牌默认就是 DSH 的值, 亮暗两套, 不用开任何开关。DSH 不是皮肤: 只有 Agent 组件读这些令牌, 按钮, 卡片, 输入框等其他控件和站点的皮肤, 强调色都不受影响。下表是唯一的映射表 (${DSH_TOKENS.length} 个令牌): agent.css 里的令牌块由它生成, npm run check:dsh 在无头 Chromium 里逐个比对计算值和 DSH 实测值, 并证明 agent.css 不改任何基础令牌。宿主想换 Agent 的观感, 覆盖这些令牌即可。`,
  file: "src/agent/agent.css",
  importFrom: "@hx/ui/agent",
  demo: () => import("./dsh-skin.demo"),
  source: () => import("@/agent/agent.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  defaults: {},
  componentDefaults: {},
  presets: [],
  controls: [],
  usage: () => `import "@hx/ui/agent.css"; // 或发布包的 styles.css, Agent 令牌已经是 DSH 的值

// 组件里读对话令牌
<span className="text-[length:var(--hx-agent-flow-text)] leading-[var(--hx-agent-flow-leading)] text-[var(--hx-agent-label-tertiary)]" />

// 宿主自己换 Agent 的观感: 覆盖令牌, 不影响其他控件
:root { --hx-agent-bubble: var(--muted); }`,
  props: [
    { name: "--hx-agent-label-secondary / -tertiary / -caption", type: "color", description: "过程行悬停, 过程行与说明文字 (DSH label secondary / tertiary / caption)。" },
    { name: "--hx-agent-bubble / -output / -code-block", type: "color", description: "用户气泡, 工具输出卡, 代码块底色。" },
    { name: "--hx-agent-state-running / -done / -idle / -error", type: "color", description: "状态点与状态文字。" },
    { name: "--hx-agent-deep-diving / -shimmer, --hx-agent-label-shimmer", type: "color", description: "进行中标题的蓝色与微光高光。" },
    { name: "--hx-agent-text / -flow-text / -header-text / -code-text ...", type: "length", description: "字号与行高: 正文 14/24, 过程行 13/24, 轮次标题 14/24, 代码 12/19, 代码块 11/19。" },
    { name: "--hx-agent-dur-* / --hx-agent-ease / -ease-enter", type: "time / easing", description: "折叠 70 / 50 / 110ms, 颜色 100ms, 流动 160ms, 进场 140ms; cubic-bezier(0.4, 0, 0.2, 1) 与 (0.2, 0.8, 0.2, 1)。" },
  ],
};
