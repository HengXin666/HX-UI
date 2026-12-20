import type { DocEntry } from "../types";

export const articleReader: DocEntry = {
  slug: "article-reader",
  name: "ArticleReader",
  title: "文章阅读页",
  section: "ui",
  group: "展示",
  description:
    "长文阅读页的布局：居中正文栏（默认 680px，一行约 40 字）、标题区（标题、作者条 Byline、题图）、正文、文末区；左侧粘顶目录，右侧粘顶互动栏，顶部阅读进度。宽窄按自己的容器宽度算，不按视口：窄于 breakpoint 时单栏，目录收进底栏的抽屉按钮，互动栏变成底栏。正文在 DOM 最前，Tab 先走正文再到目录和互动栏，另有「跳到正文」链接；目录是 nav，互动栏是 aside。槽位里的 Toc / NextUp / ReadingProgress 从上下文拿到宽窄、滚动容器和粘顶偏移。不加载数据、不管路由、不做评论区和字号面板。同一文件旁的 Byline（作者条）也供文章流复用。",
  file: "src/components/ui/article-reader.tsx",
  importFrom: "@/components/ui/article-reader",
  demo: () => import("./article-reader.demo"),
  source: () => import("@/components/ui/article-reader.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 680,
  defaults: { width: 1180, measure: 680, breakpoint: 880, toc: true, rail: true, progress: true },
  componentDefaults: { measure: 680, breakpoint: 880, toc: false, rail: false, progress: false },
  demoOnly: ["width"],
  presets: [
    { label: "宽屏三栏", values: { width: 1180, measure: 680, toc: true, rail: true, progress: true } },
    { label: "手机 390", values: { width: 390, toc: true, rail: true, progress: true } },
    { label: "侧栏里打开 720", values: { width: 720, toc: true, rail: true, progress: true } },
    { label: "只有正文", values: { width: 1180, toc: false, rail: false, progress: false } },
  ],
  controls: [
    { type: "number", key: "width", label: "容器最大宽度", min: 360, max: 1280, step: 10, unit: "px" },
    { type: "select", key: "measure", label: "正文栏宽", options: [{ value: "600", label: "600" }, { value: "680", label: "680（默认）" }, { value: "720", label: "720" }] },
    { type: "number", key: "breakpoint", label: "断点", min: 720, max: 1200, step: 10, unit: "px" },
    { type: "toggle", key: "toc", label: "目录" },
    { type: "toggle", key: "rail", label: "互动栏" },
    { type: "toggle", key: "progress", label: "阅读进度" },
  ],
  usage: (v) => `import { ArticleReader } from "@/components/ui/article-reader";
import { Byline } from "@/components/ui/byline";
import { NextUp } from "@/components/ui/next-up";
import { Toc } from "@/components/ui/toc";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/agent";

export function ArticlePage({ article, next, pane }) {
  return (
    <ArticleReader
      title="DDR5 涨了 19%, 现在装机该怎么买"
      byline={
        <Byline
          avatar={<Avatar><AvatarFallback>价</AvatarFallback></Avatar>}
          name="价格观察"
          meta={["整理自 什么值得买", "12 月 20 日", "8 分钟读完"]}
          action={<Button variant="outline" size="sm">在群里 @ 它</Button>}
        />
      }
      hero={<img src={article.cover} alt="" />}${v.toc ? `
      toc={<Toc />}                     // 不给 items / source 时从正文收集带 id 的 H2; 窄屏自动变抽屉` : ""}${v.rail ? `
      rail={<ArticleActions />}         // 宽屏右栏竖排, 窄屏底栏横排 (useReaderLayout() 知道是哪种)` : ""}${v.progress ? `
      progress                          // 顶部 ReadingProgress, 按正文算` : ""}${Number(v.measure) !== 680 ? `
      measure={${v.measure}}` : ""}${Number(v.breakpoint) !== 880 ? `
      breakpoint={${v.breakpoint}}` : ""}
      scrollContainer={pane}            // 在内部滚动容器里时; 不给自动找
      offset={48}                       // 宿主粘顶页头高度
      footer={<NextUp title={next.title} summary={next.summary} meta={next.meta} href={next.href} pullToEnter />}
    >
      <Markdown>{article.body}</Markdown>
    </ArticleReader>
  );
}`,
  props: [
    { name: "title / kicker", type: "ReactNode", description: "标题（h1，宽屏 28px，窄屏 22px，text-foreground）和它上方的一行小字（栏目）。article 用 aria-labelledby 指向标题。" },
    { name: "byline", type: "ReactNode", description: "作者条，一般是 <Byline>，见下面 Byline 的几行。" },
    { name: "hero / heroCaption", type: "ReactNode", description: "题图（img 会铺满正文栏宽、圆角、1px 边框）和图注。" },
    { name: "toc", type: "ReactNode | true", description: "目录。宽屏放在正文左边、粘顶；窄屏放进底栏，Toc 自动换成抽屉按钮（Sheet）。给 true 等于 <Toc />。" },
    { name: "rail", type: "ReactNode", description: "互动栏（赞、收藏、评论、分享）。宽屏在正文右边竖排粘顶，窄屏变成粘底的底栏横排。外层是 aside，aria-label 取 railLabel。" },
    { name: "progress", type: "boolean | ReadingProgressProps", default: "false", description: "顶部阅读进度条，按正文容器算；可以传 thickness / short / label 等。" },
    { name: "footer", type: "ReactNode", description: "文末区：互动、评论入口、NextUp 接着读。上面有一条 1px 分隔线。" },
    { name: "measure", type: "number", default: "680", description: "正文栏宽（px），写进 --hx-reader-measure；窄屏时也是最大宽度。" },
    { name: "breakpoint", type: "number", default: "880", description: "容器宽度（不是视口）小于它时变单栏。ResizeObserver 量自己的宽度，首帧前量一次，不闪。宽屏时两侧栏有最小宽度（--hx-reader-side / --hx-reader-rail），空间紧时正文栏先收窄，正文始终居中。" },
    { name: "defaultLayout / onLayoutChange", type: '"wide" | "narrow"', default: '"wide"', description: "首次测量前（服务端渲染）用的布局；布局变化时回调。" },
    { name: "scrollContainer", type: "RefObject<HTMLElement> | HTMLElement | Window", description: "所在的滚动容器；不给则自动找最近的滚动祖先，再没有就是 window。传给槽位里的 Toc / NextUp / ReadingProgress。" },
    { name: "offset", type: "number", default: "0", description: "宿主粘顶页头的高度（px）：粘顶栏、进度条、目录跳转都让出它。" },
    { name: "skipLabel / railLabel", type: "string", default: '"跳到正文" / "文章操作"', description: "跳到正文链接（Tab 第一下出现）的文字，null 不渲染；互动栏 aside 的名称。" },
    { name: "bodyRef", type: "Ref<HTMLDivElement>", description: "正文容器（children 外层），要在别处放 ReadingProgress 或 Toc 时用。" },
    { name: "useReaderLayout()", type: "hook（@/components/ui/reader-context）", description: "槽位里的组件读 { layout, scrollContainer, offset, body }，例如互动栏按 layout 换横竖排。" },
    { name: "Byline", type: "@/components/ui/byline", description: "作者条：头像、名字、一行灰色元信息、右侧一个操作。纯展示，无 hook，文章流和阅读页共用。" },
    { name: "Byline.avatar / name", type: "ReactNode", description: "头像节点（一般是 Avatar）和名字（font-medium text-foreground，过长截断）。" },
    { name: "Byline.meta", type: "ReactNode | ReactNode[]", description: "名字后面的灰色元信息（text-muted-foreground）；数组时用「 · 」连接，空项跳过。joinMeta(meta, sep?) 是同一个连接函数。" },
    { name: "Byline.action", type: "ReactNode", description: "右侧一个操作，例如「关注」「在群里 @ 它」。" },
    { name: "Byline.size", type: '"sm" | "default"', default: '"default"', description: "default：阅读页，名字 14px、元信息 13px 两行；sm：文章流条目，12px 一行。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流的文章阅读页 (#853) 要「居中正文栏 + 两侧粘顶附栏 + 窄屏改形」: 680px 正文, 左侧目录, 右侧竖排互动栏, 窄屏 (按容器宽度, 阅读页可能在侧栏里打开) 目录进抽屉, 互动栏变底栏。现有 Sidebar / Resizable 是应用框架布局, 效果图里是手写 grid 拼的, 栏宽, 断点, 粘顶偏移每个消费方都会不一样。",
    issue: 206,
    promote: "第二个仓库 (博客, 帮助中心, 新闻详情) 用到时删掉 biz 晋升为通用; API 本身不带 HX-AIOA 的数据结构",
    themeVars: [
      { name: "--hx-reader-measure", default: "680px", description: "正文栏宽, 由 measure 属性写入; 宿主也可以直接覆盖" },
      { name: "--hx-reader-gutter", default: "40px", description: "宽屏时正文和两侧栏的间距" },
      { name: "--hx-reader-gutter-narrow", default: "20px", description: "窄屏时正文左右边距" },
      { name: "--hx-reader-side", default: "180px", description: "宽屏左侧目录栏的宽度 (也是该栏的最小宽度)" },
      { name: "--hx-reader-rail", default: "56px", description: "宽屏右侧互动栏的最小宽度" },
      { name: "--hx-reader-bg", default: "var(--background)", description: "阅读页背景" },
      { name: "--hx-reader-bar-bg", default: "color-mix(in oklab, var(--background) 92%, transparent)", description: "窄屏底栏背景 (带毛玻璃)" },
    ],
  },
};
