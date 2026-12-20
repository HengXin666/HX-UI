import * as React from "react";
import { GripVerticalIcon, RotateCcwIcon } from "lucide-react";
import { Masonry } from "@/components/ui/masonry";
import { columnCount } from "@/components/ui/masonry-model";
import { Button } from "@/components/ui/button";
import { CoverCard } from "@/components/ui/cover-card";
import ddr5 from "./cover-card.ddr5.jpg";
import itx from "./cover-card.itx.jpg";
import desk from "./cover-card.desk.jpg";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";

/**
 * 三个场景:
 * feed   信息流封面墙: 随机高度的卡, 滚到底 (或点按钮) 追加一页, 每张卡标着序号, 已有的卡不换列不跳
 * resize 拖右边的把手改容器宽度: 跨断点时列数变化并整体重排, 不跨断点只变列宽
 * late   图片晚到: 每张封面过一会儿才 "加载完", 只有本列后面的卡下移, 别的列不动
 */
const FRAME = "relative flex h-[36rem] w-full flex-col overflow-hidden rounded-xl border bg-background";
const BAR = "flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground";
const COLUMNS = { 0: 2, 600: 3, 900: 4 };
const IMAGES = [ddr5, itx, desk];
const BIG = [["+19%", "DDR5 · 30 天"], ["¥1,899", "4060 Ti 到手价"], ["3-2-1", "备份法则"], ["27\"", "2K 还是 4K"], ["8 TB", "NAS 入门盘"]];

function rand(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const TITLES = [
  "DDR5 一个月涨了 19%, 现在装机该怎么买",
  "4060 Ti 降到两千出头, 值不值",
  "一台 ITX 小主机的散热笔记",
  "机械键盘轴体怎么选: 线性, 段落, 静音",
  "显示器 27 寸 2K 还是 4K",
  "NAS 入门: 先想清楚备份, 再买盘",
  "旧笔记本换固态, 半小时搞定",
  "电源别省: 额定功率与转换效率",
  "家里网络卡? 先查路由器位置",
  "无线耳机的延迟到底差多少",
  "国产 SSD 主控横评",
  "装机清单: 五千元的均衡配置",
];
const SOURCES = ["什么值得买", "少数派", "IT 之家", "知乎", "B 站专栏"];
const RATIOS = [4 / 5, 1, 4 / 3, 16 / 9, 3 / 4, 5 / 4, 3 / 2];

export interface Post {
  id: number;
  title: string;
  source: string;
  ratio: number;
  /** 晚到演示: 图片在 delay ms 后 "加载完" */
  delay: number;
}

export function makePage(page: number, size: number): Post[] {
  return Array.from({ length: size }, (_, i) => {
    const id = page * size + i;
    const r = rand(id * 7 + 3);
    return {
      id,
      title: TITLES[Math.floor(r() * TITLES.length)],
      source: SOURCES[Math.floor(r() * SOURCES.length)],
      ratio: RATIOS[Math.floor(r() * RATIOS.length)],
      delay: 500 + Math.floor(r() * 2600),
    };
  });
}

/** 封面墙里的一张卡: 约一半是图片封面, 其余是大字封面; meta 末尾标序号, 方便看追加后旧卡没动 */
function PostCard({ post, cover }: { post: Post; cover?: React.ReactNode }) {
  const r = rand(post.id * 13 + 1);
  const img = r() < 0.5;
  const big = BIG[Math.floor(r() * BIG.length)];
  return (
    <CoverCard
      cover={
        cover ??
        (img ? (
          <img src={IMAGES[post.id % IMAGES.length]} alt="" loading="lazy" decoding="async" />
        ) : (
          <div className="flex size-full flex-col justify-end gap-1 p-3">
            <span className="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">{big[0]}</span>
            <span className="text-xs text-muted-foreground">{big[1]}</span>
          </div>
        ))
      }
      aspect={cover ? undefined : post.ratio}
      title={post.title}
      meta={[post.source, `#${post.id + 1}`]}
      href={`#post-${post.id}`}
      onClick={(e) => e.preventDefault()}
    />
  );
}

/** 模拟分页接口: 每页 delay ms 后到 */
function usePages(pageSize: number, max = 8) {
  const [items, setItems] = React.useState<Post[]>(() => makePage(0, pageSize));
  const [loading, setLoading] = React.useState(false);
  const timer = React.useRef(0);
  const pages = Math.ceil(items.length / pageSize);
  const done = pages >= max;
  const loadMore = React.useCallback(() => {
    if (loading || done) return;
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setItems((list) => [...list, ...makePage(Math.ceil(list.length / pageSize), pageSize)]);
      setLoading(false);
    }, 700);
  }, [loading, done, pageSize]);
  const reset = () => {
    window.clearTimeout(timer.current);
    setLoading(false);
    setItems(makePage(0, pageSize));
  };
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  React.useEffect(reset, [pageSize]); // eslint-disable-line react-hooks/exhaustive-deps
  return { items, loading, loadMore, reset, pages, done };
}

