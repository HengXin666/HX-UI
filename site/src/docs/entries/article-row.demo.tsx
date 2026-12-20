import * as React from "react";
import { BookmarkIcon, ChevronUpIcon, MessageSquareIcon } from "lucide-react";
import { ArticleRow } from "@/components/ui/article-row";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { StatActions, type StatActionItem } from "@/components/ui/stat-actions";
import type { ImageGridImage } from "@/components/ui/image-grid";
import type { DemoProps } from "../types";

const pic = (id: number, w: number, h: number, alt: string): ImageGridImage => ({ src: `https://picsum.photos/id/${id}/${w}/${h}`, alt });

/** 头像底色: 只用图表色 token */
const TINTS = ["bg-chart-1/20 text-chart-1", "bg-chart-2/20 text-chart-2", "bg-chart-3/20 text-chart-3", "bg-chart-4/20 text-chart-4"];

interface Post {
  id: string;
  author: string;
  meta: string[];
  title: string;
  summary: string;
  minutes: number;
  votes: number;
  comments: number;
  saves: number;
  cover?: ImageGridImage;
  images?: ImageGridImage[];
}

const POSTS: Post[] = [
  {
    id: "a0",
    author: "装机笔记",
    meta: ["整理自 Chiphell, 小黑盒", "35 分钟前"],
    title: "电源到底要留多少余量? 一张表算清 9800X3D + 5070 Ti 的整机功耗",
    summary:
      "很多人按「显卡 TDP × 2」买电源, 结果 1000W 带一台 450W 的整机。实测待机 68W, 游戏 410W, 双烤峰值 520W; 按 80 PLUS 金牌效率曲线, 750W 跑在 55% 负载附近最省电也最安静。下面按 CPU / 显卡 / 硬盘 / 风扇逐项拆开, 附一张可以直接套的速查表, 以及三款不同预算下我们实际测过的电源型号。",
    minutes: 6,
    votes: 286,
    comments: 41,
    saves: 512,
  },
  {
    id: "a1",
    author: "价格观察",
    meta: ["整理自 什么值得买, 京东", "2 小时前"],
    title: "DDR5 涨了 19%, 现在装机该怎么买",
    summary:
      "金百达 6000 16G×2 从 11 月初的 899 涨到 1069, 光威天策同规格也跟着涨了 150。原厂减产叠加 AI 服务器抢 HBM 产能, 渠道普遍预计涨价会持续到明年二季度。如果这个月非装不可, 先上 16G×2, 主板选四槽, 等价格回落再补; 不急的话可以先看看二手 DDR4 平台。",
    minutes: 8,
    votes: 12345,
    comments: 326,
    saves: 9998,
    cover: pic(0, 600, 400, "笔记本电脑和桌面"),
  },
  {
    id: "a2",
    author: "华强北日记",
    meta: ["整理自 现场拍摄", "昨天 21:40"],
    title: "华强北实拍: 内存条柜台的价签一周换了三次",
    summary:
      "周一 6000 16G×2 报 950, 周三 1020, 到周六已经写着「电询」。档口老板说上游一天一个价, 现在不敢压货, 走一单进一单。我们挨家问了七个柜台, 把报价和库存都记了下来。",
    minutes: 4,
    votes: 1580,
    comments: 97,
    saves: 233,
    images: [
      pic(1062, 600, 900, "柜台前排队的人, 竖图"),
      pic(1043, 900, 600, "柜台价签特写, 横图"),
      pic(1015, 900, 600, "市场外景, 横图"),
      pic(1025, 600, 900, "档口内景, 竖图"),
      pic(1074, 900, 600, "货架, 横图"),
      pic(1080, 900, 600, "报价单, 横图"),
      pic(1084, 600, 900, "夜里的街道, 竖图"),
    ],
  },
];

const NARROW: Post = {
  id: "a3",
  author: "显卡周报",
  meta: ["整理自 京东, 拼多多", "5 小时前"],
  title: "RTX 5070 首发一周价格回落到 4299, 还该再等等吗",
  summary: "首发价 4599 的公版卡一周后在两大平台都出现了 4299 的券后价, 非公版的溢价也从 600 收窄到 300 左右。按往年节奏, 618 前还有一轮小幅下探。",
  minutes: 5,
  votes: 742,
  comments: 58,
  saves: 120,
  cover: pic(96, 600, 400, "显卡特写"),
};

function Row({ post, summaryLines }: { post: Post; summaryLines: number }) {
  const [voted, setVoted] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [opened, setOpened] = React.useState(false);
  const tint = TINTS[post.author.length % TINTS.length];
  const items: StatActionItem[] = [
    { key: "up", icon: <ChevronUpIcon />, label: "赞同", count: post.votes + (voted ? 1 : 0), pressed: voted, onPressedChange: setVoted },
    { key: "talk", icon: <MessageSquareIcon />, label: "评论", count: post.comments, href: `#${post.id}-comments` },
    { key: "save", icon: <BookmarkIcon />, label: "收藏", count: post.saves + (saved ? 1 : 0), pressed: saved, onPressedChange: setSaved },
  ];
  return (
    <ArticleRow
      byline={{
        avatar: (
          <Avatar size="sm">
            <AvatarFallback className={tint}>{post.author[0]}</AvatarFallback>
          </Avatar>
        ),
        name: post.author,
        meta: post.meta,
      }}
      title={post.title}
      summary={post.summary}
      media={post.images ? { kind: "grid", images: post.images } : post.cover ? { kind: "single", node: <img src={post.cover.src} alt="" loading="lazy" /> } : undefined}
      actions={<StatActions items={items} aria-label={`${post.title} 的互动`} />}
      aside={opened ? "已打开 (演示)" : `${post.minutes} 分钟读完`}
      // 真实链接 (读屏念「链接」, 可新标签打开); 演示里拦下跳转
      href={`/feed/${post.id}`}
      onClick={(e) => {
        e.preventDefault();
        setOpened(true);
      }}
      summaryLines={summaryLines}
    />
  );
}

export default function ArticleRowDemo({ values }: DemoProps) {
  const loading = Boolean(values.loading);
  const lines = Number(values.summaryLines) || 3;
  return (
    <div className="grid w-full max-w-[600px] gap-8">
      <section className="grid" aria-label="文章流" aria-busy={loading || undefined}>
        <p className="text-xs text-muted-foreground">Web 600px · 纯文字 / 右侧单图 / 下方多图</p>
        {POSTS.map((p, i) => (
          <React.Fragment key={p.id}>
            {i > 0 ? <Separator /> : null}
            {loading ? <ArticleRow.Skeleton media={p.images ? "grid" : p.cover ? "single" : "none"} summaryLines={lines} /> : <Row post={p} summaryLines={lines} />}
          </React.Fragment>
        ))}
      </section>
      <section className="grid w-[360px] max-w-full" aria-label="窄屏文章流">
        <p className="text-xs text-muted-foreground">窄屏 360px · 单图 96px, 摘要 2 行 (容器查询)</p>
        {loading ? <ArticleRow.Skeleton media="single" summaryLines={lines} /> : <Row post={NARROW} summaryLines={lines} />}
        <Separator />
      </section>
    </div>
  );
}
