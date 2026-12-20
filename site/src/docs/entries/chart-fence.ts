import type { DocEntry } from "../types";

export const chartFence: DocEntry = {
  slug: "chart-fence",
  name: "ChartFence",
  en: "Chart fence",
  title: "图表围栏",
  section: "ui",
  group: "Agent",
  sub: "内容",
  description:
    "Agent 写的 Markdown 里画数据图：```chart 围栏放一段 JSON，type 只有三种：area → AreaTrend（面积趋势），bar → BarCompare（柱状对比），gauge → Gauge（仪表盘）。渲染成 figure，title 当题注；unit 进轴刻度和提示；颜色只走图表令牌 --chart-*，JSON 里的颜色字段不收。生成中（围栏没闭合）显示同尺寸占位，闭合后一次画出；JSON 解析失败或缺字段时显示一行错误说明 + 原文代码块，不抛错。parseChartFence() 不带 \"use client\"，服务端可用同一份规则校验 Agent 产出。recharts 在第一次画图时才加载。",
  file: "src/agent/fences/chart.tsx",
  importFrom: "@hx/ui/agent/chart",
  demo: () => import("./chart-fence.demo"),
  source: () => import("@/agent/fences/chart-spec.ts?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 820,
  remountOnChange: false,
  defaults: { streamDone: false, codeTheme: "dark" },
  componentDefaults: { streamDone: false, codeTheme: "dark" },
  demoOnly: ["streamDone"],
  presets: [
    { label: "流式中途", values: { streamDone: false, codeTheme: "dark" } },
    { label: "流式结束", values: { streamDone: true, codeTheme: "dark" } },
  ],
  controls: [
    { type: "toggle", key: "streamDone", label: "流式那一格: 围栏已闭合" },
    { type: "select", key: "codeTheme", label: "错误时的代码配色", options: [{ value: "dark", label: "One Dark Pro" }, { value: "auto", label: "跟随亮暗" }] },
  ],
  usage: () => `import { Markdown } from "@hx/ui/agent";
import { chartFences } from "@hx/ui/agent/chart";
import { mermaidFences } from "@hx/ui/agent/mermaid";

<Markdown fences={{ ...mermaidFences, ...chartFences }}>{text}</Markdown>

// 服务端校验 Agent 产出 (同一份规则; 纯 Node 里引 "@hx/ui/agent/chart/spec" 不带任何 React 代码)
import { parseChartFence, type ChartSpec } from "@hx/ui/agent/chart/spec";
const r = parseChartFence(code); // { ok: true, spec } | { ok: false, error }
if (!r.ok) reject(r.error);      // 一行中文说明, 带字段路径: "data[3].p 要是数字 (或 null 表示缺口)"

/* 围栏内容
\`\`\`chart
{"type": "area", "title": "金百达 DDR5 6000 16G×2 京东自营到手价", "unit": "元",
 "x": "d", "series": [{"key": "p", "label": "到手价"}],
 "data": [{"d": "11/01", "p": 899}, {"d": "12/19", "p": 1069}]}
\`\`\`
{"type": "bar", "x": "m", "series": [...], "data": [...], "stacked"?: true, "horizontal"?: true}
{"type": "gauge", "value": 72, "max": 100, "min"?: 0, "label": "本月额度已用", "unit": "%"}
*/`,
  props: [
    { name: "type", type: '"area" | "bar" | "gauge"', description: "只有这三种；其它值报错。" },
    { name: "title", type: "string", description: "题注 (figcaption)；没有时取围栏 info string 里的 title=\"...\"。" },
    { name: "unit", type: "string", description: "数值单位：进轴刻度 (1069元)，提示里的系列名 (到手价 (元))，仪表盘中心数字。" },
    { name: "x / series / data", type: "string / { key, label? }[] / Row[]", description: "area 和 bar：x 是 data 每行的 x 轴字段 (文字或数字)，series 最多 5 条，值是数字或 null (缺口)；data 最多 2000 行。" },
    { name: "stacked / horizontal", type: "boolean", description: "area / bar 堆叠；bar 横向。" },
    { name: "value / max / min / label", type: "number / number / number / string", description: "gauge：max 默认 100，min 默认 0，max 要大于 min。" },
    { name: "parseChartFence(input)", type: "(string | unknown) => { ok: true, spec: ChartSpec } | { ok: false, error: string }", description: "不抛错；结果里只有规则认识的字段 (颜色等被丢掉)。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流文章正文 (HengXin666/HX-AIOA#853) 的推送 Agent 要在 Markdown 里画价格走势, 用量对比, 额度; Agent 拓展包只有 svg / mermaid / math 围栏, 消费方只能各自写 fences={{ chart }}, JSON 格式和样子各不一样。Vega-Lite 体积大且不走 HX-UI 令牌, 所以只做三种 type, 映射到现有图表组件。",
    issue: 213,
    promote: "第二个仓库的 Agent 产出 ```chart, 或 JSON 规则一个版本内不再改动时, 删掉 biz 字段, 并入 Markdown 条目的可选围栏列表",
    themeVars: [],
  },
};
