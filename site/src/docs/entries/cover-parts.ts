import type { DocEntry } from "../types";

export const coverParts: DocEntry = {
  slug: "cover-parts",
  name: "TrendCover · GaugeCover · TextCover",
  en: "Cover parts",
  title: "卡片封面",
  section: "ui",
  group: "图表",
  sub: "2D 图表",
  description: "没有图片的条目也要有封面：价格类用「大字价格 + 一行说明 + 面积走势」，额度类用仪表弧，纯文字快讯用大字标题。三者放进卡片的 cover 插槽，宽高比与图片封面一致，字号按容器宽度（container query 单位）成比例缩放。走势不画轴、不画提示，y 轴下限自动，899 到 1069 的涨势一眼可见；文字封面在窄卡里自动缩字（最小 18px，最多 3 行）。封面是装饰：根元素 aria-hidden，用 trendCoverAriaLabel 等纯函数生成一句话交给卡片的可访问描述。图形直接画终态，没有入场动画。",
  file: "src/data/charts/covers.tsx",
  importFrom: "@/data",
  demo: () => import("./cover-parts.demo"),
  source: () => import("@/data/charts/covers.tsx?raw").then((m) => m.default),
  defaults: { aspect: "4/3", empty: false },
  componentDefaults: { aspect: "4/3" },
  presets: [
    { label: "封面墙 4:3", values: { aspect: "4/3", empty: false } },
    { label: "方形", values: { aspect: "1/1" } },
    { label: "走势无数据", values: { empty: true } },
  ],
  controls: [
    { type: "select", key: "aspect", label: "比例", options: [{ value: "4/3", label: "4 : 3" }, { value: "1/1", label: "1 : 1" }, { value: "16/9", label: "16 : 9" }] },
    { type: "toggle", key: "empty", label: "走势无数据" },
  ],
  usage: (v) => {
    const aspect = v.aspect === "4/3" ? "" : ` aspect={${v.aspect === "1/1" ? 1 : "16 / 9"}}`;
    return `import { GaugeCover, TextCover, TrendCover, gaugeCoverAriaLabel, textCoverAriaLabel, trendCoverAriaLabel } from "@/data";

const rows = [899, 899, 919, 929, 939, 949, 969, 989, 999, 1019, 1029, 1039, 1049, 1039, 1059, 1069, 1069]
  .map((p, i) => ({ d: \`#\${i + 1}\`, p }));

const trend = { value: "¥1,069", caption: "金百达 DDR5 6000 16G×2 · 京东自营", data: rows, x: "d", y: "p" };
// 封面 aria-hidden; 这句话交给卡片: <CoverCard cover={...} aria-label={...} /> 或 aria-describedby
const label = trendCoverAriaLabel(trend); // "¥1,069, 金百达 DDR5 6000 16G×2 · 京东自营, 走势 899 到 1069"

<TrendCover {...trend}${aspect} />
<GaugeCover value={0.92} label="D1 今日写入" detail="9.2 万 / 10 万"${aspect} />
<TextCover title="三个推送方案实测一周" caption="ntfy · Bark · Gotify"${aspect} />
`;
  },
  props: [
    { name: "TrendCover: value / caption", type: "ReactNode", description: "大字（已格式化，如 ¥1,069）与一行说明（最多两行）。" },
    { name: "TrendCover: data / x / y", type: "object[] / string / string", description: "与 AreaTrend 同一份 rows；按 data 顺序画 y 字段，底部约一半高度是面积走势，不画轴、网格和提示。不足两个有效点时只显示大字与说明。" },
    { name: "TrendCover: domain", type: "\"auto\" | [number | \"auto\", number | \"auto\"]", default: "\"auto\"", description: "y 范围，同 AreaTrend：默认下限按数据自动取整齐的值；计数、占比传 [0, \"auto\"]。" },
    { name: "GaugeCover: value / label / detail", type: "number (0..1) / ReactNode / ReactNode", description: "比例（超出 0..1 会被夹住）、指标名、明细（如 9.2 万 / 10 万）。弧与 Gauge 同一套几何，240° 底轨 + 进度弧。" },
    { name: "GaugeCover: format", type: "(v: number) => string", default: "92%", description: "弧中心大字，参数是夹过的 0..1 比例。" },
    { name: "TextCover: title / caption", type: "string / ReactNode", description: "大字标题按容器宽度从 40px 往下试，直到不超过 3 行且放得进封面，最小 18px，仍放不下时末尾省略；容器尺寸变化（ResizeObserver）和字体加载后重算。caption 是底部一行小字。" },
    { name: "aspect / className / style", type: "number / string / CSSProperties", default: "4 / 3", description: "三者共有。宽度跟随容器，高度按比例；不带圆角和边框，由卡片裁切。" },
    { name: "trendCoverAriaLabel / gaugeCoverAriaLabel / textCoverAriaLabel", type: "(props) => string", description: "纯函数（服务端也能调），把封面的数值和说明拼成一句话，交给卡片的 aria-label 或 aria-describedby。封面根元素本身 aria-hidden、不可聚焦。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流的封面墙要求每张卡都有封面，没有图片的条目（价格走势、额度用量、纯文字快讯）要用大字 + 图形当封面。AreaTrend / Gauge 是看板图表，自带轴、网格、提示和固定高度，放进封面要关掉一堆东西再手动叠大字；Card 没有大字封面；消费方各拼一份就是三种样子。",
    issue: 202,
    promote: "第二个仓库（行情卡、监控面板缩略图等）用到，或确认 API 里没有信息流专属字段后，删掉 biz 字段晋升为通用",
    themeVars: [
      { name: "--hx-cover-bg", default: "var(--muted)", description: "封面底色" },
      { name: "--hx-cover-accent", default: "var(--brand)", description: "走势线与填充、仪表进度弧" },
      { name: "--hx-cover-track", default: "var(--border)", description: "仪表弧的底轨" },
    ],
  },
};
