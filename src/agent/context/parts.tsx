"use client";
/** 上下文页共用的小件: 类别色, 卡片, 色块, 三列图例, 分段切换, 堆叠条 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { CONTEXT_CATEGORIES, CONTEXT_LABEL, type ContextCategory } from "../model/context";
import { formatTokens } from "../parts/format";

/** 每类的颜色 (CSS 值, 条与 SVG 共用): 固定开销用中性灰, 对话部分用图表色 */
export const CAT_COLOR: Record<ContextCategory, string> = {
  system: "color-mix(in oklab, var(--foreground) 55%, transparent)",
  tools: "color-mix(in oklab, var(--foreground) 25%, transparent)",
  injected: "var(--chart-3)",
  history: "var(--chart-4)",
  user: "var(--chart-5)",
  assistant: "var(--chart-1)",
  results: "var(--chart-2)",
};

export const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export const exact = (n: number) => n.toLocaleString("zh-CN");
export const pct = (n: number, of: number) => (of > 0 ? (n / of) * 100 : 0);
export const pctText = (n: number, of: number) => {
  const v = pct(n, of);
  if (v === 0) return "0%";
  return v > 0 && v < 1 ? "<1%" : `${v.toFixed(v < 10 ? 1 : 0)}%`;
};
export const signedTokens = (n: number) => `${n > 0 ? "+" : "−"}${formatTokens(Math.abs(n))}`;

/** 短耗时: 0.4s / 12s / 3m05s / 1h02m */
export function shortDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0";
  if (ms < 1000) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}m`;
}

/** 卡片: 卡头图标 + 标题, 右侧小字; 正文 13px, 数字等宽 */
export function Card({ icon, title, right, children, className, bodyClassName }: { icon: React.ReactNode; title: string; right?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section aria-label={title} className={cn("@container/card flex min-w-0 flex-col rounded-xl border bg-card text-[13px] text-card-foreground", className)}>
      <header className="mx-3 flex min-h-10 min-w-0 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b py-2">
        <span className="flex min-w-0 items-center gap-1.5 font-medium [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
          {icon}
          <span className="truncate">{title}</span>
        </span>
        {right && <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5 text-xs text-muted-foreground tabular">{right}</span>}
      </header>
      <div className={cn("min-h-0 p-3 tabular", bodyClassName)}>{children}</div>
    </section>
  );
}

export const Swatch = ({ color, className }: { color: string; className?: string }) => <span aria-hidden className={cn("size-2.5 shrink-0 rounded-[3px]", className)} style={{ backgroundColor: color }} />;

/** 共享的悬停类别 (构成条, 图例, 趋势柱, 浏览器一起点亮) */
export interface HoverProps {
  hover?: ContextCategory | null;
  onHover?: (c: ContextCategory | null) => void;
}

export const dimmed = (hover: string | null | undefined, key: string) => hover != null && hover !== key;

/** 三列图例: 类别, ≈tokens, 占比 */
export function CategoryLegend({ byCategory, total, hover, onHover, className }: HoverProps & { byCategory: Record<ContextCategory, number>; total: number; className?: string }) {
  const cats = CONTEXT_CATEGORIES.filter((c) => byCategory[c] > 0);
  return (
    <ul className={cn("grid grid-cols-1 gap-x-5 gap-y-1.5 @md/card:grid-cols-2 @2xl/card:grid-cols-3", className)}>
      {cats.map((c) => (
        <li
          key={c}
          onMouseEnter={() => onHover?.(c)}
          onMouseLeave={() => onHover?.(null)}
          className={cn("grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_2.75rem] items-center gap-x-2 transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, c) && "opacity-40")}
        >
          <Swatch color={CAT_COLOR[c]} />
          <span className="truncate font-medium">{CONTEXT_LABEL[c]}</span>
          <span className="text-right">≈{formatTokens(byCategory[c])}</span>
          <span className="text-right text-muted-foreground">{pctText(byCategory[c], total)}</span>
        </li>
      ))}
    </ul>
  );
}

/** 分段切换 (步 / 轮, 总量 / 增量) */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <span role="radiogroup" aria-label={label} className="inline-flex items-center rounded-md border bg-muted/50 p-0.5">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn("h-6 rounded-[5px] px-2 text-xs transition-colors duration-150 motion-reduce:transition-none", value === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
        >
          {text}
        </button>
      ))}
    </span>
  );
}

/** 输出预留与剩余空间的斜纹 */
export const HATCH = "repeating-linear-gradient(135deg, color-mix(in oklab, var(--chart-3) 35%, transparent) 0 2px, transparent 2px 7px)";

/**
 * 水平堆叠条: 每类一段, 宽度按 scale (给窗口就按窗口缩放, 余下是灰轨); reserved 画在末尾斜纹
 */
export function StackedBar({ byCategory, scale, reserved, height = 12, hover, onHover, className }: HoverProps & { byCategory: Record<ContextCategory, number>; scale: number; reserved?: number; height?: number; className?: string }) {
  if (scale <= 0) return null;
  return (
    <div aria-hidden className={cn("relative flex w-full overflow-hidden rounded-full bg-muted", className)} style={{ height }} onMouseLeave={() => onHover?.(null)}>
      {CONTEXT_CATEGORIES.map((c) =>
        byCategory[c] > 0 ? (
          <span
            key={c}
            data-cat={c}
            onMouseEnter={() => onHover?.(c)}
            className={cn("h-full shrink-0 transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, c) && "opacity-30")}
            style={{ width: `${pct(byCategory[c], scale)}%`, backgroundColor: CAT_COLOR[c] }}
          />
        ) : null,
      )}
      {reserved ? <span className="absolute inset-y-0 right-0" style={{ width: `${pct(reserved, scale)}%`, backgroundImage: HATCH }} /> : null}
    </div>
  );
}
