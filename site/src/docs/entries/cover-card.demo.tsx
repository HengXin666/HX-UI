import * as React from "react";
import { CoverCard } from "@/components/ui/cover-card";
import { Masonry } from "@/components/ui/masonry";
import { Button } from "@/components/ui/button";
import type { DemoProps } from "../types";
import ddr5 from "./cover-card.ddr5.jpg";
import itx from "./cover-card.itx.jpg";
import desk from "./cover-card.desk.jpg";

/**
 * 封面墙首屏: 图片封面, 无图大字封面 (文字封面组件另有一路在做, 这里是一个普通 div), 带 overlay 的, compact 的, 都放进 Masonry.
 * 卡片点开时弹 toast 代替跳转. 底部按钮切换 loading, 看 CoverCard.Skeleton 占位.
 */
type Feed = {
  id: string;
  title: string;
  meta: string[];
  overlay?: string;
  aspect?: number;
  img?: string;
  /** 无图大字封面 */
  big?: { value: string; label: string };
  compact?: boolean;
};

const FEED: Feed[] = [
  { id: "ddr5", img: ddr5, aspect: 4 / 3, overlay: "文章 · 8 分钟", title: "DDR5 一个月涨了 19%, 现在装机该怎么买", meta: ["什么值得买", "2 小时前", "2.3 万阅读"] },
  { id: "ssd", big: { value: "+19%", label: "DDR5 16G×2 · 30 天" }, aspect: 4 / 3, title: "内存涨价潮: 从颗粒减产到渠道囤货, 一张表看懂这轮行情", meta: ["价格观察", "今天 09:12", "1.1 万阅读"] },
  { id: "itx", img: itx, aspect: 3 / 4, overlay: "视频 · 12:40", title: "一台 ITX 小主机的散热笔记: 风道, 硅脂和那 3 度", meta: ["B 站专栏", "昨天", "8.6 万播放"] },
  { id: "news", compact: true, big: { value: "¥1,899", label: "4060 Ti 8G 到手价" }, aspect: 1, title: "4060 Ti 降到两千出头, 值不值", meta: ["IT 之家", "3 小时前", "4,210 阅读"] },
  { id: "desk", img: desk, aspect: 1, title: "机械键盘轴体怎么选: 线性, 段落, 静音, 一篇讲清楚各自适合谁, 以及那些被营销放大的差别", meta: ["少数派", "5 月 12 日", "3.4 万阅读"] },
  { id: "nas", big: { value: "3-2-1", label: "备份法则" }, aspect: 16 / 9, overlay: "文章 · 15 分钟", title: "NAS 入门: 先想清楚备份, 再买盘", meta: ["知乎专栏 · 存储与备份实践", "6 天前", "12 万阅读"] },
];

function BigType({ value, label, compact }: { value: string; label: string; compact?: boolean }) {
  return (
    <div className="flex size-full flex-col justify-end gap-1 p-4">
      <span className={compact ? "text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums" : "text-5xl leading-none font-semibold tracking-tight text-foreground tabular-nums"}>{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export default function CoverCardDemo({ values, onEvent }: DemoProps) {
  const mode = String(values.size);
  const lines = Number(values.titleLines);
  const [loading, setLoading] = React.useState(false);
  const open = (f: Feed) => (e: React.MouseEvent) => {
    e.preventDefault();
    onEvent?.(`打开: ${f.title}`);
  };
  return (
    <div className="flex h-[36rem] w-full flex-col overflow-hidden rounded-xl border bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <Masonry
          aria-label="推荐"
          items={FEED}
          getKey={(f) => f.id}
          columns={{ 0: 2, 720: Number(values.columns) }}
          gap={12}
          loading={loading}
          renderSkeleton={() => <CoverCard.Skeleton size={mode === "compact" ? "compact" : "default"} titleLines={lines} />}
          renderItem={(f) => {
            const compact = mode === "compact" || (mode === "mixed" && f.compact);
            return (
              <CoverCard
                cover={f.img ? <img src={f.img} alt="" loading="lazy" decoding="async" /> : f.big ? <BigType {...f.big} compact={compact} /> : null}
                aspect={f.aspect}
                overlay={values.overlay ? f.overlay : undefined}
                title={f.title}
                titleLines={lines}
                meta={f.meta}
                size={compact ? "compact" : "default"}
                {...(values.as === "link" ? { href: `#cover-${f.id}`, onClick: open(f) } : { onClick: open(f) })}
              />
            );
          }}
        />
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
        <span>Tab 到卡片看焦点环, Enter 打开</span>
        <span className="flex-1" />
        <Button size="sm" variant="outline" onClick={() => setLoading((l) => !l)}>{loading ? "停止加载" : "加载下一页 (占位)"}</Button>
      </div>
    </div>
  );
}
