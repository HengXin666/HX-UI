"use client";

import * as React from "react";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { cn } from "@/lib/utils";
import { complete, createTimeline, grid, press, release, reset, secondsLeft, settlesAt, type HoldTiming } from "./model";
import { paint, resolvePalette, type Palette, type Surface } from "./paint";

export type HoldTone = "destructive" | "brand" | "primary" | "success" | "warning";

type Owned = "children" | "onClick" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onLostPointerCapture" | "onKeyDown" | "onKeyUp" | "onBlur" | "onContextMenu";

export interface HoldButtonProps extends Omit<React.ComponentProps<"button">, Owned> {
  /** 待命时的文案, 如 "长按删除项目" */
  children: React.ReactNode;
  /** 按住期间的文案, 参数是剩余秒数 ("1.5") */
  holdingLabel?: (seconds: string) => React.ReactNode;
  /** 完成后的文案, 前面自动带一个画出来的勾; 不给沿用 children */
  doneLabel?: React.ReactNode;
  /** 完成态是否画勾; 结果未定 (还在请求) 时传 false */
  check?: boolean;
  /** 按满才算数, 毫秒 */
  duration?: number;
  /** 进度条分几段 */
  segments?: number;
  /** 点阵格距 (px); 越小越细密 */
  cell?: number;
  /** 点亮的颜色取哪个令牌; --hx-hold-color 优先 */
  tone?: HoldTone;
  /** 粉白热度与完成闪光的强度, 1 为原作, 0 不闪 */
  intensity?: number;
  /** 松手后倒回用时, 毫秒 */
  rewind?: number;
  /** 完成后停留多久复原 (毫秒); 不给就停在完成态 */
  resetAfter?: number;
  /** 按满时调用 */
  onComplete: () => void;
  onHoldStart?: () => void;
  /** 没按满就松手; 参数是已按的比例 0..1 */
  onCancel?: (progress: number) => void;
}

const SPEED: Omit<HoldTiming, "duration" | "rewind" | "intensity"> = { dither: 90, cool: 260, waveStep: 19, flash: 420, resetStep: 22, resetFade: 150 };
const STILL: Omit<HoldTiming, "duration" | "intensity"> = { dither: 0, cool: 0, rewind: 0, waveStep: 0, flash: 0, resetStep: 0, resetFade: 0 };

type Label = "idle" | "holding" | "done";

/**
 * 长按确认: 按住时分段点阵从左往右填满并倒数, 松手倒回, 按满显示完成.
 * 鼠标, 触屏, 笔与 Space / Enter 都能按住; 颜色只取令牌或 --hx-hold-* 变量; 减弱动效时只留进度本身.
 */
