"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sparkline } from "./sparkline";
import { arcGeometry, defaultRatio, type YDomain } from "./helpers";

/**
 * 卡片封面: 没有图片的条目 (价格走势, 额度用量, 纯文字快讯) 用大字 + 图形当封面, 放进卡片的 cover 插槽,
 * 比例与图片封面一致. 封面只是装饰: 根元素 aria-hidden, 不可聚焦, 没有提示框;
 * 数值与说明请用 trendCoverAriaLabel / gaugeCoverAriaLabel / textCoverAriaLabel 生成一句话交给卡片.
 * 图形直接画终态 (没有入场动画), 封面墙里几十张一起出现也不闹.
 *
 * 主题变量: --hx-cover-bg (底), --hx-cover-accent (走势线, 仪表弧), --hx-cover-track (仪表底轨).
 * 字号按容器宽度 (container query 单位) 缩放, 卡片宽窄都成比例.
 */

const BG = "var(--hx-cover-bg, var(--muted))";
const ACCENT = "var(--hx-cover-accent, var(--brand))";
const TRACK = "var(--hx-cover-track, var(--border))";
const PAD = "clamp(10px, 6cqw, 20px)";

interface CoverBase {
  /** 宽高比, 默认 4 / 3 (与图片封面一致) */
  aspect?: number;
  className?: string;
  style?: CSSProperties;
}

function Shell({ aspect = 4 / 3, className, style, children, kind }: CoverBase & { children: ReactNode; kind: string }) {
  return (
    <div
      aria-hidden
      data-hx-cover={kind}
      className={cn("relative w-full select-none overflow-hidden text-foreground [container-type:inline-size]", className)}
      style={{ aspectRatio: String(aspect), background: BG, ...style }}
    >
      {children}
    </div>
  );
}

export interface TrendCoverProps extends CoverBase {
  /** 大字 (已格式化), 如 "¥1,069" */
  value: ReactNode;
  /** 一行说明, 最多两行 */
  caption?: ReactNode;
  /** 行数据; 为空时只显示大字与说明 */
  data?: readonly object[];
  /** x 字段. 封面不画轴, 按 data 的顺序画; 写上它是为了和 AreaTrend 吃同一份 rows */
  x?: string;
  /** y 字段 */
  y: string;
  /** y 范围, 默认 "auto" (下限按数据取整齐的值, 小幅涨跌也看得出); 计数, 占比传 [0, "auto"] */
  domain?: YDomain;
}

/** 走势封面: 大字价格 + 一行说明 + 底部面积走势 (无轴, 无提示). */
export function TrendCover({ value, caption, data = [], x, y, domain = "auto", ...base }: TrendCoverProps) {
  void x; // 数据已按 x 排好序; 留着这个字段让 TrendCover 与 AreaTrend 吃同一份 rows
  const values = data.map((r) => Number((r as Record<string, unknown>)[y])).filter(Number.isFinite);
  return (
    <Shell kind="trend" {...base}>
      <div className="relative z-10 flex flex-col" style={{ padding: PAD, gap: "clamp(2px, 1.5cqw, 6px)" }}>
        <p className="font-semibold leading-none tracking-tight tabular-nums" style={{ fontSize: "clamp(20px, 12cqw, 48px)" }}>{value}</p>
        {caption && <p className="line-clamp-2 text-muted-foreground" style={{ fontSize: "clamp(11px, 4.2cqw, 14px)", lineHeight: 1.35 }}>{caption}</p>}
      </div>
      {values.length > 1 && (
        <div className="absolute inset-x-0 bottom-0 h-[52%]">
          <Sparkline values={values} color={ACCENT} height="100%" domain={domain} animate={false} />
        </div>
      )}
    </Shell>
  );
}

export interface GaugeCoverProps extends CoverBase {
  /** 比例 0..1 (超出会被夹住) */
  value: number;
  /** 指标名, 如 "D1 今日写入" */
  label?: ReactNode;
  /** 明细, 如 "9.2 万 / 10 万" */
  detail?: ReactNode;
  /** 弧中心的大字, 默认百分比 "92%" */
  format?: (v: number) => string;
}

