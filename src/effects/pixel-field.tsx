"use client";

import * as React from "react";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { cn } from "@/lib/utils";
import { resolveColors, useFrameLoop, useThemeVersion, type FrameInfo } from "@/backgrounds/use-frame-loop";
import {
  PIXEL_DURATION, PIXEL_PALETTE, allocOut, buildGrid, clamp01, glyphKey, glyphSpan, layoutGlyph, sampleField, sampleWave,
  type FieldOut, type PixelColorBy, type PixelDither, type PixelGrid, type PixelMask, type PixelMode, type PixelTrigger,
} from "./pixel-field-engine";
import { sampleSweep } from "./pixel-sweep";
import type { PixelGlyph } from "./pixel-glyphs";

export interface PixelFieldHandle {
  /** Restart the timeline, same as bumping `play` */
  play: () => void;
}

export interface PixelFieldProps {
  /** What the pixels draw: a travelling wave, a growing dithered field, or a sprite */
  mode: PixelMode;
  /** always loops (wave) or stays on; once plays on mount; play replays whenever `play` grows; progress follows `progress` */
  trigger?: PixelTrigger;
  /** Play counter for trigger="play" */
  play?: number;
  /** Timeline position for trigger="progress", 0-1 */
  progress?: number;
  /** Run the timeline backwards: a field shrinks, a sprite dissolves */
  reverse?: boolean;
  /** Timeline length, ms; defaults per mode (wave 1300, field 900, glyph 650, sweep 2100) */
  duration?: number;
  /** Colours, var(--token) allowed; defaults to a token rainbow */
  palette?: readonly string[];
  /** How a cell picks its colour; defaults: wave hue, field random, glyph intensity */
  colorBy?: PixelColorBy;
  /** Colour the leading edge and wave front blend toward */
  edgeColor?: string;
  /** Grid pitch, px; glyph mode fits the sprite when omitted */
  pixelSize?: number;
  /** Space between cells, px */
  gap?: number;
  /** Corner radius of each cell, px */
  cellRadius?: number;
  /** Multiplies every intensity before dithering, 0-2 */
  density?: number;
  /** Time scale for loops, timelines and twinkle */
  speed?: number;
  /** Travel direction in degrees: 0 up, 90 right */
  direction?: number;
  /** Where a radial wave starts, as 0-1 of the area */
  origin?: readonly [number, number];
  mask?: PixelMask;
  /** Ring thickness for mask="ring", px; default 2 cells */
  ringWidth?: number;
  /** Corner radius of the area, px; default the parent's border-radius */
  radius?: number;
  dither?: PixelDither;
  /** Alpha of unlit cells, draws the empty grid, 0-1 */
  ghost?: number;
  /** Extra intensity on the outermost row of cells, 0-1 */
  rim?: number;
  /** Bloom around lit cells, 0-1 */
  glow?: number;
  /** Share of cells that turn into drifting particles when they go dark, 0-1 */
  shed?: number;
  /** Particle direction, degrees: 0 up, 90 right */
  shedDirection?: number;
  /** Extra canvas around the area so particles and scattered sprite cells can leave it, px */
  bleed?: number;
  /** Called when a once / play timeline reaches its end */
  onDone?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

interface Particle { x: number; y: number; vx: number; vy: number; age: number; life: number; fill: string }

const ALPHA = [0, 0.4, 0.55, 0.7, 0.85, 1];
const EDGE_STEPS = 4;
const RAMP_STEPS = 24;
const MAX_PARTICLES = 1500;

/** rgba strings indexed by ((colour * EDGE_STEPS) + edge) * ALPHA.length + alpha */
function buildLut(rgb: [number, number, number][], edge: [number, number, number], by: PixelColorBy, ghost: number) {
  const discrete = by === "random" || rgb.length === 1;
  const cyclic = by === "hue";
  const n = discrete ? rgb.length : RAMP_STEPS;
  const at = (i: number): [number, number, number] => {
    if (discrete) return rgb[i];
    const span = cyclic ? rgb.length : rgb.length - 1;
    const f = (i / (cyclic ? n : n - 1)) * span, k = Math.floor(f) % rgb.length, t = f - Math.floor(f);
    const a = rgb[k], b = rgb[(k + 1) % rgb.length];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const c = at(i);
    for (let e = 0; e < EDGE_STEPS; e++) {
      const m = e / (EDGE_STEPS - 1);
      const r = Math.round((c[0] + (edge[0] - c[0]) * m) * 255), g = Math.round((c[1] + (edge[1] - c[1]) * m) * 255), b = Math.round((c[2] + (edge[2] - c[2]) * m) * 255);
      ALPHA.forEach((a, ai) => out.push(`rgba(${r},${g},${b},${ai === 0 ? ghost : a})`));
    }
  }
  return { lut: out, n, discrete, cyclic };
}

export const PixelField = React.forwardRef<PixelFieldHandle, PixelFieldProps>(function PixelField(props, ref) {
  const {
    mode, trigger = "always", play = 0, progress = 0, reverse = false, duration, palette = PIXEL_PALETTE, colorBy, edgeColor = "var(--foreground)",
    pixelSize, gap = 1, cellRadius = 0, density = 1, speed = 1, direction = 0, origin = [0.5, 1], mask = "fill", ringWidth, radius,
    dither = "bayer4", ghost = 0, rim = 0, glow = 0, shed = 0, shedDirection = 0, bleed = 0, onDone, className, style,
  } = props;
  const reduce = useReducedMotion();
  const theme = useThemeVersion();
  const wrap = React.useRef<HTMLSpanElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const bloom = React.useRef<HTMLCanvasElement>(null);
  const by: PixelColorBy = colorBy ?? (mode.kind === "wave" ? "hue" : mode.kind === "field" ? "random" : mode.kind === "sweep" ? "position" : "intensity");

  const paletteKey = palette.join("|");
  const colors = React.useRef<ReturnType<typeof buildLut> | null>(null);
  React.useEffect(() => {
    const rgb = resolveColors(wrap.current, [...palette, edgeColor]);
    const edge = rgb.pop()!;
    colors.current = buildLut(rgb.length ? rgb : [[1, 1, 1]], edge, by, ghost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paletteKey, edgeColor, by, ghost, theme]);

  const grid = React.useRef<{ g: PixelGrid; out: FieldOut; lit: Uint8Array; key: string } | null>(null);
  const particles = React.useRef<Particle[]>([]);
  const start = React.useRef<number | null>(trigger === "once" ? 0 : null);
  const done = React.useRef(false);
  const from = React.useRef<PixelGlyph | null>(null);
  // the outgoing sprite keeps the colours it was drawn with
  const settledLut = React.useRef<ReturnType<typeof buildLut> | null>(null);
  const fromLut = React.useRef<ReturnType<typeof buildLut> | null>(null);
  const clock = React.useRef<React.RefObject<number> | null>(null);
  const onDoneRef = React.useRef(onDone);
  onDoneRef.current = onDone;

  const restart = React.useCallback(() => {
    start.current = clock.current?.current ?? 0;
    done.current = false;
  }, []);
  React.useImperativeHandle(ref, () => ({ play: restart }), [restart]);

  const spriteKey = mode.kind === "glyph" ? glyphKey(mode.glyph) : "";
  const lastGlyph = React.useRef<PixelGlyph | null>(mode.kind === "glyph" ? mode.glyph : null);
  React.useEffect(() => {
    if (mode.kind !== "glyph") return;
    if (lastGlyph.current && glyphKey(lastGlyph.current) !== spriteKey) {
      from.current = lastGlyph.current;
      fromLut.current = settledLut.current;
      if (trigger !== "progress") restart();
    }
    lastGlyph.current = mode.glyph;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spriteKey]);
  React.useEffect(() => { if (trigger === "play" && play > 0) restart(); }, [play, trigger, restart]);

  const draw = (f: FrameInfo) => {
    const cv = canvas.current, lut = colors.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || !lut) return;
    const { dpr } = f, w = f.w - bleed * 2, h = f.h - bleed * 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (w <= 0 || h <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, bleed * dpr, bleed * dpr);

    const D = Math.max(1, duration ?? PIXEL_DURATION[mode.kind]) / 1000 / Math.max(0.05, speed);
    const t = f.t * speed;
    let q: number;
    if (trigger === "progress") q = clamp01(progress);
    else if (reduce) q = 1;
    else if (trigger === "always" && mode.kind === "wave") q = (f.t / D) % 1;
    else if (start.current === null) q = trigger === "always" || (mode.kind === "glyph" && trigger === "once") ? 1 : 0;
    else q = clamp01((f.t - start.current) / D);
    if (start.current !== null && q >= 1 && !done.current && trigger !== "progress" && trigger !== "always") {
      done.current = true;
      onDoneRef.current?.();
    }
    const p = reverse ? 1 - q : q;

    const fillCell = (x: number, y: number, s: number) => {
      if (cellRadius > 0 && ctx.roundRect) ctx.roundRect(x - s / 2, y - s / 2, s, s, cellRadius);
      else ctx.rect(x - s / 2, y - s / 2, s, s);
    };

    if (mode.kind === "glyph") {
      const gl = glyphSpan(mode.glyph);
      const pitch = pixelSize ?? Math.max(2, (Math.min(w, h) * (mode.fit ?? 0.6)) / Math.max(gl.cols, gl.rows));
      const cell = gap < pitch ? pitch - gap : pitch * 0.86;
      const dots = layoutGlyph(mode.glyph, from.current, p, {
        w, h, pitch, cell, scatter: reduce ? 0 : (mode.scatter ?? 0.6), twinkle: reduce ? 0 : (mode.twinkle ?? 0), t,
      });
      if (p >= 1 || !from.current) settledLut.current = lut;
      for (const d of dots) {
        const l = (d.leaving && fromLut.current) || lut;
        const ci = l.discrete ? 0 : Math.round(clamp01(d.c) * (l.n - 1));
        ctx.globalAlpha = clamp01(d.a * density);
        ctx.fillStyle = l.lut[ci * EDGE_STEPS * ALPHA.length + ALPHA.length - 1];
        ctx.beginPath(); fillCell(d.x, d.y, d.s); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      const pitch = pixelSize ?? 4;
      const key = `${w}x${h}:${pitch}:${radius}:${dither}`;
      if (!grid.current || grid.current.key !== key) {
        const r = radius ?? (wrap.current ? parseFloat(getComputedStyle(wrap.current).borderTopLeftRadius) || 0 : 0);
        const g = buildGrid(w, h, pitch, r, dither);
        grid.current = { g, out: allocOut(g.x.length), lit: new Uint8Array(g.x.length), key };
      }
      const { g, out, lit } = grid.current;
      const frame = { p, t, direction, origin, colorBy: by, ms: p * Math.max(1, duration ?? PIXEL_DURATION[mode.kind]) };
      if (mode.kind === "wave") sampleWave(mode, g, frame, out);
      else if (mode.kind === "sweep") sampleSweep(mode, g, frame, out);
      else sampleField(mode, g, frame, out);

      const cell = gap < pitch ? pitch - gap : pitch * 0.75;
      const ringW = ringWidth ?? pitch * 2;
      const buckets = new Map<number, number[]>();
      const shedA = ((shedDirection - 90) * Math.PI) / 180;
      const canShed = shed > 0 && !reduce && f.dt > 0;
      for (let i = 0; i < g.x.length; i++) {
        const sd = g.sd[i];
        if (mask !== "none" && sd >= 0) continue;
        if (mask === "ring" && sd < -ringW) continue;
        let v = out.v[i] * density;
        if (rim > 0 && v > 0 && sd > -pitch) v += rim;
        const on = v > g.th[i] && v > 0.001;
        const ci = lut.discrete
          ? Math.min(lut.n - 1, Math.floor(out.c[i] * lut.n))
          : lut.cyclic ? Math.floor(out.c[i] * lut.n) % lut.n : Math.round(clamp01(out.c[i]) * (lut.n - 1));
        if (!on && lit[i] && canShed && g.r2[i] < shed && particles.current.length < MAX_PARTICLES) {
          const a = shedA + (g.r1[i] - 0.5) * 1.1, sp = 40 + 80 * g.r2[i];
          particles.current.push({ x: g.x[i], y: g.y[i], vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.6 + 0.8 * g.r1[i], fill: lut.lut[(ci * EDGE_STEPS + 1) * ALPHA.length + 5] });
        }
        lit[i] = on ? 1 : 0;
        if (!on && (ghost <= 0 || out.v[i] < 0)) continue;
        const ai = on ? 1 + Math.floor(clamp01(out.b[i] * density) ** 1.5 * 4.99) : 0;
        const ei = on ? Math.round(clamp01(out.e[i]) * (EDGE_STEPS - 1)) : 0;
        const k = (ci * EDGE_STEPS + ei) * ALPHA.length + ai;
        let b = buckets.get(k);
        if (!b) buckets.set(k, (b = []));
        b.push(i);
      }
      for (const [k, list] of buckets) {
        ctx.fillStyle = lut.lut[k];
        ctx.beginPath();
        for (const i of list) fillCell(g.x[i], g.y[i], cell);
        ctx.fill();
      }
      if (particles.current.length) {
        particles.current = particles.current.filter((pt) => {
          pt.age += f.dt;
          if (pt.age >= pt.life) return false;
          pt.x += pt.vx * f.dt; pt.y += pt.vy * f.dt; pt.vy -= 20 * f.dt;
          const k = 1 - pt.age / pt.life;
          ctx.globalAlpha = k;
          ctx.fillStyle = pt.fill;
          const s = cell * (0.35 + 0.4 * k);
          ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
          return true;
        });
        ctx.globalAlpha = 1;
      }
    }

    const bc = bloom.current;
    if (glow > 0 && bc) {
      if (bc.width !== cv.width || bc.height !== cv.height) { bc.width = cv.width; bc.height = cv.height; }
      const bx = bc.getContext("2d");
      if (bx) { bx.clearRect(0, 0, bc.width, bc.height); bx.drawImage(cv, 0, 0); }
    }
  };

  const time = useFrameLoop(canvas, draw, {
    still: reduce,
    deps: [mode, trigger, play, progress, reverse, paletteKey, by, pixelSize, gap, cellRadius, density, direction, mask, radius, dither, ghost, rim, glow, bleed, theme],
  });
  clock.current = time;

  const blur = Math.max(2, (pixelSize ?? 4) * 1.5) * (0.6 + glow);
  return (
    <span ref={wrap} aria-hidden data-slot="pixel-field" className={cn("pointer-events-none absolute inset-0 block", className)} style={{ borderRadius: radius ?? "inherit", inset: -bleed, ...style }}>
      {glow > 0 && (
        <canvas ref={bloom} className="absolute inset-0 size-full mix-blend-screen" style={{ filter: `blur(${blur}px) saturate(1.5)`, opacity: Math.min(1, glow * 1.4) }} />
      )}
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </span>
  );
});