export function HoldButton({
  children, holdingLabel = (s) => <span className="tabular-nums">{s} s</span>, doneLabel, check = true, duration = 1500, segments = 18, cell = 3, tone = "destructive",
  intensity = 1, rewind = 200, resetAfter, onComplete, onHoldStart, onCancel, disabled, className, style, ...rest
}: HoldButtonProps) {
  const reduce = useReducedMotion();
  const timing = React.useMemo<HoldTiming>(() => ({ ...(reduce ? STILL : { ...SPEED, rewind }), duration, intensity }), [reduce, rewind, duration, intensity]);
  const btn = React.useRef<HTMLButtonElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const probe = React.useRef<HTMLSpanElement>(null);
  const tl = React.useRef(createTimeline(segments));
  const surface = React.useRef<Surface>(null);
  const palette = React.useRef<Palette>(null);
  const visible = React.useRef(true);
  const raf = React.useRef(0);
  const timers = React.useRef<number[]>([]);
  const [label, setLabel] = React.useState<Label>("idle");
  const [secs, setSecs] = React.useState("");
  const cb = React.useRef({ onComplete, onHoldStart, onCancel });
  cb.current = { onComplete, onHoldStart, onCancel };

  const draw = React.useCallback((now: number) => {
    if (surface.current && palette.current && visible.current) paint(surface.current, tl.current, now, timing, palette.current);
  }, [timing]);

  // 不用 rAF 给的时间戳: 时间线的起点都取自 performance.now(), 两者在部分环境里不同源
  const frame = React.useCallback(() => {
    raf.current = 0;
    const now = performance.now();
    const t = tl.current;
    draw(now);
    if (t.phase === "holding") setSecs(secondsLeft(t, now, timing.duration));
    if (t.phase === "holding" || now < settlesAt(t, timing)) raf.current = requestAnimationFrame(frame);
    else if (t.phase === "rewinding" || t.phase === "resetting") {
      tl.current = createTimeline(segments);
      draw(now);
    }
  }, [draw, timing, segments]);

  const kick = React.useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(frame);
  }, [frame]);

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const start = () => {
    const t = tl.current;
    if (disabled || t.phase === "holding" || t.phase === "done") return;
    clearTimers();
    if (btn.current && probe.current) palette.current = resolvePalette(probe.current, tone);
    const now = performance.now();
    press(t, now, timing);
    setSecs(secondsLeft(t, now, timing.duration));
    setLabel("holding");
    cb.current.onHoldStart?.();
    later(timing.duration, () => {
      complete(tl.current, performance.now());
      setLabel("done");
      kick();
      cb.current.onComplete();
      if (resetAfter != null) later(resetAfter, () => {
        const at = performance.now();
        reset(tl.current, at, timing);
        later((segments * timing.resetStep + timing.resetFade) * 0.4, () => setLabel("idle"));
        kick();
      });
    });
    kick();
  };

  const stop = () => {
    const t = tl.current;
    if (t.phase !== "holding") return;
    clearTimers();
    const now = performance.now();
    const progress = Math.min(1, (now - t.pressAt) / timing.duration);
    release(t, now, timing);
    setLabel("idle");
    cb.current.onCancel?.(progress);
    kick();
  };

  const api = React.useRef({ stop });
  api.current = { stop };

  // 段数变了重排时间线
  React.useEffect(() => { tl.current = createTimeline(segments); }, [segments]);

  React.useEffect(() => {
    const b = btn.current;
    const c = canvas.current;
    if (!b || !c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const { width, height } = b.getBoundingClientRect();
      // 按压缩放时 rect 变小, 用布局尺寸
      const w = b.offsetWidth || width;
      const h = b.offsetHeight || height;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const radius = parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0;
      surface.current = { ctx, w: c.width, h: c.height, dpr, radius, grid: grid(w, h, cell, segments) };
      if (probe.current) palette.current = resolvePalette(probe.current, tone);
      draw(performance.now());
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    // 主题切换 (html 的 class / data-theme / style) 时重新取色
    const mo = new MutationObserver(fit);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; if (e.isIntersecting) draw(performance.now()); });
    io.observe(b);
    const onHide = () => { if (document.hidden) api.current.stop(); };
    document.addEventListener("visibilitychange", onHide);
    return () => { ro.disconnect(); mo.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onHide); };
  }, [cell, segments, tone, draw]);

  React.useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimers(); }, []);

  const outside = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const isKey = (e: React.KeyboardEvent) => e.key === " " || e.key === "Enter";

  const done = doneLabel ?? children;
  const text = label === "holding" ? holdingLabel(secs) : label === "done" ? done : children;
  return (
    <>
      <button
        type="button"
        {...rest}
        ref={btn}
        disabled={disabled}
        data-slot="hold-button"
        data-phase={label}
        style={label === "holding" && !reduce ? { ...style, transform: `${style?.transform ?? ""} scale(0.985)` } : style}
        className={cn(
          "relative isolate inline-flex h-13 w-full touch-manipulation select-none items-center justify-center overflow-hidden rounded-xl text-sm font-semibold text-foreground shadow-xs outline-none transition-transform duration-150 ease-out [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]",
          "focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[phase=done]:text-[color:var(--hx-hold-on-fg,white)]",
          className,
        )}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }}
        onPointerMove={(e) => { if (outside(e)) stop(); }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onKeyDown={(e) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) start(); } }}
        onKeyUp={(e) => { if (isKey(e)) stop(); }}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--foreground)_7%,transparent),inset_0_1px_0_color-mix(in_oklch,var(--foreground)_5%,transparent)]" />
        <span ref={probe} hidden />
        <LabelSwap id={label} still={reduce}>
          {label === "done" && check && <DrawnCheck still={reduce} />}
          {text}
        </LabelSwap>
      </button>
      {/* 播报放在按钮外, 不进按钮的可访问名称 */}
      <span className="sr-only" aria-live="polite">{label === "done" && typeof done === "string" ? done : ""}</span>
    </>
  );
}

/** 文案换一种时从下方 4px 淡入 */
function LabelSwap({ id, still, children }: { id: Label; still: boolean; children: React.ReactNode }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const first = React.useRef(true);
  React.useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!still) ref.current?.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 140, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  }, [id, still]);
  return <span ref={ref} className="relative inline-flex items-center gap-2 whitespace-nowrap">{children}</span>;
}

function DrawnCheck({ still }: { still: boolean }) {
  const ref = React.useRef<SVGPathElement>(null);
  React.useLayoutEffect(() => {
    if (!still) ref.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 300, delay: 40, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "backwards" });
  }, [still]);
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path ref={ref} d="M3 8.5 6.5 12 13 4.5" pathLength={1} strokeDasharray="1" />
    </svg>
  );
}