function Feed({ gap, pageSize, endThreshold, auto }: { gap: number; pageSize: number; endThreshold: number; auto: boolean }) {
  const { items, loading, loadMore, reset, pages, done } = usePages(pageSize);
  return (
    <div className={FRAME}>
      <div className={BAR}>
        <span className="tabular-nums">{items.length} 条 · 第 {pages} 页{done ? " · 到底了" : ""}</span>
        <span className="flex-1" />
        <Button size="sm" variant="outline" onClick={reset}><RotateCcwIcon />重来</Button>
        <Button size="sm" onClick={loadMore} disabled={loading || done}>追加一页</Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <Masonry
          aria-label="推荐"
          items={items}
          getKey={(p) => p.id}
          columns={COLUMNS}
          gap={gap}
          endThreshold={endThreshold}
          onEndReached={auto ? loadMore : undefined}
          loading={loading}
          renderItem={(p) => <PostCard post={p} />}
          renderSkeleton={(i) => <CoverCard.Skeleton aspect={RATIOS[i % RATIOS.length]} titleLines={1} />}
        />
        {done ? <p className="py-6 text-center text-xs text-muted-foreground">没有更多了</p> : null}
      </div>
    </div>
  );
}

function Resize({ gap }: { gap: number }) {
  const [width, setWidth] = React.useState(760);
  const items = React.useMemo(() => makePage(0, 18), []);
  const drag = React.useRef<{ x: number; w: number } | null>(null);
  const cols = columnCount(width - 26, COLUMNS); // 1px 虚线边 + 12px 内边距, 各两侧
  const nudge = (d: number) => setWidth((w) => Math.min(1200, Math.max(320, w + d)));
  return (
    <div className={cn(FRAME, "bg-muted/40")}>
      <div className={BAR}>
        <span className="tabular-nums">容器 {width}px · {cols} 列</span>
        <span>断点 (容器宽度): 0 → 2 列, 600 → 3 列, 900 → 4 列</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        <div className="relative rounded-lg border border-dashed bg-background" style={{ width }}>
          <div className="p-3">
            <Masonry aria-label="商品墙" items={items} getKey={(p) => p.id} columns={COLUMNS} gap={gap} renderItem={(p) => <PostCard post={p} />} />
          </div>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="拖动改变容器宽度"
            aria-valuenow={width}
            aria-valuemin={320}
            aria-valuemax={1200}
            tabIndex={0}
            className="absolute inset-y-0 -right-3 flex w-6 cursor-ew-resize touch-none justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, w: width };
            }}
            onPointerMove={(e) => {
              if (drag.current) setWidth(Math.min(1200, Math.max(320, Math.round(drag.current.w + e.clientX - drag.current.x))));
            }}
            onPointerUp={() => (drag.current = null)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") nudge(e.shiftKey ? -100 : -20);
              else if (e.key === "ArrowRight") nudge(e.shiftKey ? 100 : 20);
              else return;
              e.preventDefault();
            }}
          >
            <span data-grip className="sticky top-48 mt-48 flex h-10 w-4 items-center justify-center rounded border bg-background shadow-sm"><GripVerticalIcon className="size-3.5" /></span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 图片 delay 后才 "到": 之前是一行占位文字, 到了按图片原始比例撑开 (CoverCard 不给 aspect) */
function LateCover({ post }: { post: Post }) {
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => {
    const t = window.setTimeout(() => setLoaded(true), post.delay);
    return () => window.clearTimeout(t);
  }, [post.delay]);
  return loaded ? (
    <img src={IMAGES[post.id % IMAGES.length]} alt="" decoding="async" />
  ) : (
    <div className="flex h-9 items-center px-3 text-xs text-muted-foreground">图片加载中 · {(post.delay / 1000).toFixed(1)}s</div>
  );
}

function Late({ gap }: { gap: number }) {
  const [run, setRun] = React.useState(0);
  const items = React.useMemo(() => makePage(1, 15), []);
  return (
    <div className={FRAME}>
      <div className={BAR}>
        <span>每张图在不同时间到; 到了只推本列后面的卡</span>
        <span className="flex-1" />
        <Button size="sm" variant="outline" onClick={() => setRun((r) => r + 1)}><RotateCcwIcon />重放</Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <Masonry
          key={run}
          aria-label="图库"
          items={items}
          getKey={(p) => p.id}
          columns={COLUMNS}
          gap={gap}
          renderItem={(p) => <PostCard post={p} cover={<LateCover post={p} />} />}
        />
      </div>
    </div>
  );
}

export default function MasonryDemo({ values }: DemoProps) {
  const gap = Number(values.gap);
  if (values.example === "resize") return <Resize gap={gap} />;
  if (values.example === "late") return <Late gap={gap} />;
  return <Feed gap={gap} pageSize={Number(values.pageSize)} endThreshold={Number(values.endThreshold)} auto={Boolean(values.auto)} />;
}
