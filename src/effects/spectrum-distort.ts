/**
 * Timeline and paint helpers for Spectrum mode="distort": RGB split, a pastel dome of light that frosts what it covers, the swap, then a rim afterglow.
 */

export type DistortSweep = "melt" | "wipe";

export interface DistortFrame {
  /** melt: 0..1 dome radius as a share of the reach */
  wave: number;
  /** wipe: leading and trailing edge of the frosted front, 0..1 across the width (may run past either side) */
  lead: number;
  tail: number;
  /** 0..1 frost under the light */
  blur: number;
  /** 0..1 band of light opacity */
  wash: number;
  /** 0..1 tint over the frosted interior */
  tint: number;
  /** 0..1 RGB split and ripple; leads the light in and trails it out */
  split: number;
  /** 0..1 rim afterglow */
  glow: number;
}

export const DISTORT_IDLE: DistortFrame = { wave: 0, lead: -0.2, tail: -0.2, blur: 0, wash: 0, tint: 0, split: 0, glow: 0 };

/** One run at speed 1, ms; every timeline below is written in these ms */
const RUN = 2200;
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const seg = (ms: number, a: number, b: number) => (ms <= a ? 0 : ms >= b ? 1 : (ms - a) / (b - a));
/** Fades in over a..b, holds, fades out over c..d */
const env = (ms: number, a: number, b: number, c: number, d: number) => easeOut(seg(ms, a, b)) * (1 - easeInOut(seg(ms, c, d)));
/** Piecewise linear through [ms, value] keys, smoothed by the frost over it */
function keys(ms: number, k: readonly (readonly [number, number])[]): number {
  if (ms <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (ms <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * seg(ms, k[i - 1][0], k[i][0]);
  return k[k.length - 1][1];
}

/** Share of one run where the swap happens: melt at full frost, wipe once the front has crossed */
export const DISTORT_PEAK = 640 / RUN;
export const WIPE_PEAK = 1060 / RUN;
export const distortPeak = (sweep: DistortSweep = "melt") => (sweep === "wipe" ? WIPE_PEAK : DISTORT_PEAK);

/* melt dome radius, measured on the reference: out of the bottom edge fast, the soft crown reaching the top edge at 600 ms, then sliding off through the top corners */
const DOME = [[230, 0.04], [300, 0.2], [400, 0.39], [500, 0.52], [600, 0.66], [700, 0.81], [800, 0.93], [900, 1]] as const;
/* melt frost: full while the dome covers the card, light by 800 ms with the new state readable through it, gone by 950 ms */
const FROST = [[260, 0], [420, 1], [620, 1], [700, 0.3], [800, 0.14], [880, 0.05], [930, 0]] as const;
/* wipe front, measured on the reference: fast out of the left edge, slowing as it reaches the right cap, where the frost settles and clears */
const LEAD = [[60, -0.06], [300, 0.58], [500, 0.72], [700, 0.83], [900, 0.95], [1100, 1.12]] as const;
const TAIL = [[260, -0.2], [500, 0.28], [700, 0.45], [900, 0.6], [1150, 0.75], [1500, 0.8]] as const;

/**
 * One run over t in 0..1.
 * melt: split 0-110 ms, the dome rises from 230 ms, fast then slowing, crowns the top edge at 600 ms and leaves through the top corners by 900 ms, swap at 640 ms, frost thins 620-930 ms, rim afterglow 560-1450 ms.
 * wipe: a frosted front crosses left to right (lead 60-1100 ms, tail 260-1500 ms), the new state shows behind it, the frost clears in place on the right cap 1150-1800 ms.
 */
export function distortAt(t: number, sweep: DistortSweep = "melt"): DistortFrame {
  const ms = t * RUN;
  const glowOut = (a: number) => (1 - seg(ms, a, RUN)) ** 1.6;
  if (sweep === "wipe") {
    return {
      wave: 0,
      lead: keys(ms, LEAD),
      tail: keys(ms, TAIL),
      blur: 1 - easeInOut(seg(ms, 1150, 1800)),
      wash: env(ms, 100, 320, 900, 1250),
      tint: env(ms, 60, 320, 1150, 1800),
      split: env(ms, 0, 100, 350, 700) * 0.3,
      glow: easeOut(seg(ms, 250, 520)) * glowOut(1150),
    };
  }
  return {
    wave: keys(ms, DOME),
    lead: 0,
    tail: 0,
    blur: keys(ms, FROST),
    wash: env(ms, 230, 360, 620, 860),
    tint: env(ms, 280, 440, 580, 740),
    split: env(ms, 0, 110, 700, 950),
    glow: easeOut(seg(ms, 560, 740)) * (1 - easeInOut(seg(ms, 860, 1450))),
  };
}

/** Parses one CSS position axis (%, px or a keyword) against the box size */
function axis(token: string | undefined, size: number): number {
  if (!token) return size / 2;
  if (token === "left" || token === "top") return 0;
  if (token === "right" || token === "bottom") return size;
  if (token === "center") return size / 2;
  const n = parseFloat(token);
  if (Number.isNaN(n)) return size / 2;
  return token.endsWith("%") ? (n / 100) * size : n;
}

/** Band width as a share of the reach; wide and soft like the original dome */
export const BAND_SHARE = 0.3;

/** Distance from the origin to the farthest corner, plus the band, so the light fully leaves the surface */
export function distortReach(origin: string, w: number, h: number): number {
  const [xs, ys] = origin.trim().split(/\s+/);
  const x = axis(xs, w);
  const y = axis(ys, h);
  const far = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
  return far / (1 - BAND_SHARE * 1.25);
}

/** The near white core of the band, a little inside the leading edge */
export function bandStops(): string {
  const r = "var(--hx-sp-r)";
  const t = "var(--hx-sp-thick)";
  return `transparent calc(${r} - ${t} * 0.66), var(--hx-sp-core) calc(${r} - ${t} * 0.52), transparent calc(${r} - ${t} * 0.34)`;
}

/** Outer half of the band around the origin, from the bottom clockwise: the last color on the left leg, the last warmed by the first on the crown, the first on the right leg */
export function irisStops(colors: readonly string[]): string {
  const n = colors.length;
  const [first, last] = [colors[0], colors[n - 1]];
  const crown = `color-mix(in oklch, ${last} 55%, ${first})`;
  return [`${first} 0deg`, `${last} 70deg`, `${last} 120deg`, `${crown} 165deg`, `${first} 215deg`, `${first} 360deg`].join(", ");
}

/** Inner half of the band and the frosted interior: the middle color, pulled toward the one before last on the left leg */
export function innerStops(colors: readonly string[]): string {
  const n = colors.length;
  const mid = colors[Math.floor(n / 2)];
  const blue = `color-mix(in oklch, ${mid} 45%, ${colors[Math.max(0, n - 2)]})`;
  return [`${blue} 0deg`, `${blue} 165deg`, `${mid} 230deg`, `${mid} 330deg`, `${blue} 360deg`].join(", ");
}

/** Afterglow around the rim from the bottom clockwise: cool on the left, a small warm first-color corner at the top left, a faint top, violet into the last color down the right */
export function rimStops(colors: readonly string[]): string {
  const n = colors.length;
  const [warm, cool, violet, last] = [colors[0], colors[Math.floor(n / 2)], colors[Math.max(0, n - 2)], colors[n - 1]];
  const low = `color-mix(in oklch, ${cool} 60%, ${violet})`;
  const top = `color-mix(in oklch, ${violet} 45%, transparent)`;
  return [`${low} 0deg`, `${cool} 55deg`, `${cool} 128deg`, `${warm} 148deg`, `${top} 166deg`, `${top} 200deg`, `${last} 235deg`, `${last} 320deg`, `${low} 360deg`].join(", ");
}

/** Light for a wipe, top to bottom across the front */
export function wipeStops(colors: readonly string[]): string {
  return colors.map((c, i) => `${c} ${((i / Math.max(1, colors.length - 1)) * 100).toFixed(1)}%`).join(", ");
}

export interface DistortNodes {
  red: SVGFEOffsetElement | null;
  blue: SVGFEOffsetElement | null;
  ripple: SVGFEDisplacementMapElement | null;
}

const pct = (x: number) => `${(x * 100).toFixed(2)}%`;

/** Writes one frame: split and ripple on the content filter, the light vars on the host */
export function applyDistort(host: HTMLElement, content: HTMLElement, nodes: DistortNodes, filterId: string, f: DistortFrame, reach: number, splitPx: number) {
  const split = splitPx * f.split;
  nodes.red?.setAttribute("dx", split.toFixed(2));
  nodes.blue?.setAttribute("dx", (-split).toFixed(2));
  nodes.ripple?.setAttribute("scale", (split * 1.4).toFixed(2));
  content.style.filter = split > 0.01 ? `url(#${filterId})` : "";
  const s = host.style;
  s.setProperty("--hx-sp-r", `${(reach * f.wave).toFixed(1)}px`);
  s.setProperty("--hx-sp-lead", pct(f.lead));
  s.setProperty("--hx-sp-tail", pct(f.tail));
  s.setProperty("--hx-sp-swap", pct((f.lead + f.tail) / 2));
  s.setProperty("--hx-sp-blur", f.blur.toFixed(3));
  s.setProperty("--hx-sp-wash", f.wash.toFixed(3));
  s.setProperty("--hx-sp-tint", f.tint.toFixed(3));
  s.setProperty("--hx-sp-glow", f.glow.toFixed(3));
}
