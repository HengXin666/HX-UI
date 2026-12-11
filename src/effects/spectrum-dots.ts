// hx:server-safe browser APIs are touched only inside functions called from effects
/**
 * Dot-matrix spectrum painter for Spectrum shape="dots": an LED skyline of square cells that rises with a 0..1 level.
 */

export interface DotsOptions {
  /** Colors to sample along x, any CSS color (tokens resolve through the host element) */
  colors: readonly string[];
  /** Cell edge, CSS px */
  cell: number;
  /** Max mound height, CSS px */
  height: number;
  /** Hue drift cycles per second */
  drift: number;
  /** Brightness and glow multiplier */
  intensity: number;
}

export interface DotsPainter {
  resize: (w: number, h: number, dpr: number) => void;
  /** Draws one frame; level is the smoothed 0..1 loudness, t the clock in seconds, center the 0..1 x of the mound */
  draw: (level: number, t: number, center?: number) => void;
}

const LUT = 256;

/** Lets the browser turn token colors into sRGB by painting them into a 256px strip */
function sampleColors(host: HTMLElement, colors: readonly string[]): Uint8ClampedArray {
  const probe = document.createElement("span");
  /* a running color transition (reduced motion shortens it but keeps it) would report the previous color */
  probe.style.transition = "none";
  host.appendChild(probe);
  const resolved = colors.map((c) => {
    probe.style.color = c;
    return getComputedStyle(probe).color || "white";
  });
  probe.remove();
  const strip = document.createElement("canvas");
  strip.width = LUT;
  strip.height = 1;
  const ctx = strip.getContext("2d", { willReadFrequently: true })!;
  const g = ctx.createLinearGradient(0, 0, LUT, 0);
  const ring = [...resolved, resolved[0]];
  ring.forEach((c, i) => g.addColorStop(i / (ring.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LUT, 1);
  return ctx.getImageData(0, 0, LUT, 1).data;
}

/** Cheap stable hash noise in 0..1 */
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createDotsPainter(canvas: HTMLCanvasElement, host: HTMLElement, opts: DotsOptions): DotsPainter {
  const ctx = canvas.getContext("2d")!;
  const lut = sampleColors(host, opts.colors);
  let w = 0;
  let h = 0;
  let dpr = 1;

  const resize = (nw: number, nh: number, nd: number) => {
    w = nw;
    h = nh;
    dpr = nd;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
  };

  const draw = (level: number, t: number, center = 0.5) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pitch = opts.cell * 1.45;
    const cols = Math.floor(w / pitch);
    const rows = Math.max(1, Math.floor(Math.min(opts.height, h) / pitch));
    const x0 = (w - cols * pitch) / 2 + (pitch - opts.cell) / 2;
    const k = opts.intensity;
    const frame = Math.floor(t * 14);
    const glow: [number, number, number][] = [];
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5) / cols;
      const env = Math.exp(-(((u - center) / 0.17) ** 2));
      const edge = Math.min(1, Math.max(0, (Math.min(u, 1 - u) - 0.04) / 0.12));
      if (edge <= 0) continue;
      const wobble = 0.6 + 0.4 * Math.sin(t * 6.1 + i * 0.7) * Math.sin(t * 2.3 - i * 0.29);
      /* a dense floor of one to four rows, then a spray of sparse cells that climbs with the level */
      const floor = edge * (1 + env * (1.2 + level * 4.5) * wobble);
      const spray = Math.min(rows, level * env * rows * 1.3 * (0.55 + 0.45 * wobble));
      const ci = Math.floor(((((u * 0.92 + t * opts.drift) % 1) + 1) % 1) * (LUT - 1)) * 4;
      const hot = env ** 3 * 0.55;
      const r = lut[ci] + (255 - lut[ci]) * hot;
      const g = lut[ci + 1] + (255 - lut[ci + 1]) * hot;
      const b = lut[ci + 2] + (255 - lut[ci + 2]) * hot;
      const x = x0 + i * pitch;
      const top = Math.min(rows - 1, Math.ceil(Math.max(floor, spray)));
      for (let j = 0; j <= top; j++) {
        let a: number;
        /* bottom row solid, rows above dithered, then a thinning spray */
        if (j === 0) a = edge < 1 && i % 2 ? 0 : 1;
        else if (j < floor) a = hash(i * 1.7, j + (frame >> 1)) < 0.78 - j * 0.08 ? 0.55 + 0.45 * hash(j, i) : 0;
        else a = hash(i, j * 7 + frame) < 0.5 * (1 - j / (spray + 1)) ? 0.45 + 0.55 * hash(j, i + frame) : 0;
        if (a <= 0.04) continue;
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${Math.min(1, a * k)})`;
        ctx.fillRect(x, h - (j + 1) * pitch + (pitch - opts.cell), opts.cell, opts.cell);
      }
      glow.push([x, floor * pitch, ci]);
    }
    if (k <= 0 || !glow.length) return;
    ctx.globalCompositeOperation = "destination-over";
    ctx.filter = `blur(${Math.round(opts.cell * 2.2)}px)`;
    for (const [x, hh, ci] of glow) {
      ctx.fillStyle = `rgba(${lut[ci]},${lut[ci + 1]},${lut[ci + 2]},${Math.min(0.3, 0.16 * k)})`;
      ctx.fillRect(x - pitch * 0.5, h - hh - pitch, pitch * 2, hh + pitch);
    }
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-over";
  };

  return { resize, draw };
}
