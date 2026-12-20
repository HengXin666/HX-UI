/**
 * 阅读页四个演示 (ArticleReader / ReadingProgress / Toc / NextUp) 共用的一篇长文:
 * 约 2,000 字, 4 个 H2 (带 id, Toc 从这里收集), 一张表, 一张图 (内联 svg 折线图, 颜色只用令牌), 题图.
 */
import * as React from "react";
import { Markdown, type MarkdownProps } from "@/agent";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Byline } from "@/components/ui/byline";

export const ARTICLE_TITLE = "DDR5 涨了 19%, 现在装机该怎么买";
export const ARTICLE_META = ["整理自 什么值得买 · 京东价格曲线", "12 月 20 日", "8 分钟读完"];

export const SECTIONS = [
  { id: "why", label: "这次为什么涨" },
  { id: "prices", label: "各容量现在多少钱" },
  { id: "how-to-buy", label: "现在装机该怎么买" },
  { id: "when", label: "什么时候会回落" },
] as const;

const ID_OF = new Map<string, string>(SECTIONS.map((s) => [s.label, s.id]));

const textOf = (n: React.ReactNode): string =>
  typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(textOf).join("") : React.isValidElement<{ children?: React.ReactNode }>(n) ? textOf(n.props.children) : "";

/** 给 H2 挂 id (Markdown 不生成标题 id, Toc 也不负责; 这里按标题文字查表) */
export const articleComponents: MarkdownProps["components"] = {
  h2: ({ children, node: _node, ...p }: React.ComponentProps<"h2"> & { node?: unknown }) => (
    <h2 id={ID_OF.get(textOf(children).trim())} className="mt-10 mb-3 scroll-mt-4 text-[1.3em] leading-snug font-semibold tracking-tight first:mt-0" {...p}>
      {children}
    </h2>
  ),
};

const PART_1 = `过去两个月, 主流 DDR5 内存的零售价走出了一条很陡的线: 32GB (16GB×2) 6000MHz 套条从 10 月初的 699 元, 涨到了 12 月中旬的 829 元左右, 涨幅接近 19%. 64GB 套条涨得更多, 部分型号一个月里调价三次. 不少正在攒机的读者来问: 是现在咬牙买, 还是再等等?

这篇把能查到的价格数据, 厂商的公开表态和渠道的说法放在一起, 先讲清楚为什么涨, 再给出不同预算下的买法. 结论先放在这里: **刚需装机不必死等, 但别为 "以后可能还涨" 一次买太多容量**.

## 这次为什么涨

这一轮上涨不是零售渠道单方面炒作, 上游的变化是实打实的. 三家主要的 DRAM 原厂在今年第三季度陆续把产能往 HBM (高带宽内存) 和服务器用的大容量 RDIMM 上倾斜, AI 服务器的订单利润远高于消费级内存条, 原厂自然优先满足这部分. 结果是消费级 DDR5 颗粒的供应被挤占, 合约价连续两个季度上调.

其次是库存周期. 去年下半年内存价格跌到谷底, 模组厂和渠道普遍去库存, 手上的货不多. 今年需求回暖时, 库存缓冲不够, 原厂一涨价, 零售端几乎没有缓冲就跟着涨了.

第三是年底的装机季. 双十一之后本来是传统的淡季, 但今年显卡新品集中在 11 月底上市, 带动了一波整机升级, 内存作为几乎必换的部件, 需求被一起拉了起来.

渠道的说法也印证了这一点. 我们问了三家做内存分销的经销商, 他们的进货价在 11 月里平均上调了一成多, 而且拿货要提前排单, 热门型号一次只能拿到计划量的六七成. 零售商为了不断货, 宁可先把价格抬上去, 把有限的货留给愿意付更高价格的买家, 这也是部分型号一个月调价三次的原因.`;

