import type { DocEntry } from "../types";

export const mixChart: DocEntry = {
  slug: "mix-chart",
  name: "MixChart",
  title: "混合走势图",
  section: "ui",
  group: "图表",
  sub: "2D 图表",
  description: "每条系列各选画法 (柱, 实线, 虚线, 只画点, 面积) 和左右轴, 图例点选显隐并带范围合计。量级差得远的放两根轴, 比如右轴提交数, 左轴 PR / Issue / 评论; 左轴系列都隐藏时自动变单轴。来自 HX-AIOA 的 GitHub 走势卡。",
  file: "src/data/charts/mix-chart.tsx",
  importFrom: "@/data",
  demo: () => import("./mix-chart.demo"),
  source: () => import("@/data/charts/mix-chart.tsx?raw").then((m) => m.default),
  defaults: {},
  componentDefaults: {},
  presets: [],
  controls: [],
  usage: () => `import { MixChart } from "@/data";\n\n<MixChart\n  data={rows}\n  x="day"\n  series={[\n    { key: "commits", label: "提交", style: "area", axis: "right" },\n    { key: "prOpened", label: "PR 新开", style: "line" },\n    { key: "prMerged", label: "PR 合入", style: "bar" },\n    { key: "issueOpened", label: "Issue 新开", style: "dashed" },\n    { key: "comments", label: "评论", style: "dots" },\n  ]}\n/>\n`,
  props: [
    { name: "data / x", type: "object[] / string", description: "行数据和横轴字段。" },
    { name: "series", type: "{ key, label, color?, style?, axis? }[]", description: "style: bar / line / dashed / dots / area, 默认 line; axis: left / right, 默认 left。" },
    { name: "hidden / onHiddenChange", type: "string[] / (keys) => void", description: "受控的隐藏系列; 不传时组件自己记。" },
    { name: "legend", type: "boolean", default: "true", description: "可点选的图例, 每项带合计。" },
    { name: "totalFormatter / leftFormatter / rightFormatter / xFormatter", type: "(v) => string", default: "缩写", description: "合计, 左右轴刻度, 横轴标签的写法。" },
    { name: "height / animation", type: "number / ChartAnimationOptions", default: "260", description: "高度和增量动画。" },
  ],
};
