import type { DocEntry } from "../types";

export const coverCard: DocEntry = {
  slug: "cover-card",
  name: "CoverCard",
  title: "封面卡",
  section: "ui",
  group: "展示",
  description:
    "封面墙上的一张卡，只有三层：贴边的封面（图片、文字封面或任意节点，可定比例），最多两行标题，一行灰色元信息（来源 · 时间 · 一个数字）。封面左下可以叠一枚纯文字标记（如「文章 · 8 分钟」）。整卡是一个链接或按钮，标题是可访问名，标记和元信息进 aria-describedby，焦点环画在整卡外沿。不放操作按钮、彩色角标，不绑数据结构；CoverCard.Skeleton 是同尺寸占位。",
  file: "src/components/ui/cover-card.tsx",
  importFrom: "@/components/ui/cover-card",
  demo: () => import("./cover-card.demo"),
  source: () => import("@/components/ui/cover-card.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 640,
  defaults: { size: "mixed", titleLines: 2, overlay: true, columns: 3, as: "button" },
  componentDefaults: { titleLines: 2 },
  demoOnly: ["columns"],
  presets: [
    { label: "封面墙 (混排)", values: { size: "mixed", columns: 3 } },
    { label: "手机 2 列 compact", values: { size: "compact", columns: 2 } },
    { label: "标题一行", values: { size: "default", titleLines: 1 } },
  ],
  controls: [
    { type: "select", key: "size", label: "尺寸", options: [{ value: "mixed", label: "混排 (一张 compact)" }, { value: "default", label: "default" }, { value: "compact", label: "compact" }] },
    { type: "number", key: "titleLines", label: "标题行数", min: 1, max: 3, step: 1 },
    { type: "toggle", key: "overlay", label: "封面标记" },
    { type: "select", key: "as", label: "整卡", options: [{ value: "button", label: "按钮 (onClick)" }, { value: "link", label: "链接 (href)" }] },
    { type: "number", key: "columns", label: "宽屏列数", min: 2, max: 4, step: 1 },
  ],
  usage: (v) => `import { CoverCard } from "@/components/ui/cover-card";

export function FeedCard({ post }: { post: Post }) {
  return (
    <CoverCard
      cover={<img src={post.cover} alt="" />} // 图片失败时换成文字封面, 卡本身不出错图
      aspect={4 / 3}${v.overlay ? `\n      overlay="文章 · 8 分钟"` : ""}
      title="DDR5 一个月涨了 19%, 现在装机该怎么买"${Number(v.titleLines) !== 2 ? `\n      titleLines={${Number(v.titleLines)}}` : ""}
      meta={["什么值得买", "2 小时前", "2.3 万阅读"]}${v.as === "link" ? `\n      href={\`/feed/\${post.id}\`}` : `\n      onClick={() => openPost(post.id)}`}${v.size === "compact" ? `\n      size="compact" // 标题 14px, meta 只留第一项` : ""}
    />
  );
}

// 加载占位: <CoverCard.Skeleton aspect={4 / 3} />
`,
  props: [
    { name: "cover", type: "ReactNode", description: "封面：<img>、文字封面、趋势封面或任意节点，贴边。给了 aspect 时直接子元素 img / video / svg 铺满并 object-cover 裁切。" },
    { name: "aspect", type: "number", description: "封面宽高比（如 4 / 3）；不传则按封面内容高度。" },
    { name: "overlay", type: "ReactNode", description: "封面左下的纯文字标记，如「文章 · 8 分钟」；底色 --hx-cover-card-overlay-bg，进 aria-describedby。" },
    { name: "title / titleLines", type: "ReactNode / number", default: "— / 2", description: "标题，超出 titleLines 行省略；它是整卡的可访问名（aria-labelledby）。" },
    { name: "meta", type: "ReactNode | ReactNode[]", description: "一行灰色元信息，超宽单行省略；数组时用 \" · \" 连接（空项跳过），进 aria-describedby。" },
    { name: "href / target / rel / linkAs", type: "string / … / ElementType", description: "整卡是链接；target=\"_blank\" 时默认 rel=\"noopener noreferrer\"。linkAs 换成路由库的 Link。" },
    { name: "onClick", type: "MouseEventHandler", description: "没有 href 时整卡是 <button type=\"button\">；两者都没有时是不可交互的 <article>。" },
    { name: "size", type: "\"default\" | \"compact\"", default: "\"default\"", description: "compact：手机窄卡，标题 14px，内边距收紧，meta 只留第一项。" },
    { name: "CoverCard.Skeleton", type: "aspect? / titleLines? / size?", description: "同尺寸占位（封面块 + 标题行 + 元信息行），aria-hidden；放进 Masonry 的 renderSkeleton。" },
    { name: "键盘与动效", type: "行为", description: "Tab 到整卡，焦点环（outline）画在外沿不被圆角裁切，Enter 触发。hover 上移 2px（--hx-cover-card-hover-lift），200ms，只动 transform；减弱动效时不动。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流封面墙 (HX-AIOA#853) 的每张卡: 贴边封面 + 两行标题 + 一行元信息 + 封面左下文字标记, 整卡一个链接。Card 是表单卡结构 (py-6 gap-6, header / content), 拿来做封面卡要覆盖内边距, 圆角裁切, 封面贴边, overlay 定位, 两行截断, meta 连接符, 每个消费方会拼出不一样的一份。",
    issue: 201,
    promote: "API 不带业务字段, 第二个仓库 (视频卡, 商品卡) 用到时删掉 biz 晋升通用, 回到 UI 组件「展示」",
    themeVars: [
      { name: "--hx-cover-card-radius", default: "var(--radius-xl)", description: "整卡圆角, 跟 Card 一致" },
      { name: "--hx-cover-card-cover-bg", default: "var(--muted)", description: "封面区底色 (图片未加载, 文字封面的底)" },
      { name: "--hx-cover-card-overlay-bg", default: "color-mix(in oklab, var(--background) 78%, transparent)", description: "封面左下文字标记的底色 (带透明度, 配 backdrop-blur)" },
      { name: "--hx-cover-card-hover-lift", default: "-2px", description: "hover 时整卡上移的距离 (减弱动效时不动)" },
    ],
  },
};
