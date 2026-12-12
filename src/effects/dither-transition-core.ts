/** DitherTransition palettes and timeline curves; pure, no DOM */
import { clamp01 } from "./pixel-field-engine";

export type DitherPaletteName = "prism" | "ember" | "tide";

const s = (n: number) => `var(--spectrum-${n})`;
const pale = (c: string) => `color-mix(in oklch, ${c} 55%, white)`;
const tok = (list: string[]) => list.map((c, i) => `var(--hx-dither-${i + 1}, ${c})`);

/** Named palettes ordered front to tail: the fringe takes the first entries, the dense band the next, the trail the last; each entry can be overridden with --hx-dither-1..8 */
export const DITHER_PALETTES: Record<DitherPaletteName, readonly string[]> = {
  /* green and yellow fringe, orange and red band, magenta and violet trail, blue wake */
  prism: tok([s(4), s(3), s(2), s(1), `color-mix(in oklch, var(--chart-4) 60%, ${s(7)})`, s(7), s(6), "var(--info)"]),
  /* pale yellow fringe, red band, orange and amber trail */
  ember: tok([pale(s(3)), s(2), s(1), `color-mix(in oklch, ${s(1)} 70%, ${s(2)})`, s(2), "var(--warning)", s(3), s(2)]),
  /* mint fringe, green and teal band, cyan, blue and violet trail */
  tide: tok([pale(s(4)), s(4), `color-mix(in oklch, ${s(4)} 50%, ${s(5)})`, s(5), "var(--info)", s(6), `color-mix(in oklch, ${s(6)} 50%, ${s(7)})`, s(7)]),
};

const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Glitch strength of the outgoing and incoming content at `ms` after the press, 0-1 */
export function glitchAt(ms: number): { from: number; to: number } {
  return { from: smooth(40, 220, ms), to: 1 - smooth(820, 1450, ms) };
}

/** How far the pressed control has dithered away: `hide` covers it with the surface colour, `show` paints the next control's colour */
export function controlAt(ms: number): { hide: number; show: number } {
  return { hide: clamp01(ms / 330), show: clamp01((ms - 340) / 150) };
}

/** Card lift at `ms`, 0-1 */
export function liftAt(ms: number): number {
  return smooth(0, 160, ms) * (1 - smooth(900, 2100, ms));
}

/** RGB split, warp and blur for a glitch strength, px; the split runs vertical, or along the row when `across` */
export function glitchParams(k: number, across = false) {
  const r = [-2 * k, 9 * k], g = [0.8 * k, 1.5 * k], b = [2 * k, -7.5 * k];
  const flip = (v: number[]) => (across ? [v[1] * 1.3, v[0]] : v);
  return { r: flip(r), g: flip(g), b: flip(b), warp: 18 * k, blur: 0.55 * k };
}
