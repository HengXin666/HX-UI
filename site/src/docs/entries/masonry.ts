import type { DocEntry } from "../types";

export const masonry: DocEntry = {
  slug: "masonry",
  name: "Masonry",
  title: "瀑布流",
  section: "ui",
  group: "展示",
  description:
    "高度不一的卡片按列紧排：信息流封面墙、图库、商品墙、灵感板。新条目放进当时最短的一列，之后不换列，追加一页时正在看的卡不跳；只有容器宽度跨断点、列数变化时才整体重排；图片晚到、卡片变高时只推同一列后面的卡。一个列表，DOM 顺序就是追加顺序，Tab 和读屏不跟着列跳。滚到最短列的底附近触发 onEndReached 一次，loading 时在最短列下方放占位卡。不做虚拟化（几百条以内）和拖拽，不管数据请求。",
  file: "src/components/ui/masonry.tsx",
  importFrom: "@/components/ui/masonry",
  demo: () => import("./masonry.demo"),
  source: () => import("@/components/ui/masonry.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 640,
  defaults: { example: "feed", gap: 12, pageSize: 20, endThreshold: 600, auto: true },
  componentDefaults: { gap: 12, endThreshold: 600 },
  demoOnly: ["example", "pageSize", "auto"],
  presets: [
    { label: "封面墙 (滚到底加载)", values: { example: "feed", auto: true } },
    { label: "只用按钮加载", values: { example: "feed", auto: false } },
    { label: "拖动改宽", values: { example: "resize" } },
    { label: "图片晚到", values: { example: "late" } },
  ],
  controls: [
    { type: "select", key: "example", label: "示例", options: [{ value: "feed", label: "信息流 (追加一页)" }, { value: "resize", label: "拖动改宽 (跨断点)" }, { value: "late", label: "图片晚到" }] },
    { type: "number", key: "gap", label: "间距", min: 4, max: 24, step: 2, unit: "px" },
    { type: "number", key: "pageSize", label: "每页条数", min: 4, max: 40, step: 2 },
    { type: "number", key: "endThreshold", label: "触底距离", min: 0, max: 1200, step: 100, unit: "px" },
    { type: "toggle", key: "auto", label: "滚到底自动加载" },
  ],
  usage: (v) => `import { Masonry } from "@/components/ui/masonry";
import { CoverCard } from "@/components/ui/cover-card";

export function FeedWall({ items, loadMore, loading }: { items: Post[]; loadMore: () => void; loading: boolean }) {
  if (!items.length && !loading) return <Empty … />; // 空列表不渲染列, 调用方自己放 Empty
  return (
    <Masonry
      aria-label="推荐"
      items={items}
      getKey={(p) => p.id}
      columns={{ 0: 2, 720: 3, 1024: 4 }} // 按容器宽度 (不是视口)${Number(v.gap) !== 12 ? `\n      gap={${Number(v.gap)}}` : ""}
      renderItem={(p) => <CoverCard cover={<img src={p.cover} alt="" />} aspect={p.ratio} title={p.title} meta={[p.source, p.time]} href={p.url} />}${v.auto ? `\n      onEndReached={loadMore} // 最短列的底进入可视区 ${Number(v.endThreshold)}px 以内时触发一次, 直到 items 变化${Number(v.endThreshold) !== 600 ? `\n      endThreshold={${Number(v.endThreshold)}}` : ""}` : ""}
      loading={loading}         // 最短列下方放占位卡
      renderSkeleton={() => <CoverCard.Skeleton />}
    />
  );
}
`,
  props: [
    { name: "items / getKey", type: "T[] / (item: T, index: number) => string | number", description: "条目与稳定的 key。追加一页就传一个新数组（旧条目在前），key 决定分列记录，换 key 等于新卡。" },
    { name: "renderItem", type: "(item: T, index: number) => ReactNode", description: "每项的内容，外面包一层 role=\"listitem\" 的绝对定位块；不绑卡片样式。" },
    { name: "columns", type: "number | Record<number, number>", default: "{ 0: 2, 1024: 3 }", description: "按容器宽度（ResizeObserver，不是视口）的断点 minWidth → 列数，取不超过当前宽度的最大断点；也可以给固定列数。列宽用 CSS calc，服务端渲染也对。" },
    { name: "gap", type: "number", default: "12", description: "列间距与卡片上下间距（px）。" },
    { name: "onEndReached / endThreshold", type: "() => void / number", default: "— / 600", description: "最短一列的底进入滚动容器可视区 endThreshold px 以内时触发一次，直到 items 变化；内容不满一屏会接着触发，直到填满。滚动容器自动找最近的 overflow auto / scroll 祖先，没有就用视口。空列表不触发（首页由调用方加载）。" },
    { name: "scrollRoot", type: "RefObject<HTMLElement>", description: "显式指定滚动容器（如 ScrollArea 的 viewport），代替自动查找。" },
    { name: "loading / skeletonCount", type: "boolean / number", default: "false / 列数", description: "加载中：占位卡依次放进当时最短的列（第一张在最短列下方），容器 aria-busy。" },
    { name: "renderSkeleton / skeletonHeight", type: "(index: number) => ReactNode / number", default: "— / 240", description: "自定义占位卡（如 CoverCard.Skeleton，高度自动量）；不给时是 skeletonHeight 高的灰块。" },
    { name: "分列规则", type: "行为", description: "新 key 先按列宽隐藏渲染、量出高度，再按追加顺序放进当时最短的一列，都在绘制前完成；之后它不再换列。每项一个 ResizeObserver 条目，高度变化只改同一列后面的卡的 translateY。列数变化时清空分配整体重排。纯函数 columnCount / placeNew / relayout / positions 在 masonry-model.ts。" },
    { name: "动效与无障碍", type: "行为", description: "容器 role=\"list\"，每项 role=\"listitem\"，DOM 顺序 = 追加顺序。已放好的卡被推动时 translateY 过渡 200ms；新卡、整体重排、减弱动效时直接到位。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流封面墙 (HX-AIOA#853) 要 Web 3 列 / 手机 2 列的无限下拉瀑布流: 卡片高度随封面比例和标题行数变化, 追加一页时已显示的卡不能换列或跳动。CSS columns 追加时整体重排, grid dense 不能按高度紧排, VirtualList 只有单列, 组合不出来。",
    issue: 200,
    promote: "API 不带业务字段, 第二个仓库 (图库, 商品墙) 用到时删掉 biz 晋升通用, 回到 UI 组件「展示」",
    themeVars: [
      { name: "--hx-masonry-skeleton-bg", default: "var(--accent)", description: "默认占位卡的底色" },
      { name: "--hx-masonry-skeleton-radius", default: "var(--radius-xl)", description: "默认占位卡的圆角, 跟 Card 一致" },
      { name: "--hx-masonry-duration", default: "200ms", description: "同列后面的卡被推动时的位移过渡时长 (减弱动效时不过渡)" },
    ],
  },
};
