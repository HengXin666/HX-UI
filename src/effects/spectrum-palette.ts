/**
 * Spectrum palettes and pure helpers. Colors are token references, so a theme or a CSS variable on any ancestor recolors the effect.
 */

export type SpectrumMode = "edge" | "band" | "distort";
export type SpectrumShape = "ring" | "dots";
export type SpectrumTrigger = "always" | "hover" | "once" | "play" | "value";
export type SpectrumPaletteName = "rainbow" | "aurora" | "prism";
export type SpectrumPalette = SpectrumPaletteName | readonly string[];

const tok = (n: number) => `var(--hx-spectrum-${n}, var(--spectrum-${n}))`;

/** Named palettes, each a list of CSS colors from the theme tokens */
export const SPECTRUM_PALETTES: Record<SpectrumPaletteName, readonly string[]> = {
  /* prism order around a perimeter: red, orange, yellow, green, cyan, blue, violet */
  rainbow: [1, 2, 3, 4, 5, 6, 7].map(tok),
  /* indigo wake, violet, magenta, orange, yellow front; the band is translucent, so these are the saturated colors under the alpha */
  aurora: [
    `var(--hx-spectrum-wake, color-mix(in oklch, color-mix(in oklch, ${tok(6)} 70%, ${tok(7)}) 92%, white))`,
    `color-mix(in oklch, color-mix(in oklch, ${tok(7)} 85%, ${tok(6)}) 90%, white)`,
    `color-mix(in oklch, var(--chart-4) 75%, ${tok(1)})`,
    `color-mix(in oklch, ${tok(2)} 90%, ${tok(1)})`,
    `color-mix(in oklch, ${tok(3)} 80%, ${tok(2)})`,
  ],
  /* transition wavefront from wake to front: amber, green, cyan, violet, pink */
  prism: [tok(3), tok(4), tok(5), tok(7), "var(--chart-4)"],
};

export function resolvePalette(palette: SpectrumPalette): readonly string[] {
  return typeof palette === "string" ? SPECTRUM_PALETTES[palette] : palette.length ? palette : SPECTRUM_PALETTES.rainbow;
}

/** Closed conic stops (first color repeated at 360deg) for rims and blooms */
export function conicStops(colors: readonly string[]): string {
  const ring = [...colors, colors[0]];
  return ring.map((c, i) => `${c} ${((i / (ring.length - 1)) * 360).toFixed(1)}deg`).join(", ");
}

/**
 * Radial wavefront stops: the first color is the faint wake near the origin, the last is the leading edge at radius var(--hx-sp-r).
 * The colored body spans var(--hx-sp-thick); the wake fades out over 0.8x that inside it.
 */
export function ringStops(colors: readonly string[]): string {
  const r = "var(--hx-sp-r)";
  const t = "var(--hx-sp-thick)";
  const [wake, ...body] = colors.length > 1 ? colors : [colors[0], colors[0]];
  const parts = [`transparent calc(${r} - ${t} * 1.9)`, `${wake} calc(${r} - ${t} * 1.1)`];
  body.forEach((c, i) => parts.push(`${c} calc(${r} - ${t} * ${(0.85 - (0.85 * i) / Math.max(1, body.length - 1)).toFixed(3)} - 2px)`));
  parts.push(`transparent ${r}`);
  return parts.join(", ");
}

/**
 * Two light filaments on opposite sides of a rim, each a core-colored arc of half-length var(--hx-sp-len) whose ends split into the palette,
 * the first half on the clockwise end and the second half on the other, mirrored on the far arc so the split stays horizontal like a lens fringe.
 */
export function edgeArcStops(colors: readonly string[]): string {
  const h = Math.ceil(colors.length / 2);
  const warm = colors.slice(0, h).reverse();
  const cool = colors.slice(h);
  const L = "var(--hx-sp-len)";
  const T = "var(--hx-sp-tail)";
  const tail = (c: number, dir: 1 | -1, list: readonly string[]) =>
    list.map((col, i) => ({ col, at: `calc(${c}deg ${dir > 0 ? "+" : "-"} ${L} ${dir > 0 ? "+" : "-"} ${T} * ${((i + 1) / list.length).toFixed(3)})` }));
  const arc = (c: number, cw: readonly string[], ccw: readonly string[]) => [
    { col: "transparent", at: `calc(${c}deg - ${L} - ${T} - 3deg)` },
    ...tail(c, -1, ccw).reverse(),
    { col: "var(--hx-sp-core)", at: `calc(${c}deg - ${L})` },
    { col: "var(--hx-sp-core)", at: `calc(${c}deg + ${L})` },
    ...tail(c, 1, cw),
    { col: "transparent", at: `calc(${c}deg + ${L} + ${T} + 3deg)` },
  ];
  return [...arc(90, warm, cool), ...arc(270, cool.length ? cool : warm, warm)].map((s) => `${s.col} ${s.at}`).join(", ");
}

/* wake opacity by share of the radius, solved from the reference over the grey pill and over black logo strokes */
const WAKE_ALPHA: readonly (readonly [number, number])[] = [[0.475, 8], [0.525, 17], [0.575, 27], [0.625, 41], [0.675, 60]];

/**
 * Ring stops that scale with the radius: every stop is a fixed share of var(--hx-sp-r), so the band is wide when the ring is big and tight when small.
 * The band is translucent: the wake ramps in from 0.42, the body runs 0.725..0.965 bunched toward the front at near full opacity, soft cut at 1.
 * One translucent gradient serves the paint under the content and the ink over it, which is what turns black strokes into deep band colors.
 */
export function ringScaleStops(colors: readonly string[]): string {
  const r = "var(--hx-sp-r)";
  const [wake, ...body] = colors.length > 1 ? colors : [colors[0], colors[0]];
  const at = (f: number) => `calc(${r} * ${f.toFixed(3)})`;
  const alpha = (c: string, a: number) => `color-mix(in oklab, ${c} ${a}%, transparent)`;
  const n = Math.max(1, body.length - 1);
  const parts = [`transparent ${at(0.42)}`, ...WAKE_ALPHA.map(([f, a]) => `${alpha(wake, a)} ${at(f)}`)];
  body.forEach((c, i) => parts.push(`${alpha(c, i ? 95 : 84)} ${at(0.725 + 0.24 * (1 - (1 - i / n) ** 1.6))}`));
  parts.push(`transparent ${r}`);
  return parts.join(", ");
}

export const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** Overall run length of one distort transition at speed 1, ms */
export const DISTORT_MS = 2200;
/** Edge loop at speed 1, ms */
export const EDGE_MS = 5000;
/** Ring grow, hold and retract at speed 1, ms; the loop rests so one cycle is 1.531x a run */
export const RING_GROW_MS = 840;
export const RING_HOLD_MS = 60;
export const RING_RETRACT_MS = 330;
