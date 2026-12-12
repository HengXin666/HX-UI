/** PixelField core: grid, ordered dither, noise and the per-mode intensity fields; pure, no DOM */
import type { PixelGlyph } from "./pixel-glyphs";
import type { PixelSweepMode } from "./pixel-sweep";

export type PixelTrigger = "always" | "once" | "play" | "progress";
export type PixelDither = "bayer4" | "bayer8" | "none";
/** hue cycles the palette with the mode's phase; random picks one entry per cell; intensity maps dim to bright; position runs along direction */
export type PixelColorBy = "hue" | "random" | "intensity" | "position";
/** fill covers the rounded area; ring keeps only cells near its border; none ignores the outline */
export type PixelMask = "fill" | "ring" | "none";

/** A front that travels across the area, dense at the front, dissolving behind, the border lingers last */
export interface PixelWaveMode {
  kind: "wave";
  /** radial grows from origin; linear travels along direction */
  shape?: "radial" | "linear";
  /** thickness of the dense band at the front, px; default 22% of the travel distance */
  band?: number;
  /** density left behind the front before it decays, 0-1 */
  trail?: number;
  /** border cells that stay lit after the inside clears, in cells; 0 turns it off */
  ring?: number;
}

/** A dithered field that grows along direction to `progress`, with optional ramp, twinkle and a bright leading edge */
export interface PixelNoiseMode {
  kind: "field";
  /** base density, 0-1 */
  level?: number;
  /** 0 flat; 1 density rises from 0 at the start to `level` at the leading edge */
  ramp?: number;
  /** direction the ramp rises toward, degrees; defaults to the travel direction */
  rampDirection?: number;
  /** how much cells flicker and the field drifts, 0-1 */
  twinkle?: number;
  /** size of the drifting noise blobs, in cells */
  scale?: number;
  /** brightness of the leading edge highlight, 0-1 */
  edge?: number;
  /** how far the edge highlight reaches behind the front, px; default 3 cells */
  edgeWidth?: number;
}

/** A pixel sprite; changing `glyph` scatters the old one and assembles the new one */
export interface PixelGlyphMode {
  kind: "glyph";
  /** cells centred on 0, the same sprites ThemeToggle draws; build one with glyphFromRows */
  glyph: PixelGlyph;
  /** share of the shorter side the sprite fills when pixelSize is not given */
  fit?: number;
  /** radius of the pixel cloud during a transition, as a share of the sprite size */
  scatter?: number;
  /** per-cell flicker, 0-1 */
  twinkle?: number;
}

export type PixelMode = PixelWaveMode | PixelNoiseMode | PixelGlyphMode | PixelSweepMode;

/** Default timeline length per mode, ms; a wave's front sweeps out decelerating in the first 45%, its inside clears from 42% to 75%, its border ring fades by 100%; a sweep is timed in ms, see pixel-sweep.ts */
export const PIXEL_DURATION: Record<PixelMode["kind"], number> = { wave: 1300, field: 900, glyph: 650, sweep: 2100 };

/** Rainbow from theme tokens; each entry can be overridden with --hx-pixel-1..8 */
export const PIXEL_PALETTE: readonly string[] = [
  "var(--hx-pixel-1, var(--destructive))",
  "var(--hx-pixel-2, var(--warning))",
  "var(--hx-pixel-3, var(--chart-3))",
  "var(--hx-pixel-4, var(--success))",
  "var(--hx-pixel-5, var(--chart-2))",
  "var(--hx-pixel-6, var(--info))",
  "var(--hx-pixel-7, var(--brand))",
  "var(--hx-pixel-8, var(--chart-4))",
];

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const B8 = (() => {
  const m: number[] = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const q = B4[(y % 4) * 4 + (x % 4)];
    const o = [0, 2, 3, 1][((y >> 2) << 1) | (x >> 2)];
    m.push(q * 4 + o);
  }
  return m;
})();

