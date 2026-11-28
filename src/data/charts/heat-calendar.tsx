"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { cn } from "@/lib/utils";

interface HeatCalendarProps {
  /** key 为 YYYY-MM-DD */
  values: Record<string, number>;
  /** 结束日 (含), 默认今天 */
  end?: Date;
  /** 显示多少周, 默认 26 */
  weeks?: number;
  color?: string;
  /** 色阶档数 */
  levels?: number;
  unit?: string;
  label?: string;
  /** 格子铺满容器宽度 (正方形随宽度放大), 不再固定 12px; 宽卡片里用它, 不留空白 */
  fit?: boolean;
  className?: string;
}

const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const WEEK = ["一", "", "三", "", "五", "", "日"];

/** 热力日历: 每天一个格子, 颜色深浅 = 数值 (提交, 订单, 活跃). 周一起, 中文月份. 悬停或聚焦格子读数. 格子按日期做键: 往后推一天时新格子长出来, 跨周时整片左移, 数值变化时颜色过渡. */
export function HeatCalendar({ values, end = new Date(), weeks = 26, color = "var(--chart-1)", levels = 4, unit = "", label = "每日热力", fit = false, className }: HeatCalendarProps) {
  const reduced = useReducedMotion();
  // 首次出现按周从右往左依次铺开; 之后新加的日子不再排队, 立即长出来
  const mounted = useRef(false);
  useEffect(() => { const id = setTimeout(() => { mounted.current = true; }, 50); return () => clearTimeout(id); }, []);
  const [hover, setHover] = useState<{ d: string; v: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState<"none" | "start" | "end" | "both">("none");
  const syncFade = () => {
    const el = scroller.current; if (!el) return;
    const s = el.scrollLeft > 2, e = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setFade(s && e ? "both" : s ? "start" : e ? "end" : "none");
  };
  const { cols, max, months } = useMemo(() => {
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const dow = (last.getDay() + 6) % 7; // 周一 = 0
    const start = new Date(last); start.setDate(last.getDate() - dow - (weeks - 1) * 7);
    const cols: { d: string; v: number; future: boolean }[][] = [];
    const months: { col: number; text: string }[] = [];
    let mx = 0;
    for (let w = 0; w < weeks; w++) {
      const col = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(start); d.setDate(start.getDate() + w * 7 + i);
        const k = fmt(d); const v = values[k] ?? 0; mx = Math.max(mx, v);
        if (d.getDate() === 1 || (w === 0 && i === 0)) {
          const prev = months[months.length - 1];
          if (prev && w - prev.col < 3) months.pop(); // 起始周离下个月太近, 让位给完整的月
          months.push({ col: w, text: `${d.getMonth() + 1}月` });
        }
        col.push({ d: k, v, future: d > last });
      }
      cols.push(col);
    }
    return { cols, max: mx, months };
  }, [values, end, weeks]);
  // 放不下时默认停在最新一周 (最右), 周数或容器宽度变化时重新对齐
  useLayoutEffect(() => {
    const el = scroller.current; if (!el) return;
    const toEnd = () => { el.scrollLeft = el.scrollWidth; syncFade(); };
    toEnd();
    const ro = new ResizeObserver(toEnd); ro.observe(el);
    return () => ro.disconnect();
  }, [weeks, end]); // eslint-disable-line react-hooks/exhaustive-deps
  const level = (v: number) => (v <= 0 || !max ? 0 : Math.min(levels, Math.ceil((v / max) * levels)));
  const total = Object.values(values).reduce((s, v) => s + v, 0);
  return (
    <figure className={cn("w-full", className)}>
      <div ref={scroller} onScroll={syncFade} data-fade={fade} className="scrollbar-thin scroll-fade-x overflow-x-auto overscroll-x-contain rounded-md pb-2 outline-none focus-visible:ring-2 focus-visible:ring-ring" tabIndex={0} role="group" aria-label={`${label}，可左右滚动，默认显示最近几周`}>
        <div role="img" aria-label={`${label}，近 ${weeks} 周共 ${total.toLocaleString("zh-CN")}${unit}，最高单日 ${max.toLocaleString("zh-CN")}${unit}`} className={cn(fit ? "grid w-full gap-[3px]" : "inline-grid gap-1")} style={{ gridTemplateColumns: fit ? `auto repeat(${weeks}, minmax(0, 1fr))` : `auto repeat(${weeks}, 12px)` }}>
          <span />
          {cols.map((_, w) => <span key={w} className="h-4 text-[10px] whitespace-nowrap text-muted-foreground">{months.find((x) => x.col === w)?.text ?? ""}</span>)}
          {WEEK.map((wd, i) => (
            <div key={i} className="contents">
              <span className={cn("pr-1.5 text-[10px] text-muted-foreground", fit ? "self-center" : "leading-3")}>{wd}</span>
              {cols.map((col, w) => {
                const c = col[i]; const l = level(c.v);
                // 按日期做键: 结束日往后推, 整周左移时格子带着颜色滑过去, 而不是原地换色
                return (
                  <m.span key={c.d} data-d={c.d} layout={reduced ? false : "position"} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className={cn("relative", fit ? "aspect-square w-full" : "size-3")}>
                    <AnimatePresence>
                      {!c.future && (
                        <m.span title={`${c.d} ${c.v}${unit}`}
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                          transition={{ duration: 0.2, delay: reduced || mounted.current ? 0 : (weeks - 1 - w) * 0.012 }}
                          onPointerEnter={() => setHover(c)} onPointerLeave={() => setHover(null)}
                          className={cn("absolute inset-0 ring-foreground/40 transition-[box-shadow,background-color] duration-200 hover:ring-1", fit ? "rounded-[22%]" : "rounded-[3px]")}
                          style={{ background: l ? `color-mix(in oklch, ${color} ${25 + (l / levels) * 75}%, transparent)` : "var(--muted)" }} />
                      )}
                    </AnimatePresence>
                  </m.span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite" className="tabular-nums">{hover ? `${hover.d} · ${hover.v.toLocaleString("zh-CN")}${unit}` : `${label}：近 ${weeks} 周共 ${total.toLocaleString("zh-CN")}${unit}`}</span>
        <span className="flex items-center gap-1" aria-hidden>
          少
          {Array.from({ length: levels + 1 }, (_, l) => (
            <span key={l} className="size-3 rounded-[3px]" style={{ background: l ? `color-mix(in oklch, ${color} ${25 + (l / levels) * 75}%, transparent)` : "var(--muted)" }} />
          ))}
          多
        </span>
      </figcaption>
    </figure>
  );
}
