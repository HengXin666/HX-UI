import type { DocEntry } from "../types";

export const nextUp: DocEntry = {
  slug: "next-up",
  name: "NextUp",
  title: "接着读",
  section: "ui",
  group: "展示",
  description:
    "文末「接着读」下一篇的卡片：小标签、标题、两行摘要、来源 · 时间 · 读完时长、右侧缩略图。卡片是链接（href）或按钮（onEnter），键盘直接进入。pullToEnter 时，滚动容器到底后继续往下滚（滚轮或手指），超出的量累计到阈值就进入下一篇，不到阈值停手就回弹；卡片跟着往上走一点，下面一条细线显示拉了多少，都只动 transform。到底那一刻的惯性不算。减弱动效时不跟手位移，到阈值直接进入。没有 title 时不渲染。不做推荐，不做倒计时自动跳转。",
  file: "src/components/ui/next-up.tsx",
  importFrom: "@/components/ui/next-up",
  demo: () => import("./next-up.demo"),
  source: () => import("@/components/ui/next-up.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: true,
  defaults: { pullToEnter: true, pullThreshold: 120, content: "short" },
  componentDefaults: { pullToEnter: false, pullThreshold: 120 },
  demoOnly: ["content"],
  presets: [
    { label: "拉动进入", values: { pullToEnter: true, pullThreshold: 120, content: "short" } },
    { label: "读完长文再拉", values: { pullToEnter: true, content: "long" } },
    { label: "只有卡片", values: { pullToEnter: false } },
  ],
  controls: [
    { type: "toggle", key: "pullToEnter", label: "滚到底继续拉进入" },
    { type: "number", key: "pullThreshold", label: "阈值", min: 60, max: 240, step: 20, unit: "px" },
    { type: "select", key: "content", label: "正文", options: [{ value: "short", label: "一段（马上到底）" }, { value: "long", label: "长文（约 2,000 字）" }] },
  ],
  usage: (v) => `import { NextUp } from "@/components/ui/next-up";

<NextUp
  label="接着读"
  title="年底装机三套配置: 5000, 8000, 12000 元各怎么配"
  summary="按这周的价格把三套配置重新算了一遍…"
  meta={["价格观察", "昨天", "10 分钟读完"]}
  thumb={<img src={next.cover} alt="" />}
  href="/feed/a2"                 // 或 onEnter={(via) => router.push("/feed/a2")}${v.pullToEnter ? `\n  pullToEnter                     // 滚到底继续往下拉进入${Number(v.pullThreshold) !== 120 ? `\n  pullThreshold={${v.pullThreshold}}` : ""}` : ""}
/>`,
  props: [
    { name: "title", type: "ReactNode", description: "下一篇标题（两行截断，text-foreground）。没有就整个不渲染。" },
    { name: "label / summary / meta", type: "ReactNode / ReactNode / ReactNode | ReactNode[]", default: '"接着读"', description: "小标签、两行摘要、元信息（数组用「 · 」连接），都是 text-muted-foreground。" },
    { name: "thumb", type: "ReactNode", description: "右侧缩略图；img 会按 4:3 裁切。" },
    { name: "href / target", type: "string", description: "卡片是 <a>；拉动进入时 location.assign(href)（_blank 时新开）。" },
    { name: "onEnter", type: '(via: "click" | "pull", event?) => void', description: "进入下一篇。只给它时卡片是 <button>；和 href 一起给时点击也会调用，可以 event.preventDefault() 走自己的路由。拉动进入时不再跳 href。" },
    { name: "pullToEnter / pullThreshold", type: "boolean / number", default: "false / 120", description: "滚动容器到底后继续往下：滚轮按滚动量的一半累计，到阈值立即进入，停手 180ms 没到就回弹；触摸从到底那一刻的手指位置算，松手时到阈值进入，否则回弹。刚滚到底的惯性不算（先停一下或等 600ms）。" },
    { name: "hint / enterHint", type: "ReactNode", default: '"滚到底继续往下, 直接进入下一篇" / "松手进入下一篇"', description: "卡片下面的提示；触摸拉到阈值、还没松手时换成 enterHint。手势提示对读屏隐藏，卡片本身就是入口。" },
    { name: "scrollContainer", type: "RefObject<HTMLElement> | HTMLElement | Window", description: "滚动容器；不给则自动找，在 ArticleReader 里取阅读页的。到底判定和 ReadingProgress 用同一个 measureScrollProgress。" },
    { name: "减弱动效", type: "行为", description: "不做拉动跟手位移和回弹动画，到阈值直接进入；细线照样显示拉了多少（无过渡）。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流文章阅读页 (#853) 文末要「接着读」下一篇卡片, 并且滚到底继续往下拉超过阈值直接进入下一篇 (知乎「下一个回答」)。Item 能画卡片部分, 但滚动边界检测, 拉动阈值, 提示和回弹没有, 每个消费方都要自己写。",
    issue: 211,
    promote: "第二个仓库用到 (视频连播, 文档「下一页」) 时删掉 biz 晋升为通用; API 不带业务字段",
    themeVars: [
      { name: "--hx-next-up-bg", default: "var(--card)", description: "卡片背景" },
      { name: "--hx-next-up-bg-hover", default: "var(--accent)", description: "卡片悬停背景" },
      { name: "--hx-next-up-track", default: "var(--border)", description: "拉动进度细线的轨道" },
      { name: "--hx-next-up-pull", default: "var(--foreground)", description: "拉动进度细线已拉部分" },
    ],
  },
};
