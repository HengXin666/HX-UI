// hx:server-safe browser APIs are touched only inside functions called from effects
/**
 * Rim light painter for Spectrum mode="edge": a white-hot filament field drifts around a rounded rim and splits into prism fringes where it thins.
 */
import { EDGE_FIELD, edgeModes } from "./spectrum-edge-field";

export interface EdgeOptions {
  /** Dispersion order from the leading to the trailing end of a filament, any CSS color */
  colors: readonly string[];
  /** Filament color where every band overlaps */
  core: string;
  /** Rim stroke, CSS px */
  width: number;
  /** Bloom reach, CSS px */
  spread: number;
  /** Shift between neighboring palette colors along the rim, CSS px; wider gives longer fringes */
  split: number;
}

export interface EdgeCanvases {
  /** Wide haze, under the face */
  haze: HTMLCanvasElement;
  /** Bloom close around the filament, under the face */
  bloom: HTMLCanvasElement;
  /** Tight glow hugging the filament, over the face */
  glow: HTMLCanvasElement;
  /** The filament itself */
  rim: HTMLCanvasElement;
}

export interface EdgePainter {
  /** w, h the host box; radius its corner radius; pad the canvas overhang on each side, all CSS px */
  resize: (w: number, h: number, radius: number, pad: number, dpr: number) => void;
  /** phase 0..1 through one loop; k brightness */
  draw: (phase: number, k: number) => void;
}

type RGB = [number, number, number];

/** Palette colors are blended into this many bands each, so fringes grade smoothly instead of stepping */
const SUB = 3;
/** Unlit rim: a faint hairline of the trailing palette color mixed with the core, alpha */
const HAIR = 0.16;
/** Rim step, CSS px */
const STEP = 1;
/** The haze is the filament smeared this share of its width each way before the CSS blur, so the wide bloom carries more light than one copy holds */
const HAZE_SMEAR = 0.24;
const SMEAR_DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
/** The bloom holds a faint copy of the filament (alpha) plus colored rays off the long edges (gain, reach as a share of spread) */
const BLOOM = 0.2;
const STREAK = 3;
const STREAK_REACH = 0.9;

/** CSS colors to sRGB 0..1 through the browser, so tokens, color-mix and oklch all work */
function resolveColors(host: HTMLElement, colors: readonly string[]): RGB[] {
  const probe = document.createElement("span");
  probe.style.transition = "none";
  host.appendChild(probe);
  const dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const out = colors.map((c): RGB => {
    probe.style.color = c;
    dot.clearRect(0, 0, 1, 1);
    dot.fillStyle = getComputedStyle(probe).color || "white";
    dot.fillRect(0, 0, 1, 1);
    const [r, g, b] = dot.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  });
  probe.remove();
  return out;
}

/** Palette blended into SUB steps between neighbors, last color kept */
function expandBands(cols: RGB[]): RGB[] {
  if (cols.length < 2) return cols.length ? [cols[0]] : [[1, 1, 1]];
  const out: RGB[] = [];
  for (let i = 0; i < cols.length - 1; i++) {
    for (let s = 0; s < SUB; s++) {
      const t = s / SUB;
      out.push([0, 1, 2].map((c) => cols[i][c] * (1 - t) + cols[i + 1][c] * t) as RGB);
    }
  }
  out.push(cols[cols.length - 1]);
  return out;
}

interface Band {
  /** Pixel offsets into the canvas, RGBA index / 4 */
  at: Uint32Array;
  /** Position along the rim in samples, fractional */
  pos: Float32Array;
  /** Stroke coverage 0..1 */
  cov: Float32Array;
}

/**
 * Pixels covered by the rim stroke of a rounded rect, each with its place along the centerline (clockwise from the start of the top edge).
 * w, h, r, inset, lw in CSS px; the canvas has pad CSS px around the box and dpr device px per CSS px.
 */
