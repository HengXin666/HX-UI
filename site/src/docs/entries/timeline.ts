import type { DocEntry } from "../types";

export const timeline: DocEntry = {
  slug: "timeline",
  name: "Timeline",
  title: "时间线",
  section: "ui",
  group: "展示",
  description: "按时间排的一串事件: 竖排节点 + 连线, 每项 标题 / 谁 / 时间 / 正文。语气 (success warning destructive info muted) 只染节点, 文字照常; 节点可换成图标; live 的节点外圈脉冲, 读屏念 \"进行中\", 减弱动效时不动。时间放在标题行尾 (默认) 或左侧一列 (日志式)。连线读 --hx-timeline-rail, 默认语气的节点读 --hx-timeline-dot。和步骤条 (Steps) 不同: 不表示 \"做到第几步\", 只记录发生了什么。无状态, server-safe。",
  file: "src/components/ui/timeline.tsx",
  importFrom: "@/components/ui/timeline",
  demo: () => import("./timeline.demo"),
  source: () => import("@/components/ui/timeline.tsx?raw").then((m) => m.default),
  stageHeight: 420,
  defaults: { density: "default", timePosition: "end", icons: false },
  componentDefaults: { density: "default", timePosition: "end" },
  demoOnly: ["icons"],
  presets: [
    { label: "默认", values: { density: "default", timePosition: "end", icons: false } },
    { label: "日志式", values: { timePosition: "start", density: "compact" } },
    { label: "图标节点", values: { icons: true } },
  ],
  controls: [
    { type: "select", key: "density", label: "密度", options: [{ value: "default", label: "默认" }, { value: "compact", label: "紧凑" }] },
    { type: "select", key: "timePosition", label: "时间", options: [{ value: "end", label: "行尾" }, { value: "start", label: "左侧一列" }] },
    { type: "toggle", key: "icons", label: "图标节点" },
  ],
  usage: (v) => `import { Timeline } from "@/components/ui/timeline";

<Timeline${v.density !== "default" ? ` density="${v.density}"` : ""}${v.timePosition !== "end" ? ` timePosition="${v.timePosition}"` : ""}
  aria-label="回合进展"
  items={[
    { title: "生成排期草稿", who: "规划 Agent", time: "09:40", tone: "success" },
    { title: "等待你批准预算", who: "财务 Agent", time: "10:05", tone: "warning", text: "需要你在 Hark 里批准。" },
    { title: "正在重跑测试", who: "开发组 Agent", time: "刚刚", live: true },
  ]}
/>`,
  props: [
    { name: "items", type: "{ key?, title, text?, time?, who?, tone?, icon?, live? }[]", description: "事件, 从上到下; 最后一项不画连线。" },
    { name: "items[].tone", type: "\"default\" | \"success\" | \"warning\" | \"destructive\" | \"info\" | \"muted\"", default: "\"default\"", description: "只染节点; 读屏在标题后念语气文字。" },
    { name: "items[].live", type: "boolean", description: "进行中: 节点脉冲, 读屏念 \"进行中\"。" },
    { name: "density", type: "\"default\" | \"compact\"", default: "\"default\"", description: "项与项的间距。" },
    { name: "timePosition", type: "\"end\" | \"start\"", default: "\"end\"", description: "时间在标题行尾, 或节点左侧一列。" },
    { name: "toneLabels", type: "Partial<Record<tone, string>>", description: "读屏念的语气文字, 默认 成功 / 注意 / 失败 / 提示。" },
  ],
  themeVars: [
    { name: "--hx-timeline-rail", default: "var(--border)", description: "连线颜色" },
    { name: "--hx-timeline-dot", default: "var(--brand)", description: "默认语气的节点颜色" },
  ],
};