const PART_2 = `上图是 32GB 6000MHz 套条在京东的日均成交价. 可以看到 10 月底有一次明显的跳涨, 对应的是原厂四季度合约价落地; 11 月中旬短暂回落, 是双十一满减把到手价压了下去, 活动一结束就回到了上涨通道.

## 各容量现在多少钱

下面是 12 月 20 日几家主流平台上常见套条的到手价 (取同规格里销量前三的均价, 不含限时券). 和 10 月初相比, 容量越大涨得越多, 高频条的溢价反而在收窄.

| 规格 | 10 月初 | 12 月 20 日 | 涨幅 |
| --- | ---: | ---: | ---: |
| 16GB×2 DDR5 6000 C30 | 699 元 | 829 元 | 18.6% |
| 16GB×2 DDR5 6400 C32 | 799 元 | 919 元 | 15.0% |
| 32GB×2 DDR5 6000 C30 | 1,299 元 | 1,599 元 | 23.1% |
| 24GB×2 DDR5 6800 C34 | 1,099 元 | 1,299 元 | 18.2% |
| 16GB×1 DDR5 5600 (笔记本) | 329 元 | 379 元 | 15.2% |

有两点值得注意. 第一, 24GB×2 这种 "非二次幂" 容量的性价比在这一轮里变好了, 48GB 的总容量比 32GB 多出一半, 价格只多 470 元左右, 对开着几十个浏览器标签页加上本地跑小模型的用户很合适. 第二, 笔记本用的单条 SO-DIMM 涨幅相对温和, 如果你是给笔记本加内存, 压力没有台式机那么大.

## 现在装机该怎么买

按预算分三种情况说.

**5,000 元以内的入门整机**: 直接上 16GB×2 6000MHz 就够了, 不要为了 "以后升级" 去买 32GB×2. 这个价位多花的 700 多元, 换成显卡升一档对游戏帧数的帮助大得多. 现在 829 元左右的价格虽然比秋天贵, 但和整机预算比, 等一两个月省下的钱有限, 而装机晚用的时间成本是实打实的.

**8,000 元左右的主流整机**: 推荐 24GB×2 6800MHz 或 32GB×2 6000MHz 二选一. 主要打游戏选前者, 频率更高, 容量也足够; 需要剪视频, 跑虚拟机或者本地模型选后者. 主板选四槽的, 但不建议现在就插满四根, 双通道两根条的稳定性和可超频空间更好.

**12,000 元以上的高配整机**: 64GB 是这个档位的常见选择, 但它正是这一轮涨得最多的规格. 如果不是马上要用到 64GB, 可以先买 32GB×2, 半年后视价格再换. 一定要买 64GB 的话, 优先选海力士 A-die 或者三星的颗粒, 二手残值会更好.

还有几个通用的建议:

- 看清时序: 同样 6000MHz, C30 比 C36 的实际延迟低不少, 价差一般只有几十元
- 开 EXPO / XMP 前先更新主板 BIOS, 新颗粒的兼容性问题大多在新版 BIOS 里修过了
- 不要买单根大容量条凑双通道 "以后再加一根", 同型号不同批次混插也可能不稳定
- 保留发票和包装: 内存条大多是终身质保, 但要发票

至于二手内存, 这一轮里二手价格跟着新品一起涨, 价差已经缩到一两百元, 再考虑到矿渣和拆机条的风险, 我们不建议为了省这点钱去买二手. 如果你手上有闲置的 DDR5 条, 现在反而是出手的好时机, 回收价比夏天高了不少.

## 什么时候会回落

多家渠道商给出的判断比较一致: 至少到明年第一季度末, 消费级 DDR5 价格都很难明显回落. 原因是原厂的产能调整不是一两个月能改回来的, 而 HBM 的需求在明年上半年还会继续增长.

比较乐观的情形是第二季度: 一方面新的产线投产会释放一部分产能, 另一方面春节后的装机淡季会让渠道重新开始降价清库存. 但即便如此, 回到 10 月初 699 元的水平概率不高, 更可能的是在 750 元附近企稳.

所以如果你现在就需要一台电脑, 按上面的建议买够用的容量就好; 如果只是 "想换", 手上的平台还能用, 那等到春节后再看是更从容的选择. 我们会在价格曲线有明显变化时更新这篇文章.

最后提醒一句: 涨价期间各种 "限时秒杀" 和 "最后一批库存" 的宣传会特别多, 下单前先看一眼价格曲线, 确认所谓的优惠价不是先涨后降. 买到之后跑一遍内存测试再装系统, 有问题在七天无理由期间内处理最省事.`;

