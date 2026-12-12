"use client";

import * as React from "react";
import { resolveColors, useFrameLoop, useThemeVersion, type FrameInfo } from "@/backgrounds/use-frame-loop";
import { hash3 } from "@/effects/pixel-field-engine";

export interface BurstProps {
  /** 0..1, how far into the galaxy the thumb is; rays and sparkles scale with it */
  amount: React.RefObject<number>;
  /** Number of rays */
  rays: number;
  /** Ray reach and sparkle count multiplier */
  intensity: number;
  speed: number;
  still: boolean;
  /** Ray colours and the sparkle colour (last) */
  colors: readonly string[];
  halo: string;
  /** Canvas size, px */
  size: number;
  /** Brain size, px; sparkles stay inside it */
  brain: number;
  /** Redraw trigger for the still (reduced motion) mode */
  active: boolean;
  children: React.ReactNode;
}

type Rgb = [number, number, number];
const css = ([r, g, b]: Rgb, a: number) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a.toFixed(3)})`;

/** Dotted rays and a dark halo under the thumb, twinkling sparkles over it */
export function Burst({ active, amount, rays, intensity, speed, still, colors, halo, size, brain, children }: BurstProps) {
  const under = React.useRef<HTMLCanvasElement>(null);
  const over = React.useRef<HTMLCanvasElement>(null);
  const wrap = React.useRef<HTMLSpanElement>(null);
  const theme = useThemeVersion();
  const rgb = React.useRef<{ ray: Rgb[]; spark: Rgb[]; halo: Rgb } | null>(null);
  const key = colors.join("|") + halo;
  React.useEffect(() => {
    const all = resolveColors(wrap.current, [...colors, halo]);
    const h = all.pop()!;
    rgb.current = { ray: all.slice(0, -1), spark: [all[all.length - 1], all[1] ?? all[0]], halo: h };
  }, [key, theme]); // eslint-disable-line react-hooks/exhaustive-deps

  // seconds since the burst became active, on the frame loop clock
  const born = React.useRef<number | null>(null);
  React.useEffect(() => { if (!active) born.current = null; }, [active]);

  const draw = (f: FrameInfo) => {
    const a = amount.current ?? 0, c = rgb.current;
    if (active && born.current === null) born.current = f.t;
    const age = still ? 9 : born.current === null ? 0 : (f.t - born.current) * speed;
    for (const cv of [under.current, over.current]) {
      if (!cv) continue;
      if (cv.width !== Math.round(f.w * f.dpr)) { cv.width = Math.round(f.w * f.dpr); cv.height = Math.round(f.h * f.dpr); }
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
    }
    if (!c || a <= 0.001) return;
    const u = under.current?.getContext("2d"), o = over.current?.getContext("2d");
    if (!u || !o) return;
    const cx = f.w / 2, cy = f.h / 2, t = f.t * speed;
    u.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
    o.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);

    // soft glow behind the brain, screened over the card
    const hr = brain * 1.35;
    const g = u.createRadialGradient(cx, cy, 0, cx, cy, hr);
    g.addColorStop(0, css(c.halo, 0.9 * a));
    g.addColorStop(0.5, css(c.halo, 0.45 * a));
    g.addColorStop(1, css(c.halo, 0));
    u.fillStyle = g;
    u.fillRect(cx - hr, cy - hr, hr * 2, hr * 2);

    // rays: dotted spokes at uneven angles, dots fade outward and twinkle; they grow out as the burst arrives
    // rays shoot out 80 ms after the flash and reach full length 150 ms later
    const grow = Math.min(1, Math.max(0, (age - 0.08) / 0.15));
    const reach = (size / 2) * Math.min(1, 0.6 + 0.4 * intensity) * a * (1 - (1 - grow) ** 2);
    const k = brain / 26, step = 4 * k, dot = Math.max(1, 1.6 * k), r0 = 15 * k;
    for (let i = 0; i < rays; i++) {
      const ang = ((i + (hash3(i, 3, 5) - 0.5) * 0.55) / rays) * Math.PI * 2;
      const len = reach * (0.62 + 0.38 * hash3(i, 9, 1));
      const col = c.ray[i % c.ray.length];
      const cos = Math.cos(ang), sin = Math.sin(ang);
      for (let k = 0, r = r0; r < len; k++, r += step) {
        const tw = still ? 1 : 0.45 + 0.55 * hash3(i * 31 + k, Math.floor(t * 6 + hash3(i, k, 2) * 6), 4);
        const fade = 1 - (r - r0) / Math.max(1, len - r0);
        const al = fade * (0.35 + 0.65 * fade) * tw;
        if (al < 0.03) continue;
        u.fillStyle = css(col, al);
        u.fillRect(Math.round(cx + cos * r - dot / 2), Math.round(cy + sin * r - dot / 2), dot, dot);
      }
    }

    // a ring of stray pixels scatters around the brain 200 to 550 ms in
    if (age > 0.2 && age < 0.55) {
      const q = (age - 0.2) / 0.35;
      const k = brain / 26;
      for (let i = 0; i < 46 * intensity; i++) {
        const ang = hash3(i, 1, 9) * Math.PI * 2, r = (15 + 15 * hash3(i, 2, 9) + 6 * q) * k;
        const al = (1 - q) * (0.5 + 0.5 * hash3(i, Math.floor(age * 30), 3));
        u.fillStyle = css(c.ray[i % c.ray.length], al);
        const d = (1.4 + 1.2 * hash3(i, 4, 9)) * k;
        u.fillRect(Math.round(cx + Math.cos(ang) * r - d / 2), Math.round(cy + Math.sin(ang) * r - d / 2), d, d);
      }
    }

    // at the flash a ring of bright pixels hugs the brain outline
    if (age < 0.16) {
      const q = age / 0.16;
      const k = brain / 26;
      for (let i = 0; i < 18; i++) {
        const ang = ((i + hash3(i, 5, 2) * 0.6) / 18) * Math.PI * 2, r = (12.5 + 1.5 * hash3(i, 6, 2)) * k;
        o.fillStyle = css(c.spark[i % 3 === 0 ? 0 : 1], 1 - q * q);
        const d = 2 * k;
        o.fillRect(Math.round(cx + Math.cos(ang) * r - d / 2), Math.round(cy + Math.sin(ang) * r * 0.95 - d / 2), d, d);
      }
    }

    // sparkles inside the brain, reseeded about 30 times a second
    const n = Math.round(8 * intensity * a);
    const frame = still ? 0 : Math.floor(t * 30);
    const s = Math.max(1, brain * 0.07);
    for (let i = 0; i < n; i++) {
      const rx = hash3(i, frame, 13) - 0.5, ry = hash3(i, frame, 17) - 0.5;
      const x = cx + rx * brain * 0.66, y = cy + ry * brain * 0.7;
      o.fillStyle = css(c.spark[i % 3 === 2 ? 1 : 0], 0.95);
      o.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    }
  };

  useFrameLoop(under, draw, { still, deps: [active, rays, intensity, speed, key, theme, size] });
  return (
    <span ref={wrap} className="pointer-events-none absolute grid place-items-center" style={{ width: size, height: size, left: -size / 2, top: -size / 2 }}>
      <canvas ref={under} className="absolute inset-0 size-full mix-blend-screen" />
      {children}
      <canvas ref={over} className="absolute inset-0 size-full" />
    </span>
  );
}
