import type { DocEntry } from "../types";

export const readingProgress: DocEntry = {
  slug: "reading-progress",
  name: "ReadingProgress",
  title: "阅读进度",
  section: "ui",
  group: "反馈",
  description:
    "阅读页页头底边一条 1-2px 的细线，随正文滚动从 0 走到 100%。进度 = 已滚过正文顶部的距离 / (正文高度 - 视口高度)，夹在 0..1；滚动容器可以是 window 或内部元素（不给就自动找）。只动 transform: scaleX，每帧最多算一次（rAF），不触发布局。读屏读到 role=progressbar 和取整后的百分比。正文短于一屏时直接满格或隐藏（可配）。不显示百分比文字，不算剩余时长。",
  file: "src/components/ui/reading-progress.tsx",
  importFrom: "@/components/ui/reading-progress",
  demo: () => import("./reading-progress.demo"),
  source: () => import("@/components/ui/reading-progress.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: true,
  defaults: { position: "sticky", thickness: 2, short: "full", content: "long" },
  componentDefaults: { position: "sticky", thickness: 2, short: "full" },
  demoOnly: ["content"],
  presets: [
    { label: "粘在页头下", values: { position: "sticky", thickness: 2, content: "long" } },
    { label: "页头底边", values: { position: "static", thickness: 2, content: "long" } },
    { label: "短文隐藏", values: { position: "sticky", short: "hide", content: "short" } },
  ],
  controls: [
    { type: "select", key: "position", label: "位置", options: [{ value: "sticky", label: "sticky（粘在容器顶部）" }, { value: "static", label: "static（放进页头底边）" }, { value: "fixed", label: "fixed（窗口顶部）" }] },
    { type: "number", key: "thickness", label: "粗细", min: 1, max: 4, step: 1, unit: "px" },
    { type: "select", key: "short", label: "短于一屏", options: [{ value: "full", label: "满格" }, { value: "hide", label: "隐藏" }] },
    { type: "select", key: "content", label: "内容", options: [{ value: "long", label: "长文（约 2,000 字）" }, { value: "short", label: "短讯（一段）" }] },
  ],
  usage: (v) => `import { ReadingProgress } from "@/components/ui/reading-progress";

export function ArticlePane({ children }) {
  const pane = React.useRef<HTMLDivElement>(null);
  const article = React.useRef<HTMLDivElement>(null);
  return (
    <div ref={pane} className="h-full overflow-y-auto">
      <header className="sticky top-0 h-12">…</header>
      <ReadingProgress
        target={article}          // 正文容器
        scrollContainer={pane}    // 可选; 不给就找 article 最近的滚动祖先${v.position !== "sticky" ? `\n        position="${v.position}"` : ""}${Number(v.thickness) !== 2 ? `\n        thickness={${v.thickness}}` : ""}${v.short !== "full" ? `\n        short="${v.short}"` : ""}${v.position !== "static" ? `\n        offset={48}               // 让出粘顶页头` : ""}
      />
      <div ref={article}>{children}</div>
    </div>
  );
}`,
  props: [
    { name: "target", type: "RefObject<HTMLElement> | HTMLElement", description: "正文容器；不给则按整个滚动容器的滚动量算。在 ArticleReader 里默认是它的正文。" },
    { name: "scrollContainer", type: "RefObject<HTMLElement> | HTMLElement | Window", description: "滚动容器（阅读页在内部滚动容器里时）；不给则从 target（或自己）往上找最近的滚动祖先，再没有就是 window。" },
    { name: "position", type: '"sticky" | "fixed" | "static"', default: '"sticky"', description: "sticky：粘在滚动容器顶部，占 thickness 的高度；fixed：固定在窗口顶部；static：放在哪就在哪，例如页头底边。" },
    { name: "thickness", type: "number", default: "2", description: "粗细（px）。" },
    { name: "offset", type: "number", default: "0", description: "sticky / fixed 时离顶部的距离（粘顶页头的高度）。" },
    { name: "short", type: '"full" | "hide"', default: '"full"', description: "正文短于一屏时：满格（100%）或淡出隐藏（同时 aria-hidden）。" },
    { name: "label", type: "string", default: '"阅读进度"', description: "aria-label。aria-valuemin 0，aria-valuemax 100，aria-valuenow 是取整的百分比。" },
    { name: "useScrollProgress(onChange, { target, container, anchor })", type: "hook（@/hooks/use-scroll-progress）", description: "同一套计算：每帧最多回调一次 { progress, scrollable, atStart, atEnd }，不触发 React 渲染。NextUp 判断到底、Toc 到底高亮最后一节都用它；另有 resolveScroller / getScrollParent / scrollToElement。" },
    { name: "减弱动效", type: "行为", description: "平时填充有 150ms 的 transform 过渡；减弱动效时没有过渡，直接跟随。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流文章阅读页 (#853) 页头底边要一条按正文滚动走的细进度条。现有 Progress 能画条, 但没有「按某个容器的滚动算进度」, 粘顶位置和内部滚动容器支持, 每个消费方都要自己写滚动监听。",
    issue: 209,
    promote: "第二个仓库用到 (博客, 文档站长文) 时删掉 biz 晋升为通用; API 不带业务字段",
    themeVars: [
      { name: "--hx-reading-progress-fill", default: "var(--foreground)", description: "已读部分的颜色" },
      { name: "--hx-reading-progress-track", default: "transparent", description: "轨道 (未读部分) 的颜色, 默认透明" },
    ],
  },
};
