import type { DocEntry } from "../types";

export const statusBar: DocEntry = {
  slug: "status-bar",
  name: "StatusBar",
  title: "状态栏",
  section: "ui",
  group: "导航",
  description: "窗口顶部或底部的细栏: 连接状态, 最后刷新时间, 计数。可点击的项用 asChild 包按钮。",
  file: "src/components/ui/status-bar.tsx",
  importFrom: "@/components/ui/status-bar",
  demo: () => import("./status-bar.demo"),
  source: () => import("@/components/ui/status-bar.tsx?raw").then((m) => m.default),
  defaults: { edge: "top" },
  componentDefaults: {},
  controls: [
    { type: "select", key: "edge", label: "分隔线", options: [{ value: "top", label: "上" }, { value: "bottom", label: "下" }, { value: "none", label: "无" }] },
  ],
  usage: () => `import { StatusBar, StatusBarItem, StatusBarSpacer } from "@/components/ui/status-bar";\n\n<StatusBar>\n  <StatusBarItem>main</StatusBarItem>\n  <StatusBarSpacer />\n  <StatusBarItem>Live</StatusBarItem>\n</StatusBar>\n`,
  props: [
    { name: "edge", type: '"top" | "bottom" | "none"', default: '"top"', description: "分隔线位置: 底栏 top, 顶栏 bottom。" },
    { name: "StatusBarItem", type: 'ComponentProps<"span"> & { asChild }', description: "一项; 包按钮或链接时有悬停底色。" },
  ],
};