const SWEEP = 240;
const T = 14;
const R = 100 - T / 2 - 2;
const A0 = -SWEEP / 2;
const VB_H = arcGeometry.polar(100, 100, R + T / 2, A0)[1] + 2;
const TRACK_D = arcGeometry.path(100, 100, R, A0, -A0);

/** 仪表封面: 一段弧 + 中心大字 + 指标名与明细. 弧画终态, 与 Gauge 同一套弧线几何. */
export function GaugeCover({ value, label, detail, format = defaultRatio, ...base }: GaugeCoverProps) {
  const v = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <Shell kind="gauge" {...base}>
      <div className="flex h-full flex-col items-center" style={{ padding: PAD, gap: "clamp(4px, 2.5cqw, 10px)" }}>
        <div className="relative flex min-h-0 w-full flex-1 justify-center">
          <svg viewBox={`0 0 200 ${VB_H}`} className="block h-full max-w-[72%] overflow-visible" preserveAspectRatio="xMidYMid meet">
            <path d={TRACK_D} fill="none" stroke={TRACK} strokeWidth={T} strokeLinecap="round" />
            {v > 0 && <path d={arcGeometry.path(100, 100, R, A0, A0 + SWEEP * v)} fill="none" stroke={ACCENT} strokeWidth={T} strokeLinecap="round" />}
          </svg>
          <p className="absolute inset-x-0 top-[56%] -translate-y-1/2 text-center font-semibold leading-none tracking-tight tabular-nums" style={{ fontSize: "clamp(16px, 10cqw, 40px)" }}>
            {format(v)}
          </p>
        </div>
        {(label || detail) && (
          <div className="w-full min-w-0 text-center" style={{ lineHeight: 1.3 }}>
            {label && <p className="truncate font-medium" style={{ fontSize: "clamp(12px, 4.6cqw, 15px)" }}>{label}</p>}
            {detail && <p className="truncate text-muted-foreground tabular-nums" style={{ fontSize: "clamp(11px, 4cqw, 13px)" }}>{detail}</p>}
          </div>
        )}
      </div>
    </Shell>
  );
}

export interface TextCoverProps extends CoverBase {
  /** 大字标题: 按容器宽度自动缩字, 最小 18px, 最多 3 行 (仍放不下时末尾省略) */
  title: string;
  /** 底部小字, 如来源或标签 */
  caption?: ReactNode;
}

const TITLE_MIN = 18;
const TITLE_MAX = 40;

/** 文字封面: 没有图的快讯用大字标题当封面. */
export function TextCover({ title, caption, ...base }: TextCoverProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    // 从按宽度算的字号往下试, 直到不超过 3 行且放得进标题区; 只改 style, 不重渲染
    const fit = () => {
      let px = Math.round(Math.min(TITLE_MAX, Math.max(TITLE_MIN, box.clientWidth * 0.12)));
      const over = () => el.scrollHeight > el.clientHeight + 1 || el.offsetHeight > box.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
      el.style.fontSize = `${px}px`;
      while (px > TITLE_MIN && over()) el.style.fontSize = `${--px}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [title, caption]);
  return (
    <Shell kind="text" {...base}>
      <div className="flex h-full flex-col justify-between" style={{ padding: PAD, gap: "clamp(4px, 2.5cqw, 10px)" }}>
        <div className="min-h-0 flex-1 overflow-hidden">
          <p ref={ref} className="line-clamp-3 font-semibold tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: `clamp(${TITLE_MIN}px, 12cqw, ${TITLE_MAX}px)`, lineHeight: 1.2 }}>
            {title}
          </p>
        </div>
        {caption && <p className="truncate text-muted-foreground" style={{ fontSize: "clamp(11px, 4cqw, 13px)" }}>{caption}</p>}
      </div>
    </Shell>
  );
}
