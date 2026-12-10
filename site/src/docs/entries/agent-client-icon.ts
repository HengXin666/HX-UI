import type { DocEntry } from "../types";

export const agentClientIcon: DocEntry = {
  slug: "agent-client-icon",
  name: "AgentClientIcon",
  title: "客户端图标",
  section: "ui",
  group: "Agent",
  sub: "会话",
  description:
    "区分「这是哪个 Agent 客户端」：Claude Code、Codex、Gemini CLI、GitHub Copilot、Qwen Code、DeepSeek、Mistral Vibe、Cursor、OpenCode、Kimi CLI 画品牌标志，认不出的（如自建 ACP）画通用机器人。可以直接传品牌 id，也可以传实例的 id / 名字 / 命令让它自己认。与 lucide 图标同尺寸同基线，尺寸跟随 className 或外层 [&_svg]:size-*。标志取自 Simple Icons（CC0，GitHub Copilot 为 MIT），商标归各公司，只作标识。",
  file: "src/agent/client-icon.tsx",
  importFrom: "@hx/ui/agent",
  demo: () => import("./agent-client-icon.demo"),
  source: () => import("@/agent/client-icon.tsx?raw").then((m) => m.default),
  stageHeight: 720,
  defaults: { tone: "brand" },
  componentDefaults: { tone: "mono" },
  controls: [
    {
      type: "select",
      key: "tone",
      label: "颜色",
      options: [
        { value: "brand", label: "品牌色" },
        { value: "mono", label: "跟随文字色" },
      ],
    },
  ],
  usage: (v) => `import { AgentClientIcon, agentClientOf, AGENT_CLIENTS } from "@hx/ui/agent";

// 品牌 id
<AgentClientIcon client="claude"${v.tone === "brand" ? ' tone="brand"' : ""} />

// 实例配置, 由组件自己认; 认不出画通用图标, 名字用实例名
<AgentClientIcon client={{ name: "Codex", cmd: "npx", args: ["-y", "@agentclientprotocol/codex-acp"] }}${v.tone === "brand" ? ' tone="brand"' : ""} className="size-5" />

// 按客户端分组 / 筛选
agentClientOf("gemini --experimental-acp"); // "gemini"
agentClientOf({ name: "自建 ACP", cmd: "./bin/review-agent" }); // null
`,
  props: [
    { name: "client", type: "AgentClientId | AgentClientLike | string", description: "品牌 id，或实例描述 { id, kind, name, cmd, args }，或一行命令。按 kind、id、name、cmd、args 的顺序认，先命中的字段说了算。" },
    { name: "tone", type: '"mono" | "brand"', default: '"mono"', description: "mono 跟随文字色；brand 用品牌色，Codex、Copilot、Cursor 这类黑白标志仍跟随文字色，暗色下可见。" },
    { name: "title", type: "string", description: "无障碍名与悬停提示。默认品牌名；认不出时用实例名，再没有就是「Agent」。" },
    { name: "className", type: "string", description: "尺寸与颜色。默认和 lucide 一样是 24，放进菜单、侧栏这类带 [&_svg]:size-* 的容器里自动跟随。" },
    { name: "AGENT_CLIENTS", type: "Record<AgentClientId, { id, name, color?, path?, match }>", description: "品牌表：名字、品牌色（黑白标志没有）、24×24 路径（Amp 没有公开标志，没有 path）、识别用的正则。" },
    { name: "agentClientOf(client)", type: "AgentClientId | null", description: "认出客户端，模型菜单分组、会话筛选用；认不出返回 null。" },
  ],
};