function rimBand(w: number, h: number, r: number, inset: number, lw: number, pad: number, dpr: number, n: number): { band: Band; len: number } {
  const R = Math.max(0, Math.min(r - inset, (w - inset * 2) / 2, (h - inset * 2) / 2));
  const x0 = inset + R;
  const x1 = w - inset - R;
  const y0 = inset + R;
  const y1 = h - inset - R;
  const sx = x1 - x0;
  const sy = y1 - y0;
  const q = (Math.PI * R) / 2;
  const len = 2 * sx + 2 * sy + 4 * q;
  const cw = Math.round((w + pad * 2) * dpr);
  const half = lw / 2;
  const aa = 0.75 / dpr;
  const at: number[] = [];
  const pos: number[] = [];
  const cov: number[] = [];
  const scan = (fromX: number, toX: number, fromY: number, toY: number) => {
    for (let py = Math.floor((fromY + pad) * dpr); py < Math.ceil((toY + pad) * dpr); py++) {
      for (let px = Math.floor((fromX + pad) * dpr); px < Math.ceil((toX + pad) * dpr); px++) {
        const x = (px + 0.5) / dpr - pad;
        const y = (py + 0.5) / dpr - pad;
        const cx = Math.min(x1, Math.max(x0, x));
        const cy = Math.min(y1, Math.max(y0, y));
        const vx = x - cx;
        const vy = y - cy;
        const dist = Math.hypot(vx, vy) - R;
        const c = Math.min(1, Math.max(0, (half - Math.abs(dist)) / aa + 0.5));
        if (c <= 0 || (!vx && !vy)) continue;
        let s: number;
        if (x >= x0 && x <= x1) s = vy < 0 ? x - x0 : 2 * q + sx + sy + (x1 - x);
        else if (y >= y0 && y <= y1) s = vx > 0 ? sx + q + (y - y0) : 2 * sx + sy + 3 * q + (y1 - y);
        else if (vx > 0) s = vy < 0 ? sx + R * Math.atan2(vx, -vy) : sx + q + sy + R * Math.atan2(vy, vx);
        else s = vy > 0 ? 2 * sx + sy + 2 * q + R * Math.atan2(-vx, vy) : 2 * sx + 2 * sy + 3 * q + R * Math.atan2(-vy, -vx);
        at.push(py * cw + px);
        pos.push((s / len) * n);
        cov.push(c);
      }
    }
  };
  const m = half + 1;
  /* the four strips the stroke can touch: top, bottom, then the sides between them */
  scan(-m + inset, w - inset + m, inset - m, inset + R + m);
  scan(-m + inset, w - inset + m, h - inset - R - m, h - inset + m);
  scan(inset - m, inset + R + m, inset + R + m, h - inset - R - m);
  scan(w - inset - R - m, w - inset + m, inset + R + m, h - inset - R - m);
  return { band: { at: Uint32Array.from(at), pos: Float32Array.from(pos), cov: Float32Array.from(cov) }, len };
}

