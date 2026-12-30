import type { DocEntry } from "../types";

export const metric: DocEntry = {
  slug: "metric",
  name: "Metric",
  title: "指标卡",
  section: "ui",
  group: "数据",
  description: "一个数字和它的来龙去脉: 名称, 等宽大数字, 单位, 变化徽标 (方向箭头 + 语气), 迷你走势线, 底部说明。涨是坏事 (错误数, 耗时) 时设 invert, 涨跌的语气互换。颜色只走语义令牌, 换皮肤或主题自动跟随; 走势线缺省读 --hx-metric-spark (默认 --brand), 有 tone 时跟语气。MetricGroup 按最小列宽自动换行。与图表包里的 StatTile 不同: 不收任意颜色, 只有语义 tone, 适合插件界面节点直接映射。无状态, server-safe。",
  file: "src/components/ui/metric.tsx",
  importFrom: "@/components/ui/metric",
  demo: () => import("./metric.demo"),
  source: () => import("@/components/ui/metric.tsx?raw").then((m) => m.default),
  stageHeight: 360,
  defaults: { variant: "card", size: "default", spark: true },
  componentDefaults: { variant: "card", size: "default" },
  demoOnly: ["spark"],
  presets: [
    { label: "卡片", values: { variant: "card", spark: true } },
    { label: "无走势", values: { spark: false } },
    { label: "平铺", values: { variant: "plain" } },
  ],
  controls: [
    { type: "select", key: "variant", label: "外观", options: [{ value: "card", label: "卡片" }, { value: "plain", label: "平铺" }] },
    { type: "select", key: "size", label: "尺寸", options: [{ value: "sm", label: "小" }, { value: "default", label: "默认" }, { value: "lg", label: "大" }] },
    { type: "toggle", key: "spark", label: "走势线" },
  ],
  usage: (v) => `import { Metric, MetricGroup } from "@/components/ui/metric";

<MetricGroup>
  <Metric${v.variant !== "card" ? ` variant="${v.variant}"` : ""}${v.size !== "default" ? ` size="${v.size}"` : ""} label="打开的 PR" value="12" delta="+3" trend="up" spark={[6, 7, 7, 9, 8, 10, 12]} hint="对比上周" />
  <Metric label="错误" value="5" unit="次" delta="+2" trend="up" invert tone="destructive" />
</MetricGroup>`,
  props: [
    { name: "label / value / unit", type: "ReactNode", description: "名称, 已格式化的数值 (等宽, tabular-nums), 单位。" },
    { name: "delta / trend", type: "ReactNode / \"up\" | \"down\" | \"flat\"", description: "变化量文字与方向; 读屏念 \"上升 +3\"。" },
    { name: "invert", type: "boolean", default: "false", description: "涨是坏事时设 true: 上涨用 destructive, 下跌用 success。" },
    { name: "deltaTone / tone", type: "\"default\" | \"success\" | \"warning\" | \"destructive\" | \"info\" | \"muted\"", default: "由 trend 推 / \"default\"", description: "变化徽标的语气; 整块语气 (数值颜色与走势线)。" },
    { name: "spark", type: "number[]", description: "迷你走势线, 非有限值跳过, 少于 2 个点不画; aria-hidden。" },
    { name: "hint / icon", type: "ReactNode", description: "底部说明, 名称前的图标。" },
    { name: "variant / size", type: "\"card\" | \"plain\" / \"sm\" | \"default\" | \"lg\"", default: "\"card\" / \"default\"", description: "卡片 (描边 + card 底) 或平铺; 数值字号与内边距。" },
    { name: "MetricGroup", type: "div", description: "自动换行网格, 最小列宽 --hx-metric-min (默认 10rem)。" },
    { name: "sparkPath / trendTone", type: "纯函数", description: "从 @/components/ui/metric-model 引, 服务端与非 React 端可用。" },
  ],
  themeVars: [
    { name: "--hx-metric-spark", default: "var(--brand)", description: "tone 为 default 时走势线的颜色" },
    { name: "--hx-metric-min", default: "10rem", description: "MetricGroup 的最小列宽" },
  ],
};
