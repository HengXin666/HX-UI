import type { DocEntry } from "../types";

export const statTile: DocEntry = {
  slug: "stat-tile",
  name: "StatTile",
  title: "统计块",
  section: "ui",
  group: "图表",
  sub: "2D 图表",
  description: "图标 + 说明, 等宽大数字, 底部一排迷你柱 (最后一格加深)。卡片墙里放一排, 读数和最近趋势一眼都有。来自 HX-AIOA 的 GitHub 卡片。",
  file: "src/data/charts/stat-tile.tsx",
  importFrom: "@/data",
  demo: () => import("./stat-tile.demo"),
  source: () => import("@/data/charts/stat-tile.tsx?raw").then((m) => m.default),
  defaults: {},
  componentDefaults: {},
  presets: [],
  controls: [],
  usage: () => `import { StatTile } from "@/data";\n\n<StatTile label="提交" value="1,282" color="var(--chart-1)" values={last14} />\n`,
  props: [
    { name: "value / label", type: "ReactNode", description: "大数字 (已格式化) 和说明。" },
    { name: "icon / color", type: "ReactNode / string", default: "- / var(--chart-1)", description: "图标与主色, 迷你柱同色。" },
    { name: "values", type: "number[]", description: "底部迷你柱, 按最大值归一, 最后一格加深。" },
    { name: "extra", type: "ReactNode", description: "数字右边的小字, 如 / 62.4G。" },
  ],
};
