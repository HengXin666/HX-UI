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
  return { from: smooth(40, 220, ms), to: 1 - smooth(800, 1350, ms) };
}

/** How far the pressed control has dithered away: `hide` covers it with the surface colour, `show` paints the next control's colour */
export function controlAt(ms: number): { hide: number; show: number } {
  return { hide: clamp01(ms / 330), show: clamp01((ms - 340) / 150) };
}

/** Card lift at `ms`, 0-1 */
export function liftAt(ms: number): number {
  return smooth(0, 160, ms) * (1 - smooth(900, 2100, ms));
}

/** Channel split, warp, blur and ghost tint for a glitch strength, px; the split runs vertical, or along the row when `across`. The outgoing content doubles into a faint, nearly grey ghost; the incoming content arrives greyer and softer */
export function glitchParams(k: number, across = false, incoming = false) {
  const r = [-1 * k, 6 * k], g = [0.4 * k, 0.6 * k], b = [1 * k, -5 * k];
  const flip = (v: number[]) => (across ? [v[1] * 1.3, v[0]] : v);
  return {
    r: flip(r), g: flip(g), b: flip(b),
    warp: (incoming ? 10 : 12) * k,
    blur: (incoming ? 0.9 : 0.55) * k,
    /** brightness of the two ghost copies against the main copy */
    ghost: incoming ? 0.6 : 0.8,
    /** how much colour the ghosts keep, 0 grey, 1 a single channel */
    tint: incoming ? 0.15 : 0.3,
  };
}

/** feColorMatrix values for a copy that keeps channel `ch` at `gain` and the others at gain * (1 - tint); main copies use gain 1, tint 0 */
export function ghostMatrix(ch: number, gain: number, tint: number): string {
  const rows = [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => (c > 2 ? 0 : c !== r ? 0 : r === ch ? gain : gain * (1 - tint))).join(" "));
  return rows.join(" ") + " 0 0 0 1 0";
}
