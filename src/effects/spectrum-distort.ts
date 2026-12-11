/**
 * Timeline for Spectrum mode="distort": RGB split, a rainbow wavefront that blurs what it passes, the swap, then a rim afterglow.
 */

export interface DistortFrame {
  /** 0..1 wavefront radius as a share of the reach */
  wave: number;
  /** 0..1 blur inside the wavefront */
  blur: number;
  /** 0..1 rainbow wavefront opacity */
  wash: number;
  /** 0..1 RGB split; leads the wave in and trails it out */
  split: number;
  /** 0..1 rim afterglow once the content is sharp again */
  glow: number;
}

export const DISTORT_IDLE: DistortFrame = { wave: 0, blur: 0, wash: 0, split: 0, glow: 0 };

const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeOutQuad = (x: number) => 1 - (1 - x) ** 2;
const seg = (t: number, a: number, b: number) => (t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a));

/** Moment inside one run where the whole surface is blurred; swap content here */
export const DISTORT_PEAK = 0.41;

/** One run over t in 0..1 (2200ms at speed 1): split 0-150ms, wave 110-920ms, release 880-1190ms, afterglow to the end */
export function distortAt(t: number): DistortFrame {
  const wave = easeOutQuad(seg(t, 0.05, 0.42));
  const blur = t < 0.4 ? 1 : 1 - easeOut(seg(t, 0.4, 0.54));
  const wash = 1 - seg(t, 0.34, 0.44);
  const split = t < 0.46 ? easeOut(seg(t, 0, 0.07)) : 1 - easeOut(seg(t, 0.46, 0.54));
  const glow = t < 0.38 ? 0 : t < 0.48 ? seg(t, 0.38, 0.48) : 1 - easeOut(seg(t, 0.54, 1));
  return { wave, blur, wash, split, glow };
}

/** Writes one frame: offsets on the split filter, the filter on the content, the wave vars on the host */
export function applyDistort(host: HTMLElement, content: HTMLElement, red: SVGFEOffsetElement | null, blue: SVGFEOffsetElement | null, filterId: string, f: DistortFrame, reach: number, splitPx: number) {
  const split = splitPx * f.split;
  red?.setAttribute("dx", split.toFixed(2));
  blue?.setAttribute("dx", (-split).toFixed(2));
  content.style.filter = split > 0.01 ? `url(#${filterId})` : "";
  host.style.setProperty("--hx-sp-r", `${(reach * f.wave).toFixed(1)}px`);
  host.style.setProperty("--hx-sp-blur", f.blur.toFixed(3));
  host.style.setProperty("--hx-sp-wash", f.wash.toFixed(3));
  host.style.setProperty("--hx-sp-glow", f.glow.toFixed(3));
}