/** Ordered-dither threshold of a cell in [0, 1); a level above it lights the cell */
export function bayer(x: number, y: number, kind: PixelDither): number {
  if (kind === "none") return 0;
  if (kind === "bayer8") return (B8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
  return (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

/** Stable hash of integer coordinates to [0, 1) */
export function hash3(x: number, y: number, z: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1] */
export function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}

export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const smooth = (a: number, b: number, t: number) => fade(clamp01((t - a) / (b - a)));

/** Signed distance from a point to a rounded rect at (0, 0, w, h); negative inside */
export function sdRoundRect(px: number, py: number, w: number, h: number, r: number): number {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
}

/** Cell layout of an area, rebuilt on resize or when pitch, radius or dither change */
export interface PixelGrid {
  w: number;
  h: number;
  pitch: number;
  cols: number;
  rows: number;
  /** cell centres, px */
  x: Float32Array;
  y: Float32Array;
  /** signed distance of each centre to the area outline */
  sd: Float32Array;
  /** dither threshold */
  th: Float32Array;
  /** two independent per-cell random numbers */
  r1: Float32Array;
  r2: Float32Array;
}

export function buildGrid(w: number, h: number, pitch: number, radius: number, dither: PixelDither): PixelGrid {
  const p = Math.max(1, pitch);
  const cols = Math.max(1, Math.floor(w / p)), rows = Math.max(1, Math.floor(h / p));
  const ox = (w - cols * p) / 2 + p / 2, oy = (h - rows * p) / 2 + p / 2;
  const n = cols * rows;
  const g: PixelGrid = {
    w, h, pitch: p, cols, rows,
    x: new Float32Array(n), y: new Float32Array(n), sd: new Float32Array(n),
    th: new Float32Array(n), r1: new Float32Array(n), r2: new Float32Array(n),
  };
  for (let j = 0, i = 0; j < rows; j++) for (let k = 0; k < cols; k++, i++) {
    const x = ox + k * p, y = oy + j * p;
    g.x[i] = x; g.y[i] = y;
    g.sd[i] = sdRoundRect(x, y, w, h, radius);
    g.th[i] = bayer(k, j, dither);
    g.r1[i] = hash3(k, j, 11);
    g.r2[i] = hash3(k, j, 23);
  }
  return g;
}

/** Everything a mode needs for one frame */
export interface FieldFrame {
  /** timeline position, 0-1 */
  p: number;
  /** running time, seconds, already scaled by speed */
  t: number;
  /** degrees, 0 up, 90 right */
  direction: number;
  /** 0-1 of the area */
  origin: readonly [number, number];
  colorBy: PixelColorBy;
  /** timeline position in ms at speed 1, for modes timed in milliseconds */
  ms?: number;
}

/** Per-cell output: density (negative means outside the active area, no ghost), colour coordinate (0-1), pull toward the edge colour (0-1) and brightness */
export interface FieldOut {
  v: Float32Array;
  c: Float32Array;
  e: Float32Array;
  /** brightness of a lit cell, 0-1, independent of how many cells are lit */
  b: Float32Array;
}

export function allocOut(n: number): FieldOut {
  return { v: new Float32Array(n), c: new Float32Array(n), e: new Float32Array(n), b: new Float32Array(n) };
}

function axis(g: PixelGrid, deg: number) {
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a), uy = -Math.cos(a);
  const len = Math.abs(g.w * ux) + Math.abs(g.h * uy) || 1;
  // projection of a point onto the travel axis, 0 at the start side, 1 at the far side
  return { ux, uy, len, at: (x: number, y: number) => ((x - g.w / 2) * ux + (y - g.h / 2) * uy) / len + 0.5 };
}

function colorCoord(by: PixelColorBy, phase: number, r: number, v: number, pos: number) {
  if (by === "random") return r;
  if (by === "intensity") return clamp01(v);
  if (by === "position") return clamp01(pos);
  return phase - Math.floor(phase);
}

export function sampleWave(m: PixelWaveMode, g: PixelGrid, f: FieldFrame, out: FieldOut) {
  const n = g.x.length, p = f.p;
  const radial = m.shape !== "linear";
  const ox = f.origin[0] * g.w, oy = f.origin[1] * g.h;
  const ax = axis(g, f.direction);
  const far = radial
    ? Math.max(Math.hypot(ox, oy), Math.hypot(g.w - ox, oy), Math.hypot(ox, g.h - oy), Math.hypot(g.w - ox, g.h - oy))
    : ax.len;
  // the front sweeps out decelerating, a second front clears the inside, the border holds and fades last
  const s = clamp01(p / 0.45);
  const reach = far * 1.06 * (1 - (1 - s) * (1 - s));
  const clear = far * 1.3 * smooth(0.42, 0.75, p);
  const band = m.band ?? far * 0.25;
  const trail = m.trail ?? 0.58;
  const ringW = (m.ring ?? 4) * g.pitch;
  const ringV = 1 - smooth(0.6, 1, p);
  const cool = 0.45 * smooth(0.3, 0.9, p);
  // a sparse multicolour fringe runs ahead of the dense band, a pale core rides a little behind it
  const fringe = g.pitch * 4;
  const coreAt = far * 0.12, coreW = far * 0.05, core = 0.4 * (1 - smooth(0.32, 0.55, p));
  for (let i = 0; i < n; i++) {
    const x = g.x[i], y = g.y[i];
    const dist = radial ? Math.hypot(x - ox, y - oy) : ax.at(x, y) * ax.len;
    const behind = reach - dist;
    if (behind < -fringe || p >= 1 || s <= 0) { out.v[i] = 0; out.e[i] = 0; continue; }
    if (behind < 0) {
      const k = 1 + behind / fringe;
      out.v[i] = 0.42 * k * (0.5 + g.r2[i]);
      out.b[i] = 0.7;
      out.e[i] = g.r2[i] > 0.9 ? 0.5 : 0;
      out.c[i] = colorCoord(f.colorBy, 0.12 + 0.3 * g.r1[i], g.r1[i], out.v[i], dist / far);
      continue;
    }
    const lead = clamp01(behind / fringe);
    const front = Math.exp(-behind / band) * (0.45 + 0.55 * lead);
    const blot = 0.6 + 0.8 * noise3(x / (g.pitch * 6), y / (g.pitch * 6), f.t * 0.8);
    let v = Math.max(front, trail * blot);
    if (dist < clear) v *= 0.9 * smooth(clear - far * 0.3, clear, dist) + 0.08 * (blot - 0.6);
    const inRing = ringW > 0 && g.sd[i] > -ringW;
    if (inRing) v = Math.max(v, ringV * Math.sqrt(1 + g.sd[i] / ringW) * (0.75 + 0.25 * g.r1[i]));
    out.v[i] = v;
    out.b[i] = Math.max(front, inRing ? ringV * 0.8 : 0, 0.42);
    const cd = (behind - coreAt) / coreW;
    out.e[i] = core > 0 ? core * Math.exp(-cd * cd) : 0;
    const side = radial ? Math.abs(x - ox) / (dist || 1) : Math.abs(((x - g.w / 2) * ax.uy - (y - g.h / 2) * ax.ux) / ax.len) * 2;
    out.c[i] = colorCoord(f.colorBy, 0.1 + 0.12 * side - 0.45 * Math.sqrt(Math.min(0.6, behind / far)) - cool, g.r1[i], v, dist / far);
  }
}

export function sampleField(m: PixelNoiseMode, g: PixelGrid, f: FieldFrame, out: FieldOut) {
  const n = g.x.length, e = clamp01(f.p);
  const level = m.level ?? 0.5, ramp = m.ramp ?? 0, tw = m.twinkle ?? 0;
  const sc = (m.scale ?? 5) * g.pitch, edge = m.edge ?? 0, ew = m.edgeWidth ?? g.pitch * 3;
  const ax = axis(g, f.direction);
  const rx = m.rampDirection === undefined ? null : axis(g, m.rampDirection);
  for (let i = 0; i < n; i++) {
    const x = g.x[i], y = g.y[i];
    const a = ax.at(x, y);
    if (e <= 0 || a > e) { out.v[i] = -1; out.e[i] = 0; out.c[i] = colorCoord(f.colorBy, a + f.t * 0.05, g.r1[i], 0, a); continue; }
    let v = level * (1 - ramp + ramp * (rx ? rx.at(x, y) : a / e));
    if (tw > 0) {
      const flick = hash3(i, Math.floor(f.t * 5 + g.r2[i] * 5), 7);
      v += tw * ((noise3(x / sc, y / sc, f.t * 0.9) - 0.5) * 1.3 + (flick - 0.5) * 0.7);
    }
    const ev = edge > 0 ? edge * Math.exp(-((e - a) * ax.len) / ew) : 0;
    out.v[i] = v + ev * 1.2;
    out.b[i] = v + ev * 1.2;
    out.e[i] = ev > 1 ? 1 : ev;
    out.c[i] = colorCoord(f.colorBy, a + f.t * 0.05, g.r1[i], v, a);
  }
}

/** Width and height of a sprite, in cells */
export function glyphSpan(glyph: PixelGlyph): { cols: number; rows: number } {
  if (!glyph.length) return { cols: 1, rows: 1 };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const c of glyph) {
    x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y);
  }
  return { cols: x1 - x0 + 1, rows: y1 - y0 + 1 };
}

