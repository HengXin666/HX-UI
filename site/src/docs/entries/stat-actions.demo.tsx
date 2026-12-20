import * as React from "react";
import { BookmarkIcon, ChevronUpIcon, MessageSquareIcon, Share2Icon } from "lucide-react";
import { StatActions, formatCount, type StatActionItem } from "@/components/ui/stat-actions";
import { Separator } from "@/components/ui/separator";
import type { DemoProps } from "../types";

/** 一篇文章的互动状态; 乐观更新在调用方: 点了先改数字和按下态 */
function useStats(init: { votes: number; talk: number; saves: number; voted?: boolean }) {
  const [voted, setVoted] = React.useState(init.voted ?? false);
  const [saved, setSaved] = React.useState(false);
  const [shared, setShared] = React.useState(0);
  const items: StatActionItem[] = [
    { key: "up", icon: <ChevronUpIcon />, label: "赞同", count: init.votes + (voted ? 1 : 0), pressed: voted, onPressedChange: setVoted },
    { key: "talk", icon: <MessageSquareIcon />, label: "群里", count: init.talk, unit: "条", href: "#talk" },
    { key: "save", icon: <BookmarkIcon />, label: "收藏", count: init.saves + (saved ? 1 : 0), pressed: saved, onPressedChange: setSaved },
    { key: "share", icon: <Share2Icon />, label: "分享", onClick: () => setShared((n) => n + 1) },
  ];
  return { items, shared };
}

const SAMPLES = [999, 9999, 12345, 340000000];

export default function StatActionsDemo({ values }: DemoProps) {
  const locale = String(values.locale ?? "zh-CN");
  const hideZero = values.hideZero !== false;
  // 文末: 热门文章, 大数字 (12345 → 1.2 万, 9999 → 1 万)
  const end = useStats({ votes: 12345, talk: 14, saves: 9998 });
  // 右侧竖排: 新文章, 小数字, 点赞同看数字淡入
  const side = useStats({ votes: 6, talk: 14, saves: 4, voted: true });
  // 刚发的: 0 赞
  const fresh = useStats({ votes: 0, talk: 0, saves: 0 });

  return (
    <div className="flex w-full max-w-2xl items-start gap-6">
      <div className="grid min-w-0 flex-1 gap-5">
        <section className="grid gap-2">
          <p className="text-xs text-muted-foreground">文末 · row</p>
          <p className="text-[15px] leading-6 text-foreground">……所以如果这个月非装不可, 16G×2 先上, 等明年二季度价格回落再补到 64G。</p>
          <div className="-ml-2">
            <StatActions items={end.items} locale={locale} hideZero={hideZero} aria-label="文章互动" />
          </div>
          {end.shared ? <p className="text-xs text-muted-foreground" aria-live="polite">已复制链接 ×{end.shared}</p> : null}
        </section>
        <Separator />
        <section className="grid gap-2">
          <p className="text-xs text-muted-foreground">刚发布 · 0 不显示数字</p>
          <div className="-ml-2">
            <StatActions items={fresh.items} locale={locale} hideZero={hideZero} aria-label="文章互动" />
          </div>
        </section>
        <Separator />
        <section className="grid gap-1.5">
          <p className="text-xs text-muted-foreground">formatCount{locale !== "zh-CN" ? ` · ${locale}` : ""}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
            {SAMPLES.map((n) => (
              <li key={n}>
                <span className="text-muted-foreground">{n.toLocaleString("en-US")} → </span>
                <span className="text-foreground">{formatCount(n, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <aside className="grid justify-items-center gap-2 rounded-xl border bg-card px-1 py-2">
        <StatActions layout="rail" items={side.items} locale={locale} hideZero={hideZero} aria-label="文章互动 (竖排)" />
      </aside>
    </div>
  );
}
