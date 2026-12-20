import type { DocEntry } from "../types";

export const toc: DocEntry = {
  slug: "toc",
  name: "Toc",
  title: "文章目录",
  section: "ui",
  group: "导航",
  description:
    "长文阅读页的目录：当前读到的那节高亮（左侧 1px 指示线滑动跟随 + text-foreground），其余 text-muted-foreground；点击滚到那节并让出粘顶页头，同时更新 hash，带 hash 打开时定位过去。项可以直接给，也可以从容器里带 id 的标题收集（内容变了自动重收）。高亮用 IntersectionObserver，root 是滚动容器，判定带从页头下沿开始；滚到底时高亮最后一节。可受控。rail 是竖排列表，drawer 是一个按钮 + Sheet 抽屉（窄屏）；在 ArticleReader 里按容器宽度自动切换。少于 2 项不渲染；不做多级折叠，不做搜索，不生成标题 id。",
  file: "src/components/ui/toc.tsx",
  importFrom: "@/components/ui/toc",
  demo: () => import("./toc.demo"),
  source: () => import("@/components/ui/toc.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 600,
  remountOnChange: true,
  defaults: { variant: "rail", source: "source", offset: 48, deepLink: "hash", log: false },
  componentDefaults: { variant: "rail", offset: 0 },
  demoOnly: ["source", "deepLink", "log"],
  presets: [
    { label: "右侧粘顶", values: { variant: "rail", offset: 48 } },
    { label: "窄屏抽屉", values: { variant: "drawer", offset: 48 } },
    { label: "打开即定位到价格表", values: { variant: "rail", deepLink: "prices" } },
  ],
  controls: [
    { type: "select", key: "variant", label: "形态", options: [{ value: "rail", label: "rail（侧栏列表）" }, { value: "drawer", label: "drawer（按钮 + 抽屉）" }] },
    { type: "select", key: "source", label: "目录项", options: [{ value: "source", label: "从正文收集 H2" }, { value: "items", label: "直接给 items" }] },
    { type: "number", key: "offset", label: "页头高度", min: 40, max: 80, step: 4, unit: "px" },
    { type: "select", key: "deepLink", label: "打开时定位", options: [{ value: "hash", label: "按地址里的 ?toc=" }, ...[["why", "这次为什么涨"], ["prices", "各容量现在多少钱"], ["how-to-buy", "现在装机该怎么买"], ["when", "什么时候会回落"]].map(([value, label]) => ({ value, label: `initialId: ${label}` }))] },
    { type: "toggle", key: "log", label: "高亮变化时提示" },
  ],
  usage: (v) => `import { Toc } from "@/components/ui/toc";

// 标题要有 id (Markdown 的 components 覆盖 h2, 或服务端生成), Toc 不负责生成
<Toc
  source={articleRef} levels={[2]}   // 或 items={[{ id: "why", label: "这次为什么涨" }, ...]}
  offset={${v.offset}}                       // 粘顶页头高度: 跳转时让出, 高亮也从它下面算${v.variant === "drawer" ? `\n  variant="drawer"             // 一个「目录」按钮, 点开是抽屉; 选一项后关上再跳` : ""}
  // activeId={id} onActiveChange={setId}  // 可受控
/>`,
  props: [
    { name: "items", type: "{ id: string; label: ReactNode; level?: number }[]", description: "目录项，id 是目标元素（标题）的 id；比最浅一级深的缩进 12px。" },
    { name: "source / levels", type: "RefObject<HTMLElement> / number[]", default: "— / [2]", description: "从容器里收集带 id 的 h2（或给定级别）的标题，文字取 textContent；MutationObserver 跟着内容变（流式正文、懒加载）。在 ArticleReader 里不给 items / source 时用阅读页的正文。" },
    { name: "activeId / defaultActiveId / onActiveChange", type: "string | null", description: "当前项，可受控。默认跟随滚动：判定带是页头下沿到可视区 35% 处，带里最上面的标题；带里没有标题时沿用最后一个滚过去的；滚到底时是最后一项。点击跳转期间锁住，不会一路闪过中间的节。" },
    { name: "scrollContainer", type: "RefObject<HTMLElement> | HTMLElement | Window", description: "滚动容器，作为 IntersectionObserver 的 root；不给则从第一个标题往上找。" },
    { name: "offset", type: "number", default: "0", description: "粘顶页头高度（px）：跳转时让出这么多，rootMargin 的上沿也让出它。" },
    { name: "variant", type: '"rail" | "drawer"', default: '"rail"', description: "rail：竖排列表，左侧 1px 轨道 + 滑动指示线；drawer：一个「目录」按钮（Button ghost），点开是 Sheet（默认从底部），Esc / 关闭按钮可关，选一项后关上再跳并把焦点交给那一节。在 ArticleReader 里不给时按宽窄自动选。" },
    { name: "title / label", type: "ReactNode / string", default: '"目录"', description: "列表上方的小标题（也是抽屉标题和按钮文字，null 不显示）；nav 的 aria-label。" },
    { name: "hash", type: "boolean | { read, write }", default: "true", description: "点击后用 history.replaceState 写 #id，挂载时读 hash 定位（直接跳，不平滑）。false 关掉；hash 路由的宿主给自己的读写（演示里写在 ?toc= 里）。" },
    { name: "initialId", type: "string | null", description: "挂载时定位到这一项，优先于 hash（从路由参数来时用）。目录项是收集来的也会等到它出现再定位。" },
    { name: "onNavigate", type: "(id: string) => void", description: "点了某一项（跳转之前）。" },
    { name: "drawerSide / open / onOpenChange / triggerClassName", type: "抽屉", description: "抽屉从哪边出来（left / right / bottom），开关可受控，按钮样式。" },
    { name: "无障碍", type: "行为", description: "nav aria-label=\"目录\"，项是链接（中键 / Ctrl 点击照常新开），当前项 aria-current=\"location\"；跳转后焦点移到那一节的标题（tabindex=-1），读屏和 Tab 从那里继续。" },
    { name: "减弱动效", type: "行为", description: "点击直接跳转不平滑滚动，指示线不滑动，抽屉直接出现。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流文章阅读页 (#853) 左侧要粘顶目录: 只列 H2, 跟随滚动高亮, 点击平滑滚到那节并让出页头, 更新 hash, 深链接定位, 手机端收进抽屉。Steps 是流程步骤, Tabs 是切换视图, Tree 是层级选择, 都没有「跟随滚动高亮 + 锚点 + 页头偏移」。",
    issue: 208,
    promote: "第二个仓库用到 (文档站, 博客) 时删掉 biz 晋升为通用; API 不带业务字段",
    themeVars: [
      { name: "--hx-toc-indicator", default: "var(--foreground)", description: "当前项左侧的 1px 指示线" },
      { name: "--hx-toc-track", default: "var(--border)", description: "列表左侧的 1px 轨道线" },
    ],
  },
};
