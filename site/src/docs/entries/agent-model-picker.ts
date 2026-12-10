import type { DocEntry } from "../types";

export const agentModelPicker: DocEntry = {
  slug: "model-picker",
  name: "AgentModelPicker",
  title: "模型选择",
  section: "ui",
  group: "Agent",
  sub: "会话",
  description:
    "输入框控件栏右边的 Agent + 模型菜单（学 T3 Code）。触发器是 Agent 图标 + 模型名（太长截断，悬停看全名）；弹层左边一列是「收藏与最近」和各个 Agent，右边搜索 + 分组模型，组头吸顶，模型行右边的星标收藏。打开就能打字，搜索跨全部 Agent：名字开头 > 名字包含 > id / 简介 > Agent 名，同分收藏靠前。←→（搜索框为空时）或 Ctrl/⌘+Shift+↑↓ 换 Agent。手机上是底部弹层，先列收藏与最近和 Agent，点进去再选模型。收藏与最近由你存，组件只显示。",
  file: "src/agent/model-picker.tsx",
  importFrom: "@hx/ui/agent",
  demo: () => import("./agent-model-picker.demo"),
  source: () => import("@/agent/model-picker.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 620,
  remountOnChange: false,
  defaults: { picks: true, sheet: false, effort: "separate" },
  componentDefaults: { picks: false, sheet: false, effort: "separate" },
  presets: [
    { label: "收藏与最近", values: { picks: true, sheet: false, effort: "separate" } },
    { label: "手机弹层", values: { picks: true, sheet: true, effort: "inline" } },
    { label: "强度在弹层里", values: { picks: true, sheet: false, effort: "inline" } },
  ],
  controls: [
    { type: "toggle", key: "picks", label: "收藏与最近" },
    { type: "toggle", key: "sheet", label: "手机弹层" },
    { type: "select", key: "effort", label: "推理强度", options: [{ value: "separate", label: "输入框里单独调" }, { value: "inline", label: "放进弹层" }] },
  ],
  usage: (v) => `import { AgentModelPicker, pushRecentPick, toggleFavoritePick, type ModelPickRef } from "@hx/ui/agent";

export function ModelMenu({ clients, value, onValueChange }) {
  const [open, setOpen] = useState(false);
  useHotkey("mod+shift+m", () => setOpen(true));           // 受控打开${v.picks ? `
  const [favorites, setFavorites] = useState<ModelPickRef[]>([]); // 存哪里由你定 (按主机分开等)
  const [recents, setRecents] = useState<ModelPickRef[]>([]);` : ""}
  return (
    <AgentModelPicker
      clients={clients}
      value={value}
      onValueChange={(v) => {
        onValueChange(v);${v.picks ? `
        setRecents((r) => pushRecentPick(r, v));` : ""}
      }}
      open={open}
      onOpenChange={setOpen}
      onOpen={prefetchModels}
      shortcut={isMac ? "⌘⇧M" : "Ctrl+Shift+M"}${v.picks ? `
      favorites={favorites}
      recents={recents}
      onToggleFavorite={(ref) => setFavorites((f) => toggleFavoritePick(f, ref))}` : ""}${v.sheet ? `
      sheet` : ""}${v.effort === "inline" ? `
      effort="inline"` : ""}
    />
  );
}
`,
  props: [
    { name: "clients / value / onValueChange", type: "AgentClientOption[] / AgentModelSelection / (v) => void", description: "Agent 与它们的模型、当前选择。换模型时强度吸附到新模型支持的最近一档（resolveModelSelection）。" },
    { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", description: "受控打开：快捷键直接打开时用。不给就自己管。" },
    { name: "onOpen", type: "() => void", description: "每次打开时调用，例如预读其余 Agent 的模型列表。" },
    { name: "sheet", type: "boolean", default: "false", description: "手机：底部弹层，单列逐级进入（收藏与最近 + Agent 列表 → 它的模型），行高 44px，搜索仍跨全部 Agent；打开时不自动弹出软键盘。" },
    { name: "favorites / recents", type: "ModelPickRef[]", description: "收藏与最近使用（{ client, model }，最近的在前）。给了任一项或 onToggleFavorite，左栏第一项就是「收藏与最近」，Agent 页里它的收藏 / 最近置顶。组件不碰存储；pushRecentPick / toggleFavoritePick 帮你更新列表。" },
    { name: "onToggleFavorite", type: "(ref, favorite) => void", description: "点模型行右边的星标；给了才出星标。favorite 是点完之后的状态。" },
    { name: "shortcut", type: "string", description: "打开菜单的快捷键文案（Mac 上「⌘⇧M」），进触发器的读屏名与悬停提示。" },
    { name: "effort", type: '"separate" | "inline"', default: '"separate"', description: "separate：强度在输入框里的 EffortControl 单独调（Codex 的做法），弹层底部提示 Alt+, / Alt+.；inline：弹层底部放当前模型的 EffortTrack，触发器带强度徽标。" },
    { name: "align / compact / disabled", type: '"start" | "center" | "end" / boolean / boolean', default: 'align="end"', description: "弹层对齐；紧凑时模型名截得更短。" },
    { name: "modelPickSections / modelMatchScore", type: "(clients, { tab, query, favorites, recents }) / (client, model, query)", description: "数据层纯函数（服务端可用），自己画菜单时直接用。" },
  ],
};
