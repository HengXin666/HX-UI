import type { DocEntry } from "../types";

export const imageGrid: DocEntry = {
  slug: "image-grid",
  name: "ImageGrid",
  title: "配图网格",
  section: "ui",
  group: "展示",
  description: "文章流、社区帖子、评价晒图里的配图：1 张单图（可单独设比例），2 张两格，3 张及以上三格，超出 max 时最后一格盖「共 N 张」（文案可配）。每格固定比例、object-fit: cover 裁切，竖图横图一样齐。加载中是占位底，加载完淡入；失败只留占位，不出浏览器碎图。有 onOpen 时每格是按钮，aria-label 用 alt，带遮罩那格再加「共 N 张」。不做灯箱（交给 Dialog），不做九宫格 / 拖拽 / 上传。",
  file: "src/components/ui/image-grid.tsx",
  importFrom: "@/components/ui/image-grid",
  demo: () => import("./image-grid.demo"),
  source: () => import("@/components/ui/image-grid.tsx?raw").then((m) => m.default),
  stageHeight: 640,
  defaults: { ratio: "4/3", max: 3, gap: 6, open: true },
  componentDefaults: { ratio: "4/3", max: 3, gap: 6, open: false },
  controls: [
    { type: "select", key: "ratio", label: "每格比例", options: [{ value: "4/3", label: "4 : 3" }, { value: "1", label: "1 : 1" }, { value: "3/4", label: "3 : 4 竖" }, { value: "16/9", label: "16 : 9" }] },
    { type: "number", key: "max", label: "最多显示", min: 1, max: 6, step: 1 },
    { type: "number", key: "gap", label: "间距", min: 0, max: 16, step: 1, unit: "px" },
    { type: "toggle", key: "open", label: "可点开 (onOpen)" },
  ],
  usage: (v) => `import { ImageGrid } from "@/components/ui/image-grid";

export function PostImages({ images, onView }: { images: { src: string; alt: string }[]; onView: (i: number) => void }) {
  return (
    <ImageGrid
      images={images}${Number(v.max) !== 3 ? `\n      max={${v.max}}` : ""}${v.ratio !== "4/3" ? `\n      ratio={${String(v.ratio).replace("/", " / ")}}` : ""}${Number(v.gap) !== 6 ? `\n      gap={${v.gap}}` : ""}
      singleRatio={16 / 9}${v.open ? "\n      onOpen={onView}            // 每格成为按钮, 可接 Dialog 看大图" : ""}
      // moreLabel={(total) => \`+\${total - 3}\`}
    />
  );
}
`,
  props: [
    { name: "images", type: "{ src, alt, srcSet?, sizes?, key? }[]", description: "图片；alt 也是可点格子的可访问名。" },
    { name: "max", type: "number", default: "3", description: "最多显示几张；超过 3 时按三列折行。" },
    { name: "ratio / singleRatio", type: "number", default: "4 / 3 / 同 ratio", description: "每格宽高比；只有 1 张时用 singleRatio。object-fit: cover 裁切。" },
    { name: "gap", type: "number", description: "格间距 px；不给读 --hx-image-grid-gap（6px）。" },
    { name: "onOpen", type: "(index: number) => void", description: "点某张；给了它每格才是 button（aria-label = alt，带遮罩那格加「, 共 N 张」）。" },
    { name: "moreLabel", type: "(total, hidden) => ReactNode", default: "共 N 张", description: "超出时最后一格的遮罩文案；返回字符串时会拼进那格的可访问名。" },
    { name: "loading", type: '"lazy" | "eager"', default: '"lazy"', description: "img 的 loading。" },
    { name: "加载 / 失败", type: "行为", description: "占位底 + 加载后 opacity 淡入 200ms（减弱动效直接出现）；失败时不渲染 img，只留占位（data-state 在 img 上）。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流 (#853) 文章流条目里的单图 / 三图和阅读页图集。HX-UI 没有图片网格也没有 AspectRatio; 三格等宽 + 固定比例裁切 + 计数遮罩 + 加载失败占位每个消费方都要各写一份。",
    issue: 205,
    promote: "第二个仓库要用就晋升为通用 (API 不带业务字段, 遮罩文案可配), 删掉 biz 字段即可",
    themeVars: [
      { name: "--hx-image-grid-gap", default: "6px", description: "格间距 (gap 属性优先)" },
      { name: "--hx-image-grid-radius", default: "var(--radius-md)", description: "每格圆角, 跟随令牌" },
      { name: "--hx-image-grid-placeholder", default: "var(--muted)", description: "加载中 / 失败时的占位底" },
      { name: "--hx-image-grid-more-bg", default: "color-mix(in oklab, var(--background) 72%, transparent)", description: "「共 N 张」遮罩底 (另加 2px 背景模糊保证可读)" },
      { name: "--hx-image-grid-more-fg", default: "var(--foreground)", description: "「共 N 张」文字" },
    ],
  },
};
