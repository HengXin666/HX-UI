import type { DocEntry } from "../types";

export const toolbar: DocEntry = {
  slug: "toolbar",
  name: "Toolbar",
  title: "工具条",
  section: "ui",
  group: "操作",
  description: "一排相关操作的容器 (WAI-ARIA toolbar, Radix Toolbar): 整条只占一个 Tab 位, ← → (竖排 ↑ ↓), Home / End 在按钮, 链接和分段之间移动焦点; 搜索框不参与方向键 (左右要移动光标), 自己一个 Tab 位。零件: ToolbarButton (Button 的变体, 默认 ghost / sm), ToolbarToggleGroup + ToolbarToggleItem (分段 / 开关), ToolbarSeparator, ToolbarSpacer (把后面的项推到尾部), ToolbarSearch, ToolbarLink, ToolbarGroup。外观 default (无底) / outline / muted, 底色读 --hx-toolbar-bg。",
  file: "src/components/ui/toolbar.tsx",
  importFrom: "@/components/ui/toolbar",
  demo: () => import("./toolbar.demo"),
  source: () => import("@/components/ui/toolbar.tsx?raw").then((m) => m.default),
  stageHeight: 320,
  defaults: { variant: "outline", orientation: "horizontal" },
  componentDefaults: { variant: "default", orientation: "horizontal" },
  controls: [
    { type: "select", key: "variant", label: "外观", options: [{ value: "default", label: "无底" }, { value: "outline", label: "描边" }, { value: "muted", label: "浅底" }] },
    { type: "select", key: "orientation", label: "方向", options: [{ value: "horizontal", label: "横排" }, { value: "vertical", label: "竖排" }] },
  ],
  usage: (v) => `import { Toolbar, ToolbarButton, ToolbarSearch, ToolbarSeparator, ToolbarSpacer, ToolbarToggleGroup, ToolbarToggleItem } from "@/components/ui/toolbar";

<Toolbar aria-label="待办"${v.variant !== "default" ? ` variant="${v.variant}"` : ""}${v.orientation !== "horizontal" ? ` orientation="${v.orientation}"` : ""}>
  <ToolbarToggleGroup type="single" value={scope} onValueChange={(v) => v && setScope(v)} aria-label="范围">
    <ToolbarToggleItem value="all">全部</ToolbarToggleItem>
    <ToolbarToggleItem value="today">今天</ToolbarToggleItem>
  </ToolbarToggleGroup>
  <ToolbarSeparator />
  <ToolbarSearch placeholder="搜索待办" aria-label="搜索待办" />
  <ToolbarSpacer />
  <ToolbarButton variant="default">新建</ToolbarButton>
</Toolbar>`,
  props: [
    { name: "Toolbar", type: "Radix Toolbar.Root + variant", description: "orientation (horizontal | vertical), loop (默认 true), dir; aria-label 必写。" },
    { name: "variant", type: "\"default\" | \"outline\" | \"muted\"", default: "\"default\"", description: "无底, 描边 + 背景底, 浅底; 后两种带 4px 内边距与圆角。" },
    { name: "ToolbarButton", type: "Button 的 variant / size", default: "\"ghost\" / \"sm\"", description: "参与方向键; asChild 可包任意元素。" },
    { name: "ToolbarToggleGroup / ToolbarToggleItem", type: "Radix Toolbar.ToggleGroup / ToggleItem", description: "single / multiple; 项的外观同 Toggle (variant, size 默认 sm)。" },
    { name: "ToolbarSeparator / ToolbarSpacer / ToolbarGroup", type: "排版", description: "分隔线 (竖排时变横线), 撑开剩余空间, 一组相关操作 (role=group)。" },
    { name: "ToolbarSearch", type: "input 的属性", description: "小号搜索框 (type=search) + 放大镜; 不参与方向键。" },
    { name: "ToolbarLink", type: "Radix Toolbar.Link", description: "链接样式, 参与方向键。" },
  ],
  themeVars: [
    { name: "--hx-toolbar-bg", default: "var(--background) / var(--muted)", description: "outline / muted 外观的底色" },
  ],
};
