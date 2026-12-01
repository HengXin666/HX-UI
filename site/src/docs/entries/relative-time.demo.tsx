import { RelativeTime } from "@/components/ui/relative-time";
import type { DemoProps } from "../types";

const NOW = Date.now();
const ROWS: [string, number][] = [
  ["fix(wiki): 相对链接跳到对应页面", NOW - 42_000],
  ["feat(console): 提交详情的逐文件 diff", NOW - 37 * 60_000],
  ["docs: 补充路由表", NOW - 5 * 3600_000],
  ["chore(release): 2.16.0", NOW - 3 * 86400_000],
];

/** 真实场景: 提交列表右侧的时间列, 悬停看绝对时间 */
export default function RelativeTimeDemo({ values }: DemoProps) {
  return (
    <div className="w-full max-w-md divide-y rounded-xl border bg-card text-sm shadow-soft">
      {ROWS.map(([title, t]) => (
        <div key={title} className="flex items-center gap-3 px-4 py-2.5">
          <span className="truncate">{title}</span>
          <RelativeTime date={t} short={!!values.short} className="ml-auto text-xs text-muted-foreground" />
        </div>
      ))}
    </div>
  );
}
