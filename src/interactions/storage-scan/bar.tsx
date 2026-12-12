"use client";

import * as React from "react";
import {
  resolveColors,
  useFrameLoop,
  useThemeVersion,
  type FrameInfo,
} from "@/backgrounds/use-frame-loop";
import { cn } from "@/lib/utils";
import type { StorageSnapshot } from "./model";
import {
  createBarState,
  paintBar,
  type BarLook,
  type BarSegment,
  type RGB,
} from "./paint";

export interface StorageBarProps {
  colors: readonly string[];
  capacity: number;
  /** Live sizes, read once per frame */
  read: () => StorageSnapshot;
  /** Category index being cleaned, -1 for none */
  cleaning: number;
  focus: number;
  /** Lifts every block while a scan or cleanup runs; at rest they settle a little dimmer */
  busy?: boolean;
  still: boolean;
  look: Omit<BarLook, "hot" | "track" | "trackAlpha">;
  glow: number;
  /** Extra canvas around the bar the sparks fly into, px */
  bleed?: number;
  onHover: (index: number) => void;
  onTap: (index: number) => void;
  className?: string;
}

const HOT = "var(--hx-storage-hot, var(--foreground))";
const TRACK = "var(--hx-storage-track, var(--foreground))";

/** The dot-matrix usage bar; segments, heat and sparks are painted, the element only takes pointer input */
export function StorageBar({
  colors,
  capacity,
  read,
  cleaning,
  focus,
  busy = false,
  still,
  look,
  glow,
  bleed = 56,
  onHover,
  onTap,
  className,
}: StorageBarProps) {
  const wrap = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const bloom = React.useRef<HTMLCanvasElement>(null);
  const theme = useThemeVersion();
  const state = React.useRef(createBarState());
  const rgb = React.useRef<{ seg: RGB[]; hot: RGB; track: RGB } | null>(null);
  const dims = React.useRef<number[]>([]);
  const boosts = React.useRef<number[]>([]);
  const lastWidth = React.useRef(0);
  const segs = React.useRef<BarSegment[]>([]);
  const colorKey = colors.join("|");

  React.useEffect(() => {
    const all = resolveColors(wrap.current, [...colors, HOT, TRACK]);
    const track = all.pop()!,
      hot = all.pop()!;
    rgb.current = { seg: all, hot, track };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorKey, theme]);

  const draw = (f: FrameInfo) => {
    const cv = canvas.current,
      ctx = cv?.getContext("2d"),
      pal = rgb.current;
    if (!cv || !ctx || !pal) return;
    const w = f.w - bleed * 2,
      h = f.h - bleed * 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (w <= 0 || h <= 0) return;
    ctx.setTransform(f.dpr, 0, 0, f.dpr, bleed * f.dpr, bleed * f.dpr);
    const snap = read();
    const k = still ? 1 : 1 - Math.exp(-f.dt * 11);
    let x = 0;
    const next: BarSegment[] = snap.sizes.map((size, i) => {
      const x0 = x;
      x += (Math.max(0, size) / capacity) * w;
      const dimTo =
          focus === i || (focus < 0 && busy) ? 1 : focus < 0 ? 0.8 : 0.32,
        boostTo = focus === i ? 1 : busy ? 0.25 : 0;
      dims.current[i] =
        still || dims.current[i] === undefined
          ? dimTo
          : dims.current[i] + (dimTo - dims.current[i]) * k;
      boosts.current[i] =
        still || boosts.current[i] === undefined
          ? boostTo
          : boosts.current[i] + (boostTo - boosts.current[i]) * k;
      return {
        x0,
        x1: Math.min(w, x),
        rgb: pal.seg[i] ?? pal.track,
        dim: dims.current[i],
        boost: boosts.current[i],
      };
    });
    segs.current = next;
    const cw = cleaning >= 0 ? next[cleaning].x1 - next[cleaning].x0 : 0;
    const shrink = cleaning >= 0 ? Math.max(0, lastWidth.current - cw) : 0;
    lastWidth.current = cw;
    paintBar(
      ctx,
      state.current,
      { w, h, t: f.t, dt: f.dt, segs: next, cleaning, shrink, still },
      { ...look, hot: pal.hot, track: pal.track, trackAlpha: 0.07 },
    );

    const bc = bloom.current,
      bx = bc?.getContext("2d");
    if (glow > 0 && bc && bx) {
      if (bc.width !== cv.width || bc.height !== cv.height) {
        bc.width = cv.width;
        bc.height = cv.height;
      }
      bx.clearRect(0, 0, bc.width, bc.height);
      bx.drawImage(cv, 0, 0);
    }
  };

  useFrameLoop(canvas, draw, {
    still,
    deps: [
      colorKey,
      theme,
      focus,
      cleaning,
      capacity,
      look.pitch,
      look.cell,
      look.density,
      glow,
    ],
  });

  const hit = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    return segs.current.findIndex(
      (s) => s.x1 - s.x0 > 0.25 && x >= s.x0 && x < s.x1,
    );
  };

  return (
    <div
      ref={wrap}
      data-slot="storage-bar"
      className={cn("relative h-20 touch-manipulation", className)}
      onPointerMove={(e) => e.pointerType === "mouse" && onHover(hit(e))}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover(-1)}
      onClick={(e) => onTap(hit(e))}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute block"
        style={{ inset: -bleed }}
      >
        {glow > 0 && (
          <canvas
            ref={bloom}
            className="absolute inset-0 size-full mix-blend-screen"
            style={{
              filter: `blur(${(look.pitch * 1.6).toFixed(1)}px) saturate(1.4)`,
              opacity: Math.min(1, 0.42 * glow),
            }}
          />
        )}
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      </span>
    </div>
  );
}
