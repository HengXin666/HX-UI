import type { DocEntry } from "../types";

export const markdownArticle: DocEntry = {
  slug: "markdown-article",
  name: "Markdown",
  en: "Article",
  title: "长文 Markdown",
  section: "ui",
  group: "Agent",
  sub: "内容",
  description:
    "Markdown 的长文尺寸 size=\"article\"：文章阅读页、博客、文档用。正文 17px（手机 16px）、行高 1.85、段距约 1em（大于行距）；H2 22px（手机 20px），上间距是下间距的两倍多，当得了路牌；独占一段的图片渲染成 figure + figcaption（题注取 title，没有就取 alt，13px 居中）；表格 15px，放不下时在自己的框里横向滚动，不撑破正文栏；列表、引用、代码块、图表围栏按长文节奏留白。数值都是 --hx-md-article-* 变量，宿主在任意祖先上覆盖。sm / base 的样子不变。中文加粗以标点结尾（**别等。**想等）默认就能解析。演示是同一篇约 1500 字的文章，左 base 右 article。",
  file: "src/agent/markdown/article.css",
  importFrom: "@hx/ui/agent",
  demo: () => import("./markdown-article.demo"),
  source: () => import("@/agent/markdown/article.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  remountOnChange: false,
  defaults: { view: "compare", cjk: true },
  componentDefaults: { view: "compare", cjk: true },
  demoOnly: ["view"],
  presets: [
    { label: "base 与 article 并排", values: { view: "compare", cjk: true } },
    { label: "只看 article", values: { view: "article", cjk: true } },
    { label: "关掉 cjk (看 ** 原样露出)", values: { view: "compare", cjk: false } },
  ],
  controls: [
    { type: "select", key: "view", label: "演示", options: [{ value: "compare", label: "base 与 article 并排" }, { value: "article", label: "只看 article" }] },
    { type: "toggle", key: "cjk", label: "中日韩友好的强调 (默认开)" },
  ],
  usage: (v) => `import { Markdown } from "@hx/ui/agent";
import { chartFences } from "@hx/ui/agent/chart"; // 可选: 正文里的 \`\`\`chart 图表

export function ArticleBody({ markdown }: { markdown: string }) {
  return (
    <article className="mx-auto max-w-[680px]">
      <Markdown size="article" fences={chartFences}${v.cjk ? "" : " plugins={{ cjk: false }}"}>{markdown}</Markdown>
    </article>
  );
}

/* 改数值: 在任意祖先上覆盖变量 (只用于这一页) */
.reader { --hx-md-article-font-size: 18px; --hx-md-article-line-height: 1.9; }`,
  props: [
    { name: "size", type: '"sm" | "base" | "article"', default: '"base"', description: "article 是长文排版；sm / base 不变。" },
    { name: "plugins", type: "{ math?, cjk?: CjkPlugin | false }", default: "cjk 开", description: "中日韩友好的强调默认开（@streamdown/cjk），{ cjk: false } 关掉。" },
    { name: "![alt](src \"title\")", type: "Markdown", description: "article 下独占一段的图片渲染成 figure，题注取 title，没有就取 alt；图在段落中间时仍是普通 img。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流的文章阅读页 (HengXin666/HX-AIOA#853) 要用 Markdown 排长文: 现有 sm (13px) / base (15px) 按聊天调, 字小, 段距贴, H2 当不了路牌, 表格比正文小一号, 图片没有题注, 消费方只能在外层堆一串任意值类覆盖, 每家覆盖得不一样。另开 Prose 组件会丢掉 Markdown 的围栏 (chart / mermaid) 与流式能力, 所以做成同一个 Markdown 的尺寸档。",
    issue: 207,
    promote: "博客 / 文档等第二个仓库用上 size=\"article\", 或数值稳定后在 MarkdownProps 文档里写死时, 删掉 biz 字段并入 Markdown 条目",
    themeVars: [
      { name: "--hx-md-article-font-size", default: "17px", description: "正文字号" },
      { name: "--hx-md-article-font-size-mobile", default: "16px", description: "正文字号, 视口窄于 640px 时" },
      { name: "--hx-md-article-line-height", default: "1.85", description: "正文与列表行高" },
      { name: "--hx-md-article-paragraph-gap", default: "1em", description: "段与段的间距, 要大于行距 ((行高 - 1) × 字号)" },
      { name: "--hx-md-article-h2-size", default: "22px", description: "H2 字号" },
      { name: "--hx-md-article-h2-size-mobile", default: "20px", description: "H2 字号, 视口窄于 640px 时" },
      { name: "--hx-md-article-h2-space-above", default: "2em", description: "H2 上间距 (按 H2 字号), 至少是下间距的两倍" },
      { name: "--hx-md-article-h2-space-below", default: "0.75em", description: "H2 下间距" },
      { name: "--hx-md-article-h3-size", default: "19px", description: "H3 字号" },
      { name: "--hx-md-article-h3-size-mobile", default: "18px", description: "H3 字号, 视口窄于 640px 时" },
      { name: "--hx-md-article-h3-space-above", default: "1.6em", description: "H3 上间距" },
      { name: "--hx-md-article-h3-space-below", default: "0.6em", description: "H3 下间距" },
      { name: "--hx-md-article-block-gap", default: "1.5em", description: "列表, 引用, 代码块, 图, 表格, 图表围栏的上下留白 (分割线是它的 1.5 倍)" },
      { name: "--hx-md-article-list-item-gap", default: "0.4em", description: "列表项之间的间距" },
      { name: "--hx-md-article-table-font-size", default: "15px", description: "表格字号" },
      { name: "--hx-md-article-caption-size", default: "13px", description: "图片题注 (figcaption) 字号, 颜色是 --muted-foreground" },
      { name: "--hx-md-article-image-radius", default: "var(--radius-lg)", description: "图片圆角" },
    ],
  },
};