/** Stable identity of a sprite's content, so a new array with the same cells does not replay the transition */
export function glyphKey(glyph: PixelGlyph): string {
  return glyph.map((c) => `${c.x},${c.y},${c.a}`).join(";");
}

/** A sprite cell placed for this frame: centre, side length, alpha, colour coordinate */
export interface GlyphDot { x: number; y: number; s: number; a: number; c: number; leaving: boolean }

/** Lay out the outgoing and incoming sprites for transition position p (1 = settled on `to`) */
export function layoutGlyph(
  to: PixelGlyph, from: PixelGlyph | null, p: number,
  box: { w: number; h: number; pitch: number; cell: number; scatter: number; twinkle: number; t: number },
): GlyphDot[] {
  const dots: GlyphDot[] = [];
  const place = (glyph: PixelGlyph, incoming: boolean) => {
    const sp = glyphSpan(glyph);
    const span = Math.max(sp.cols, sp.rows) * box.pitch;
    for (const c of glyph) {
      const gx = Math.round(c.x * 2), gy = Math.round(c.y * 2);
      const hx = box.w / 2 + c.x * box.pitch, hy = box.h / 2 + c.y * box.pitch;
      const r1 = hash3(gx, gy, incoming ? 31 : 37), r2 = hash3(gx, gy, incoming ? 41 : 43);
      const out = Math.atan2(hy - box.h / 2, hx - box.w / 2), ang = out + (r1 - 0.5) * 2.4;
      const dist = box.scatter * span * (0.35 + 0.65 * r2);
      const delay = r1 * 0.35;
      const q = incoming ? clamp01((p - delay) / 0.65) : clamp01(p / 0.6 - delay * 0.5);
      const k = incoming ? 1 - easeOutCubic(q) : q * q;
      const flick = box.twinkle > 0 ? 1 - box.twinkle * hash3(gx, gy, Math.floor(box.t * 4 + r2 * 4)) : 1;
      const a = c.a * flick * (incoming ? 0.25 + 0.75 * q : 1 - q);
      if (a <= 0.01) continue;
      dots.push({ x: hx + Math.cos(ang) * dist * k, y: hy + Math.sin(ang) * dist * k, s: box.cell * (1 - 0.45 * k), a, c: c.a, leaving: !incoming });
    }
  };
  if (from && p < 1) place(from, false);
  place(to, true);
  return dots;
}