export function createEdgePainter(cv: EdgeCanvases, host: HTMLElement, opts: EdgeOptions): EdgePainter {
  const ctx = cv.rim.getContext("2d")!;
  const copies = [cv.haze, cv.bloom, cv.glow].map((c) => c.getContext("2d")!);
  const bands = expandBands(resolveColors(host, opts.colors));
  const [core] = resolveColors(host, [opts.core]);
  const nb = bands.length;
  /* per channel sum, so every band lit at once lands exactly on the core color */
  const norm: RGB = [0, 1, 2].map((c) => bands.reduce((s, b) => s + b[c], 0) / Math.max(0.05, core[c])) as RGB;
  const { bias, soft, gain, level } = EDGE_FIELD;
  /* a filament is only what rises above the resting field, so unlit stretches of the rim go dark */
  const v0 = 1 / (1 + Math.exp(-bias / soft));
  const last = bands[nb - 1];
  const hair = `rgba(${[0, 1, 2].map((c) => Math.round(((last[c] + core[c]) / 2) * 255)).join(",")},${HAIR})`;
  let radius = 0;
  const modes = edgeModes();
  const maxC = modes.reduce((m, [c]) => Math.max(m, c), 0);
  const ar = new Float32Array(maxC + 1);
  const ai = new Float32Array(maxC + 1);
  let w = 0;
  let pad = 0;
  let dpr = 1;
  let n = 0;
  let rimLen = 1;
  let boxH = 0;
  let band: Band = { at: new Uint32Array(0), pos: new Float32Array(0), cov: new Float32Array(0) };
  let image: ImageData | null = null;
  let cosT = new Float32Array(0);
  let sinT = new Float32Array(0);
  let field = new Float32Array(0);
  let rgb = new Float32Array(0);
  const streak = document.createElement("canvas");
  const sctx = streak.getContext("2d")!;
  const line = document.createElement("canvas");
  const lctx = line.getContext("2d")!;
  let lineImage: ImageData | null = null;

  const resize = (nw: number, nh: number, nr: number, npad: number, nd: number) => {
    w = nw;
    radius = nr;
    pad = npad;
    dpr = nd;
    for (const c of [cv.haze, cv.bloom, cv.glow, cv.rim]) {
      c.width = Math.max(1, Math.round((w + pad * 2) * dpr));
      c.height = Math.max(1, Math.round((nh + pad * 2) * dpr));
    }
    boxH = nh;
    const perimeter = 2 * (w + nh) - (8 - 2 * Math.PI) * Math.max(0, radius - opts.width / 2);
    n = Math.max(16, Math.round(perimeter / STEP));
    const geo = rimBand(w, nh, radius, opts.width / 2, opts.width, pad, dpr, n);
    band = geo.band;
    rimLen = geo.len;
    image = ctx.createImageData(cv.rim.width, cv.rim.height);
    cosT = new Float32Array((maxC + 1) * n);
    sinT = new Float32Array((maxC + 1) * n);
    for (let c = 0; c <= maxC; c++) {
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * c * i) / n;
        cosT[c * n + i] = Math.cos(a);
        sinT[c * n + i] = Math.sin(a);
      }
    }
    field = new Float32Array(n);
    rgb = new Float32Array(n * 3);
    streak.width = cv.rim.width;
    line.width = cv.rim.width;
    line.height = 1;
    lineImage = lctx.createImageData(line.width, 1);
    streak.height = Math.max(1, Math.round(Math.min(pad, opts.spread * STREAK_REACH) * dpr));
  };

  /* rays off the long edges where the light has split into color: the edge's samples, weighted by chroma squared so white runs stay smooth, stretched outward per pixel and fading */
  const streaks = (c: CanvasRenderingContext2D) => {
    const h = streak.height;
    if (h < 2 || !lineImage) return;
    const R = Math.max(0, radius - opts.width / 2);
    const x0 = opts.width / 2 + R;
    const x1 = w - opts.width / 2 - R;
    const side = boxH - opts.width - 2 * R;
    const fade = sctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "#000");
    fade.addColorStop(0.3, "rgba(0,0,0,0.4)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    const px = lineImage.data;
    for (let e = 0; e < 2; e++) {
      for (let i = 0; i < line.width; i++) {
        const x = (i + 0.5) / dpr - pad;
        const cx = Math.min(x1, Math.max(x0, x));
        const s = e ? x1 - x0 + side + Math.PI * R + (x1 - cx) : cx - x0;
        const j = Math.floor((s / rimLen) * n) % n;
        const r = rgb[j * 3];
        const g = rgb[j * 3 + 1];
        const b = rgb[j * 3 + 2];
        const hi = Math.max(r, g, b, 1e-4);
        const ch = (hi - Math.min(r, g, b)) / hi;
        const corner = Math.max(0, 1 - Math.max(x0 - x, x - x1, 0) / Math.max(1, R));
        const o = i * 4;
        px[o] = (r / hi) * 255;
        px[o + 1] = (g / hi) * 255;
        px[o + 2] = (b / hi) * 255;
        px[o + 3] = Math.min(1, STREAK * hi * ch * ch * corner) * 255;
      }
      lctx.putImageData(lineImage, 0, 0);
      sctx.globalCompositeOperation = "copy";
      sctx.drawImage(line, 0, 0, line.width, 1, 0, 0, streak.width, h);
      sctx.globalCompositeOperation = "destination-in";
      sctx.fillStyle = fade;
      sctx.fillRect(0, 0, streak.width, h);
      c.save();
      c.globalCompositeOperation = "lighter";
      c.translate(0, Math.round((e ? pad + boxH - opts.width / 2 : pad + opts.width / 2) * dpr));
      c.scale(1, e ? 1 : -1);
      c.drawImage(streak, 0, 0);
      c.restore();
    }
  };

  const draw = (phase: number, k: number) => {
    if (!n || !w || !image) return;
    /* field(u) = bias + Re sum C[c, m] e^(i 2pi (c u - m phase)), folded into one complex amplitude per c */
    ar.fill(0);
    ai.fill(0);
    for (const [c, m, re, im] of modes) {
      const t = -2 * Math.PI * m * phase;
      const ct = Math.cos(t);
      const st = Math.sin(t);
      ar[c] += re * ct - im * st;
      ai[c] += re * st + im * ct;
    }
    for (let i = 0; i < n; i++) {
      let f = bias;
      for (let c = 0; c <= maxC; c++) f += ar[c] * cosT[c * n + i] - ai[c] * sinT[c * n + i];
      field[i] = f;
    }
    /* each band reads the field shifted along the rim: the leading color runs ahead, the trailing one lags */
    const mid = (nb - 1) / 2;
    const stepPx = opts.split / SUB / (rimLen / n);
    const g = gain * Math.max(0, k);
    for (let i = 0; i < n; i++) {
      let r = 0;
      let gg = 0;
      let b = 0;
      for (let j = 0; j < nb; j++) {
        let p = i + (j - mid) * stepPx;
        p = ((p % n) + n) % n;
        const i0 = Math.floor(p);
        const fr = p - i0;
        const f = field[i0] * (1 - fr) + field[(i0 + 1) % n] * fr;
        const v = Math.max(0, 1 / (1 + Math.exp(-f / soft)) - v0) / (1 - v0);
        r += bands[j][0] * v;
        gg += bands[j][1] * v;
        b += bands[j][2] * v;
      }
      rgb[i * 3] = Math.min(1, (r / norm[0]) * g) * level * core[0];
      rgb[i * 3 + 1] = Math.min(1, (gg / norm[1]) * g) * level * core[1];
      rgb[i * 3 + 2] = Math.min(1, (b / norm[2]) * g) * level * core[2];
    }

    /* paint the stroke pixels straight from the samples, so the filament has no seams */
    const data = image.data;
    for (let k = 0; k < band.at.length; k++) {
      const p = band.pos[k];
      const i0 = Math.floor(p) % n;
      const i1 = (i0 + 1) % n;
      const fr = p - Math.floor(p);
      const r = rgb[i0 * 3] * (1 - fr) + rgb[i1 * 3] * fr;
      const gg = rgb[i0 * 3 + 1] * (1 - fr) + rgb[i1 * 3 + 1] * fr;
      const b = rgb[i0 * 3 + 2] * (1 - fr) + rgb[i1 * 3 + 2] * fr;
      const a = Math.max(r, gg, b, 1e-4);
      const o = band.at[k] * 4;
      data[o] = (r / a) * 255;
      data[o + 1] = (gg / a) * 255;
      data[o + 2] = (b / a) * 255;
      data[o + 3] = a * band.cov[k] * 255;
    }
    ctx.putImageData(image, 0, 0);
    /* the glow layers are copies of the filament, each blurred by CSS */
    const smear = HAZE_SMEAR * opts.width * dpr;
    copies.forEach((c, i) => {
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = i === 1 ? BLOOM : 1;
      for (const [dx, dy] of i ? SMEAR_DIRS.slice(0, 1) : SMEAR_DIRS) c.drawImage(cv.rim, dx * smear, dy * smear);
      c.globalAlpha = 1;
    });
    streaks(copies[1]);
    /* a faint hairline keeps the unlit rim readable against the face, under the filament */
    if (HAIR > 0) {
      const lw = Math.max(1, dpr) / dpr;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.globalCompositeOperation = "destination-over";
      ctx.strokeStyle = hair;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.roundRect(pad + lw / 2, pad + lw / 2, w - lw, boxH - lw, Math.max(0, radius - lw / 2));
      ctx.stroke();
      ctx.restore();
    }
  };

  return { resize, draw };
}
