/** EffortSlider colours: every default derives from theme tokens and can be overridden with --hx-effort-* */
const rel = (token: string, l: number, c: number, h: number) =>
  `oklch(from var(--${token}) calc(l ${l < 0 ? "-" : "+"} ${Math.abs(l)}) calc(c ${c < 0 ? "-" : "+"} ${Math.abs(c)}) calc(h ${h < 0 ? "-" : "+"} ${Math.abs(h)}))`;
const CARD = "var(--hx-effort-card, color-mix(in oklab, var(--foreground) 3.2%, var(--card)))";
const ink = (p: number) => `color-mix(in oklab, var(--foreground) ${p}%, ${CARD})`;

/** Token derived defaults; the offsets reproduce the reference in the dark theme */
const DEFAULTS = {
  card: CARD,
  border: ink(11.3),
  track: ink(11.3),
  dot: ink(32.8),
  muted: ink(49.7),
  value: ink(97),
  thumb: rel("chart-4", 0.103, -0.052, 21.2),
  "thumb-edge": rel("chart-4", -0.333, -0.088, 25.9),
  "fill-from": rel("chart-4", -0.357, -0.189, 8),
  "fill-low": rel("chart-4", -0.104, -0.09, 9.6),
  "fill-high": rel("brand", -0.157, -0.074, 34.5),
  "galaxy-from": rel("brand", 0.06, -0.056, -2.1),
  "galaxy-to": rel("brand", -0.009, 0.002, 31.6),
  "galaxy-edge": rel("brand", -0.414, -0.029, 4.7),
  "galaxy-text": rel("info", 0.157, -0.071, -10.8),
  space: rel("brand", -0.517, -0.143, 17.5),
  "space-mid": rel("brand", -0.438, -0.12, 35.4),
  "space-hi": rel("brand", -0.392, -0.088, 28.6),
  "space-top": rel("brand", -0.373, -0.086, 17.8),
  halo: rel("brand", -0.52, -0.1, 10),
  spark: rel("brand", 0.268, -0.161, 23.9),
};

export type EffortColor = keyof typeof DEFAULTS;

/** var(--hx-effort-<name>) with its token derived fallback */
export const ev = (name: EffortColor) => name === "card" ? CARD : `var(--hx-effort-${name}, ${DEFAULTS[name]})`;

/** Field cell colours: teal, cyan, pink, violet, lavender, slate */
export const EFFORT_FIELD: readonly string[] = [
  `var(--hx-effort-field-1, ${rel("info", -0.021, -0.078, -13.2)})`,
  `var(--hx-effort-field-2, ${rel("chart-2", 0.067, -0.042, 22.4)})`,
  `var(--hx-effort-field-3, ${rel("chart-4", 0.022, -0.041, -2.8)})`,
  `var(--hx-effort-field-4, ${rel("brand", 0.01, -0.031, 6.8)})`,
  `var(--hx-effort-field-5, ${rel("brand", 0.067, -0.098, 21.3)})`,
  `var(--hx-effort-field-6, ${rel("brand", -0.168, -0.141, 15.5)})`,
];

/** Ray dot colours, picked per ray */
export const EFFORT_RAYS: readonly string[] = [EFFORT_FIELD[0], EFFORT_FIELD[1], EFFORT_FIELD[4], ev("dot"), ev("spark")];
