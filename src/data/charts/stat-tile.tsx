"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface StatTileProps {
  /** 大数字 (已格式化) */
  value: ReactNode;
  label: ReactNode;
  icon?: ReactNode;
  /** 主色: 图标, 迷你柱 */
  color?: string;
  /** 底部迷你柱: 最近若干格的值 (如每天), 最后一格加深 */
  values?: number[];
  /** 数字右边的小字 (如 "+12%", "/ 62.4G") */
  extra?: ReactNode;
  className?: string;
}

/**
 * 统计块: 图标 + 说明, 等宽大数字, 底部一排迷你柱. 卡片墙里放一排, 读数和趋势一眼都有.
 * 柱高按本组最大值归一, 0 值画成 1px 底线, 最后一格 (今天) 不透明, 其余半透明.
 */
export function StatTile({ value, label, icon, color = "var(--chart-1)", values, extra, className }: StatTileProps) {
  const max = Math.max(1, ...(values ?? []));
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-3", className)}>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon && <span className="[&>svg]:size-3.5" style={{ color }}>{icon}</span>}
        <span className="truncate">{label}</span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-xl font-semibold tabular-nums leading-none">{value}</span>
        {extra && <span className="truncate text-xs text-muted-foreground">{extra}</span>}
      </div>
      {values && values.length > 0 && (
        <div className="flex h-6 items-end gap-[2px]" aria-hidden>
          {values.map((v, i) => (
            <span key={i} className="flex-1 origin-bottom rounded-[2px] transition-[height] duration-500"
              style={{ height: v ? `${Math.max(8, (v / max) * 100)}%` : "1px", background: color, opacity: i === values.length - 1 ? 1 : 0.45 }} />
          ))}
        </div>
      )}
    </div>
  );
}