/** 正文里的配图: 32GB 套条近 80 天价格折线 (内联 svg, 线和字用令牌色) */
export function PriceChart() {
  const pts = [699, 699, 705, 712, 709, 719, 729, 768, 779, 775, 789, 799, 759, 749, 789, 805, 812, 819, 829, 829];
  const w = 640;
  const h = 220;
  const pad = { l: 44, r: 16, t: 16, b: 28 };
  const lo = 680;
  const hi = 840;
  const x = (i: number) => pad.l + (i / (pts.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (h - pad.t - pad.b);
  const d = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <figure className="my-6 flex flex-col gap-2">
      <div className="overflow-hidden rounded-xl border bg-card p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full" role="img" aria-label="32GB DDR5 6000 套条 10 月初到 12 月 20 日的日均成交价, 从 699 元涨到 829 元">
          {[700, 740, 780, 820].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} style={{ stroke: "var(--border)" }} strokeWidth={1} />
              <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} style={{ fill: "var(--muted-foreground)" }}>
                {v}
              </text>
            </g>
          ))}
          {["10/1", "10/20", "11/11", "12/1", "12/20"].map((t, i) => (
            <text key={t} x={pad.l + (i / 4) * (w - pad.l - pad.r)} y={h - 8} textAnchor="middle" fontSize={11} style={{ fill: "var(--muted-foreground)" }}>
              {t}
            </text>
          ))}
          <path d={d} fill="none" strokeWidth={2} strokeLinejoin="round" style={{ stroke: "var(--foreground)" }} />
          <circle cx={x(pts.length - 1)} cy={y(pts[pts.length - 1])} r={3.5} style={{ fill: "var(--foreground)" }} />
        </svg>
      </div>
      <figcaption className="text-xs text-muted-foreground">图: 32GB (16GB×2) DDR5 6000 C30 京东日均成交价, 单位元</figcaption>
    </figure>
  );
}

/** 题图: 一根内存条的线稿 (令牌色) */
export function Hero() {
  return (
    <svg viewBox="0 0 680 300" className="block h-auto w-full" role="img" aria-label="一根 DDR5 内存条">
      <rect width="680" height="300" style={{ fill: "var(--muted)" }} />
      <g transform="translate(90 92)">
        <rect width="500" height="116" rx="6" style={{ fill: "var(--card)", stroke: "var(--border)" }} strokeWidth={1} />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={22 + i * 58} y={18} width={46} height={52} rx={3} style={{ fill: "var(--foreground)", opacity: 0.82 }} />
        ))}
        {Array.from({ length: 48 }, (_, i) => (
          <rect key={i} x={14 + i * 9.9 + (i >= 24 ? 6 : 0)} y={92} width={6} height={20} rx={1} style={{ fill: "var(--muted-foreground)", opacity: 0.5 }} />
        ))}
        <rect x={238} y={92} width={10} height={24} style={{ fill: "var(--muted)" }} />
      </g>
    </svg>
  );
}

/** 文章正文: 两段 Markdown 中间夹一张图 */
export function ArticleBody() {
  return (
    <>
      <Markdown size="base" components={articleComponents} className="[&_p]:leading-[1.85]">
        {PART_1}
      </Markdown>
      <PriceChart />
      <Markdown size="base" components={articleComponents} className="[&_p]:leading-[1.85]">
        {PART_2}
      </Markdown>
    </>
  );
}

export function ArticleByline({ action }: { action?: React.ReactNode }) {
  return (
    <Byline
      avatar={
        <Avatar>
          <AvatarFallback className="bg-foreground text-xs font-medium text-background">价</AvatarFallback>
        </Avatar>
      }
      name="价格观察"
      meta={ARTICLE_META}
      action={action}
    />
  );
}

export const NEXT = {
  title: "年底装机三套配置: 5000, 8000, 12000 元各怎么配",
  summary: "按这周的价格把三套配置重新算了一遍: CPU, 显卡, 内存和电源各选哪款, 哪些钱可以省, 哪些不能省, 以及什么时候下单最划算.",
  meta: ["价格观察", "昨天", "10 分钟读完"],
};

/** 接着读的缩略图: 三块色阶, 令牌色 */
export function NextThumb() {
  return (
    <svg viewBox="0 0 120 90" className="block aspect-[4/3] size-full" aria-hidden>
      <rect width="120" height="90" style={{ fill: "var(--muted)" }} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={16 + i * 32} y={62 - i * 16} width={24} height={14 + i * 16} rx={2} style={{ fill: "var(--foreground)", opacity: 0.35 + i * 0.25 }} />
      ))}
    </svg>
  );
}

/** 字数 (中文字符), 给演示和自检用 */
export const ARTICLE_CHARS = (PART_1 + PART_2).replace(/[^\u4e00-\u9fff]/g, "").length;
