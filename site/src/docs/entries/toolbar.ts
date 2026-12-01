import type { DocEntry } from "../types";

export const toolbar: DocEntry = {
  slug: "toolbar",
  name: "Toolbar",
  title: "工具条",
  section: "ui",
  group: "导航",
  description: "面板顶部的标题加一排操作。role=toolbar, 左右方向键在按钮间移动焦点。",
  file: "src/components/ui/toolbar.tsx",
  importFrom: "@/components/ui/toolbar",
  demo: () => import("./toolbar.demo"),
  source: () => import("@/components/ui/toolbar.tsx?raw").then((m) => m.default),
  defaults: { size: "default", bordered: true },
  componentDefaults: {},
  controls: [
    { type: "select", key: "size", label: "高度", options: [{ value: "sm", label: "32px" }, { value: "default", label: "40px" }, { value: "lg", label: "48px" }] },
    { type: "toggle", key: "bordered", label: "底线" },
  ],
  usage: () => `import { Toolbar, ToolbarTitle, ToolbarSpacer, ToolbarGroup } from "@/components/ui/toolbar";\n\n<Toolbar aria-label="提交">\n  <ToolbarTitle>Changes</ToolbarTitle>\n  <ToolbarSpacer />\n  <ToolbarGroup>{/* 按钮 */}</ToolbarGroup>\n</Toolbar>\n`,
  props: [
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "工具条高度。" },
    { name: "bordered", type: "boolean", default: "true", description: "底部分隔线。" },
    { name: "ToolbarTitle / ToolbarGroup / ToolbarSeparator / ToolbarSpacer", type: 'ComponentProps<"div">', description: "标题, 按钮组, 竖分隔, 撑开空白。" },
  ],
};
