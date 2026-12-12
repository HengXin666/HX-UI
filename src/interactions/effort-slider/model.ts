/** EffortSlider geometry and level model; pure, no DOM */

export interface EffortLevel {
  value: string;
  label: string;
}

export const EFFORT_LEVELS: readonly EffortLevel[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "extra", label: "Extra" },
  { value: "max", label: "Max" },
  { value: "galaxy", label: "Galaxy" },
];

/** Geometry in em of the 14 px base: the reference card is 251 x 148 px */
export const G = {
  /** thumb centre inset from the track ends */
  thumbInset: 9.2 / 14,
  /** stop dot inset from the track ends */
  dotInset: 12.3 / 14,
  /** pixel field pitch and gap */
  pitch: 4.4 / 14,
  gap: 1.05 / 14,
} as const;

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** CSS left of a point at fractional stop `pos` (0..n-1) on a track whose ends are inset by `inset` em */
export function stopLeft(pos: number | string, n: number, inset: number): string {
  const f = typeof pos === "number" ? `${n > 1 ? pos / (n - 1) : 0}` : `(${pos} / ${Math.max(1, n - 1)})`;
  return `calc(${inset}em + (100% - ${inset * 2}em) * ${f})`;
}

/** Fractional stop under a pointer, from its offset within the track */
export function posFromPointer(x: number, width: number, n: number, insetPx: number): number {
  const span = Math.max(1, width - insetPx * 2);
  return clamp(((x - insetPx) / span) * (n - 1), 0, n - 1);
}

/** Index the galaxy burst starts at: "top" is the last level, "off" disables it, a value names a level */
export function galaxyIndex(galaxy: string, levels: readonly EffortLevel[]): number {
  if (galaxy === "off") return Infinity;
  if (galaxy === "top") return levels.length - 1;
  const i = levels.findIndex((l) => l.value === galaxy);
  return i < 0 ? levels.length - 1 : i;
}

/**
 * Exponential glide toward the target stop; tau is the time constant in seconds.
 * The reference thumb reaches 69% of a step at 47 ms and settles by 250 ms, tau 55 ms
 */
export function glide(pos: number, target: number, dt: number, tau: number): number {
  if (tau <= 0) return target;
  const next = target + (pos - target) * Math.exp(-dt / tau);
  return Math.abs(next - target) < 0.0015 ? target : next;
}

/** Card shake offsets for the galaxy entry: 30 Hz jitter of +-amp px decaying over the duration */
export function shakeFrames(amp: number, seed = 7): { transform: string; offset: number }[] {
  const out: { transform: string; offset: number }[] = [];
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const k = i === steps ? 0 : amp * (1 - i / steps) ** 0.6;
    out.push({ transform: `translate(${(rnd() * k).toFixed(2)}px, ${(rnd() * k).toFixed(2)}px)`, offset: i / steps });
  }
  return out;
}
