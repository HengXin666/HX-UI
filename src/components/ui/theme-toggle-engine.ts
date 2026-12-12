/** ThemeToggle internals without React: geometry, pixel morph, light inertia; one progress p (0 dark, 1 light) drives all */
import type { PixelGlyph } from "@/effects/pixel-glyphs";

export interface ToggleGeometry {
  thumb: number;
  pad: number;
  travel: number;
  width: number;
  height: number;
  thumbRadius: number;
  trackRadius: number;
  gap: number;
  line: number;
  bloom: number;
}

/** Proportions measured on the original: track 2.18 x 1.13 thumbs, thumb radius 0.24, rim line 0.03 thumb wide and 0.022 thumb out */
export function toggleGeometry(thumb: number): ToggleGeometry {
  const pad = Math.round(thumb * 0.059);
  const travel = Math.round(thumb * 1.06);
  const thumbRadius = thumb * 0.24;
  return {
    thumb,
    pad,
    travel,
    width: thumb + travel + pad * 2,
    height: thumb + pad * 2,
    thumbRadius,
    trackRadius: thumbRadius + pad,
    gap: Math.max(1.5, thumb * 0.022),
    line: Math.max(1.5, thumb * 0.03),
    bloom: Math.max(8, thumb * 0.24),
  };
}

export interface Particle {
  ax: number;
  ay: number;
  aa: number;
  bx: number;
  by: number;
  ba: number;
  ox: number;
  oy: number;
  delay: number;
}

