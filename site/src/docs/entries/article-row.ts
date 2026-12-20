import type { DocEntry } from "../types";

export const articleRow: DocEntry = {
  slug: "article-row",
  name: "ArticleRow",
  title: "文章流条目",
  section: "ui",
  group: "展示",
  description: "知乎首页 / 小黑盒社区式的文章流条目：作者行（Byline sm）、粗体标题（最多 2 行）、摘要（最多 3 行，下方多图时 2 行）、右侧单图或下方多图（ImageGrid）、计数行（一般放 StatActions）和右侧小字（「8 分钟读完」）。条目之间只放 Separator，不套卡片，标题对齐成一条线。标题是链接（href）或按钮（onClick），承载整条的可访问名，用 ::after 铺满整行接住点击；计数按钮等浮在上面单独可聚焦，不嵌套交互。摘要按行高 × 行数限高，截断不露半行，与单图顶对齐。条目宽度不到 30rem（容器查询）时单图缩到 96px，摘要 2 行。加载中用 ArticleRow.Skeleton。",
  file: "src/components/ui/article-row.tsx",
  importFrom: "@/components/ui/article-row",
  demo: () => import("./article-row.demo"),
  source: () => import("@/components/ui/article-row.tsx?raw").then((m) => m.default),
  stageHeight: 720,
  defaults: { loading: false, summaryLines: 3 },
  componentDefaults: { loading: false, summaryLines: 3 },
  demoOnly: ["loading"],
  controls: [
    { type: "toggle", key: "loading", label: "加载中 (Skeleton)" },
    { type: "number", key: "summaryLines", label: "摘要行数", min: 1, max: 5, step: 1 },
  ],
  usage: (v) => `import { ArticleRow } from "@/components/ui/article-row";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { StatActions } from "@/components/ui/stat-actions";

export function Feed({ posts, loading }: { posts: Post[]; loading: boolean }) {
  if (loading) return <div aria-busy>{[0, 1, 2].map((i) => <ArticleRow.Skeleton key={i} media={i === 1 ? "single" : "none"} />)}</div>;
  return posts.map((p, i) => (
    <React.Fragment key={p.id}>
      {i > 0 && <Separator />}
      <ArticleRow
        byline={{ avatar: <Avatar size="sm"><AvatarFallback>{p.author[0]}</AvatarFallback></Avatar>, name: p.author, meta: [\`整理自 \${p.source}\`, p.ago] }}
        title={p.title}
        summary={p.summary}
        media={p.images.length > 1 ? { kind: "grid", images: p.images } : p.images[0] ? { kind: "single", node: <img src={p.images[0].src} alt="" /> } : undefined}
        actions={<StatActions items={statsOf(p)} />}
        aside={\`\${p.minutes} 分钟读完\`}
        href={\`/feed/\${p.id}\`}${Number(v.summaryLines) !== 3 ? `\n        summaryLines={${v.summaryLines}}` : ""}
      />
    </React.Fragment>
  ));
}
`,
  props: [
    { name: "byline", type: "{ avatar?, name, meta?, action? } | ReactElement", description: "作者行，交给 Byline size=\"sm\"（12px）；meta 是数组时用「 · 」连接。也可以直接传节点。" },
    { name: "title", type: "ReactNode", description: "标题，18px 粗，最多 titleLines 行；它就是整条的可访问名（article aria-labelledby 指向它）。" },
    { name: "href / onClick", type: "string / (e) => void", description: "三选一：href（标题是 a，可另给 onClick 做路由拦截、target / rel）、只给 onClick（标题是 button），都不给（纯展示）。标题用 ::after 铺满整行，点行的空白处也触发。" },
    { name: "summary", type: "ReactNode", description: "摘要，15px muted，max-height = 24px × 行数 + line-clamp，任意行数都不露半行。" },
    { name: "media", type: '{ kind: "single", node } | { kind: "grid", images, max?, ratio?, moreLabel?, onOpen? }', description: "single：摘要右侧的缩略图，与摘要顶对齐，宽 --hx-article-row-thumb-size（窄容器 96px），比例 --hx-article-row-thumb-ratio，cover 裁切；grid：摘要下方的 ImageGrid，摘要降到 2 行。" },
    { name: "actions / aside", type: "ReactNode", description: "底部计数行（一般是 StatActions，按钮浮在整行点击层之上、单独可聚焦）和右侧 12px 小字。" },
    { name: "titleLines / summaryLines", type: "number", default: "2 / 3", description: "最多行数；grid 时摘要最多 2 行，条目宽度 < 30rem 时最多 2 行。" },
    { name: "headingAs", type: '"h2" | "h3" | "h4" | "div"', default: '"h3"', description: "标题的标签。" },
    { name: "ArticleRow.Skeleton", type: '{ media?: "none" | "single" | "grid", summaryLines? }', description: "加载占位，形状与真实条目一致；外层容器加 aria-busy。服务端组件里用具名导出 ArticleRowSkeleton。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流「文章」频道 (#853, Web 600px 单列, 手机全宽)。Item 是列表行: 媒体在左、标题单行、描述小字, 没有右侧大图和下方三图; 拼的时候摘要被缩略图撑高, 截断行露出半行。整行可点又要计数按钮单独可聚焦, 每处手拼容易嵌套交互。",
    issue: 204,
    promote: "第二个仓库要用就晋升为通用 (API 不绑作者 / 文章数据结构), 删掉 biz 字段即可",
    themeVars: [
      { name: "--hx-article-row-gap", default: "8px", description: "作者行、标题、摘要、配图、计数行之间的纵向间距" },
      { name: "--hx-article-row-media-gap", default: "16px", description: "摘要与右侧单图之间的间距" },
      { name: "--hx-article-row-thumb-size", default: "120px", description: "右侧单图的宽度" },
      { name: "--hx-article-row-thumb-size-narrow", default: "96px", description: "条目宽度 < 30rem 时右侧单图的宽度" },
      { name: "--hx-article-row-thumb-ratio", default: "3 / 2", description: "右侧单图的宽高比" },
    ],
  },
};