function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pairs every dark cell with a light cell at random so the morph passes through a cloud; spare cells fade in or out near the centre */
export function pairGlyphs(dark: PixelGlyph, light: PixelGlyph, seed = 110): Particle[] {
  const rnd = random(seed);
  const shuffle = <T>(list: T[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const a = shuffle([...dark]);
  const b = shuffle([...light]);
  const n = Math.max(a.length, b.length);
  const out: Particle[] = [];
  for (let i = 0; i < n; i++) {
    const r = 4.2 * Math.sqrt(rnd());
    const t = rnd() * Math.PI * 2;
    const from = a[i] ?? { x: b[i].x * 0.4, y: b[i].y * 0.4, a: 0 };
    const to = b[i] ?? { x: a[i].x * 0.4, y: a[i].y * 0.4, a: 0 };
    out.push({ ax: from.x, ay: from.y, aa: from.a, bx: to.x, by: to.y, ba: to.a, ox: Math.cos(t) * r, oy: Math.sin(t) * r, delay: rnd() });
  }
  return out;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export type Rgb = readonly [number, number, number];

/** Draws the glyph cloud at morph g (0 moon, 1 sun); cell pitch is thumb / 32 like the original */
export function drawGlyph(ctx: CanvasRenderingContext2D, parts: readonly Particle[], g: number, size: number, dpr: number, ink: Rgb, scatter: number) {
  const pitch = size / 32;
  const cell = pitch * 0.86;
  const c = size / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = `rgb(${ink[0]} ${ink[1]} ${ink[2]})`;
  for (const p of parts) {
    const t = clamp01((g - p.delay * 0.3) / 0.7);
    const e = easeInOut(t);
    const k = Math.sin(Math.PI * t) * scatter;
    const a = (p.aa + (p.ba - p.aa) * e) * (1 - 0.25 * Math.min(1, k));
    if (a < 0.01) continue;
    const s = cell * (1 - 0.3 * Math.min(1, k));
    const x = c + (p.ax + (p.bx - p.ax) * e + p.ox * k) * pitch;
    const y = c + (p.ay + (p.by - p.ay) * e + p.oy * k) * pitch;
    ctx.globalAlpha = a;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
  // Light ink on the dark side blooms like the original's lit pixels: one blurred additive pass of the whole canvas
  const bloom = Math.max(0, (ink[0] + ink[1] + ink[2]) / 765 - 0.6) / 0.4;
  if (bloom > 0.05) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.4 * bloom;
    ctx.filter = `blur(${(cell * dpr * 0.6).toFixed(1)}px)`;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.globalAlpha = 1;
}

export const mixRgb = (dark: Rgb, light: Rgb, p: number): Rgb => [0, 1, 2].map((i) => Math.round(dark[i] + (light[i] - dark[i]) * p)) as unknown as Rgb;

interface Tween {
  from: number;
  to: number;
  start: number;
  dur: number;
  ease: (t: number) => number;
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);
const linear = (t: number) => t;

function sample(tw: Tween, now: number): [number, boolean] {
  const t = clamp01((now - tw.start) / Math.max(1, tw.dur));
  return [tw.from + (tw.to - tw.from) * tw.ease(t), t >= 1];
}

export interface ToggleMotion {
  /** thumb position, 0 left (dark) .. 1 right (light) */
  p: number;
  /** colour blend of track, thumb, light and ink; flips faster than the thumb travels */
  c: number;
  /** glyph morph, 0 moon .. 1 sun */
  g: number;
  /** smoothed thumb velocity, progress per second */
  lead: number;
  /** rim light direction in radians, 0 right, PI / 2 down */
  angle: number;
  /** rim light angular velocity, radians per second */
  spin: number;
  /** thumb stretch while it travels, 0 .. 1 */
  lift: number;
  /** thumb position at the previous frame, for velocity */
  last: number;
  /** direction of the last real movement, -1 left, 1 right */
  dir: number;
  tp?: Tween;
  tc?: Tween;
  tg?: Tween;
  dragging: boolean;
}

/** Light rests below the thumb in dark (moon glow) and above it in light (sun) */
export const restAngle = (c: number) => (c < 0.5 ? Math.PI / 2 : -Math.PI / 2);

export const motionAt = (v: number): ToggleMotion => ({ p: v, c: v, g: v, lead: 0, angle: restAngle(v), spin: 0, lift: 0, last: v, dir: v ? -1 : 1, dragging: false });

/**
 * Click, key or outside change: the glyph starts scattering at once, colours flip over ~140 ms early in the travel, half way at ~115 ms,
 * the thumb glides ~300 ms and decelerates, the glyph re-forms by ~500 ms (timings read off the original at 60 fps)
 */
export function startToggle(m: ToggleMotion, to: number, now: number, speed: number) {
  const span = Math.max(0.35, Math.abs(to - m.p));
  const ms = (v: number) => (v * span) / speed;
  m.tp = { from: m.p, to, start: now + ms(30), dur: ms(300), ease: easeOut };
  m.tc = { from: m.c, to, start: now + ms(45), dur: ms(140), ease: easeInOutQuad };
  m.tg = { from: m.g, to, start: now, dur: ms(420), ease: linear };
  m.dragging = false;
}

/** Pointer drag: the thumb and every colour follow the finger, the glyph trails it */
export function dragTo(m: ToggleMotion, p: number) {
  m.p = p;
  m.c = p;
  m.tp = m.tc = m.tg = undefined;
  m.dragging = true;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Advances one frame; returns true once everything has settled
 * The light leads the motion (thumb moving right lights the right edge), then swings back to its rest side over ~600 ms
 */
export function stepMotion(m: ToggleMotion, now: number, dt: number, speed: number): boolean {
  const k = (tau: number) => 1 - Math.exp((-dt * speed) / tau);
  let lifted = m.dragging;
  if (m.tp) {
    const [v, done] = sample(m.tp, now);
    lifted = now < m.tp.start + m.tp.dur * 0.75;
    m.p = v;
    if (done) m.tp = undefined;
  }
  if (m.tc) {
    const [v, done] = sample(m.tc, now);
    m.c = v;
    if (done) m.tc = undefined;
  }
  if (m.tg) {
    const [v, done] = sample(m.tg, now);
    m.g = v;
    if (done) m.tg = undefined;
  } else m.g += (m.p - m.g) * k(0.09);
  const v = dt > 0 ? (m.p - m.last) / dt : 0;
  m.last = m.p;
  if (Math.abs(v) > 0.05) m.dir = Math.sign(v);
  m.lead += (v - m.lead) * k(Math.abs(v) > Math.abs(m.lead) ? 0.03 : 0.1);
  const lift = m.tp ? (lifted ? 1 : 0) : m.dragging ? 0.35 : 0;
  m.lift += (lift - m.lift) * k(lift > m.lift ? 0.04 : 0.06);
  const ease = m.c * m.c * (3 - 2 * m.c);
  let vx = Math.max(-2, Math.min(2, m.lead * 0.5));
  const vy = 1 - 2 * ease;
  // A held drag keeps the light on the edge it was moving toward instead of drifting to the rest side
  if (m.dragging) vx = m.dir * Math.max(Math.abs(vx), 0.6);
  const target = Math.hypot(vx, vy) > 0.15 ? Math.atan2(vy, vx) : m.angle;
  const delta = wrap(target - m.angle);
  // Critically damped spring: the light lags at first, then sweeps round
  const wn = 9 * speed;
  m.spin += (wn * wn * delta - 2 * wn * m.spin) * dt;
  m.angle = wrap(m.angle + m.spin * dt);
  const busy = m.tp || m.tc || m.tg || m.dragging;
  const settled = !busy && Math.abs(m.p - m.g) < 1e-3 && Math.abs(m.lead) < 0.02 && Math.abs(delta) < 2e-3 && Math.abs(m.spin) < 0.01 && m.lift < 2e-3;
  if (settled) {
    m.g = m.p;
    m.lead = 0;
    m.lift = 0;
    m.spin = 0;
    if (m.p === 0 || m.p === 1) m.angle = restAngle(m.p);
  }
  return settled;
}
