// hx:server-safe browser APIs are touched only inside functions called from effects
/**
 * Dot-matrix spectrum painter for Spectrum shape="dots": an LED panel of tiny square cells on the bottom edge.
 * A soft mound rises with a 0..1 level (listening), a flat packet sweeps the edge (thinking), cells stream in and streak off,
 * and a pointer pulls a narrow fountain of cells up toward itself.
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

/** Per-frame extras on top of the level */
export interface DotsFrame {
  /** Pointer in CSS px from the canvas top left, k the 0..1 pull; lit cells climb from the mound toward it */
  pointer?: { x: number; y: number; k: number };
  /** 0 the mound follows the level, 1 a packet sweeping back and forth along the edge */
  scan?: number;
  /** Below 0 cells stream in (-1 not started), 0 settled, above 0 they streak off (1 gone) */
  travel?: number;
  /** 0..1 x the streaks come from and leave toward */
  origin?: number;
}

export interface DotsPainter {
  resize: (w: number, h: number, dpr: number) => void;
  /** Draws one frame; level is the smoothed 0..1 loudness, t the clock in seconds, center the 0..1 x of the mound */
  draw: (level: number, t: number, center?: number, frame?: DotsFrame) => void;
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
/** Integer hash in 0..1 for lattice cells; avoids the stripes a sine hash leaves along rows and columns */
const ihash = (a: number, b: number, c: number) => {
  let x = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const smooth = (a: number, b: number, x: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const frac = (n: number) => n - Math.floor(n);

/** Pitch over cell edge (3 px cells on a 4 px pitch in the reference) */
const PITCH = 1.33;
/** Each cell re-rolls this often per second on its own phase, so the panel shimmers instead of flashing */
const TWINKLE = 11;
/** Seconds per scan pass at speed 1 */
const SCAN_PASS = 2.4;
/** Mound gaussian width as a share of the surface width */
const SIGMA = 0.22;

export function createDotsPainter(canvas: HTMLCanvasElement, host: HTMLElement, opts: DotsOptions): DotsPainter {
  const ctx = canvas.getContext("2d")!;
  const lut = sampleColors(host, opts.colors);
  const bloom = document.createElement("canvas");
  const bctx = bloom.getContext("2d")!;
  let w = 0;
  let h = 0;
  let dpr = 1;

  const resize = (nw: number, nh: number, nd: number) => {
    w = nw;
    h = nh;
    dpr = nd;
    canvas.width = bloom.width = Math.max(1, Math.round(w * dpr));
    canvas.height = bloom.height = Math.max(1, Math.round(h * dpr));
  };

  /** rgb of the palette at 0..1 (wraps), mixed toward white by hot */
  const rgb = (p: number, hot: number) => {
    const ci = ((frac(p) * (LUT - 1)) | 0) * 4;
    const r = lut[ci] + (255 - lut[ci]) * hot;
    const g = lut[ci + 1] + (255 - lut[ci + 1]) * hot;
    const b = lut[ci + 2] + (255 - lut[ci + 2]) * hot;
    return `${r | 0},${g | 0},${b | 0}`;
  };

  const draw = (level: number, t: number, center = 0.5, f: DotsFrame = {}) => {
    level = clamp01(level);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const travel = f.travel ?? 0;
    if (travel >= 1 || w <= 0 || h <= 0) return;
    const cell = opts.cell;
    const pitch = cell * PITCH;
    const cols = Math.floor(w / pitch);
    const rows = Math.floor(h / pitch);
    const x0 = (w - cols * pitch) / 2 + (pitch - cell) / 2;
    const k = Math.min(1, opts.intensity);
    const scan = clamp01(f.scan ?? 0);
    const listen = 1 - scan;
    const peak = opts.height / pitch;
    /* scan: a wide flat packet that rides an eased ping-pong from edge to edge; its speed follows the hue drift */
    const ph = ((t * opts.drift * 8.3) / SCAN_PASS) % 2;
    const pp = ph < 1 ? ph : 2 - ph;
    const sx = pp * pp * (3 - 2 * pp);
    const half = 0.24;
    const pc = half - 0.03 + sx * (1 - 2 * half + 0.06);
    const ptr = f.pointer && f.pointer.k > 0.01 ? f.pointer : null;
    const pRow = ptr ? (h - ptr.y) / pitch - 2 : 0;
    const ox = (f.origin ?? 0.9) * w;
    const enter = travel < 0 ? 1 + travel : 1;
    const leave = travel > 0 ? travel : 0;
    const moving = travel !== 0;
    const drift = t * opts.drift;
    /* the light grows while streaming in and sinks before streaking off */
    const grow = enter < 1 ? smooth(0.2, 1, enter) : 1 - 0.7 * smooth(0, 0.3, leave);
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5) / cols;
      const x = x0 + i * pitch;
      /* listening: a gaussian mound with a slow wobbly outline, plus a sparse hem that runs out almost to both corners */
      const env = Math.exp(-(((u - center) / SIGMA) ** 2));
      const hem = smooth(0.44, 0.24, Math.abs(u - center)) * smooth(0.03, 0.1, Math.min(u, 1 - u));
      const wob = 0.9 + 0.1 * Math.sin(t * 3.7 + u * 6.1) * Math.sin(t * 1.3 - u * 3.7) + 0.08 * (hash(i, Math.floor(t * 6)) - 0.5);
      const mound = level * env * peak * wob;
      /* thinking: a wide flat-topped packet whose ends fall off over a few cells */
      const du = Math.abs(u - pc);
      const pkt = smooth(half + 0.05, half - 0.07, du);
      const pktH = pkt * 0.68 * peak * (0.9 + 0.1 * Math.sin(u * 37 + t * 5));
      const colH = (listen * mound + scan * pktH) * grow;
      const env2 = listen * env + scan * pkt;
      const hemK = listen * hem + scan * 0.3;
      const pull = ptr ? ptr.k * smooth(cell * 9, cell * 6, Math.abs(x + cell / 2 - ptr.x)) : 0;
      const fountainTop = pull > 0.03 ? Math.min(pRow, colH + 9 * ptr!.k) : 0;
      const top = Math.min(rows, Math.ceil(Math.max(colH + 2, 2, fountainTop)));
      /* hue runs along x and drifts; thinking cools toward the violet-blue-cyan stretch of the palette */
      const hueX = listen * (u * 0.9 + drift) + scan * (0.76 + 0.08 * Math.sin((u - pc) * 9 + t * 1.5));
      for (let j = 0; j < top; j++) {
        const roll = Math.floor(t * TWINKLE + ihash(i, j, 7) * 13);
        const r1 = ihash(i, j, roll);
        const checker = (i + j) & 1;
        const fromTop = colH - j;
        let on = false;
        let tip = 0;
        if (fromTop > 3.2) on = r1 < 0.96;
        /* the top few rows of the light weave into a checkerboard */
        else if (fromTop > 0) on = r1 < (checker ? 0.92 : 0.1 + 0.25 * (fromTop / 3.2));
        else if (fromTop > -1.5) on = checker === 1 && r1 < 0.28 * env2;
        if (!on && j < 2) on = r1 < hemK * (j === 0 ? 0.35 + 0.5 * checker : 0.25 * checker);
        if (!on && pull > 0.03 && j >= colH && j <= fountainTop) {
          /* pointer fountain: a sparse cone of cells that narrows toward the pointer */
          const q = clamp01((j - colH) / Math.max(1, fountainTop - colH));
          const reach = cell * (10 - 4.5 * q);
          const cone = smooth(reach, reach * 0.35, Math.abs(x + cell / 2 - ptr!.x));
          on = r1 < 0.4 * ptr!.k * cone * (1 - 0.5 * q);
          tip = on ? q : 0;
        }
        let y = h - (j + 1) * pitch + (pitch - cell);
        if (!on) {
          /* ghost lattice: unlit LEDs as faint pin points under and around the light */
          if (!moving && j < Math.max(colH + 4, 6) && (env2 > 0.04 || j < 2)) {
            const g = 0.12 * k * (0.35 + 0.65 * Math.min(1, env2 * 1.5));
            const d = cell * 0.38;
            ctx.fillStyle = `rgba(${rgb(hueX + j * 0.02, 0.55)},${g.toFixed(3)})`;
            ctx.fillRect(x + (cell - d) / 2, y + (cell - d) / 2, d, d);
          }
          continue;
        }
        const q = j / Math.max(1, colH);
        /* the core of the mound goes pastel-white; the foot, the woven top and the tips stay saturated */
        const hot = (0.1 + 0.55 * env2 * env2 * smooth(0.08, 0.4, q) * smooth(0.95, 0.55, q)) * (1 - 0.3 * scan) * (1 - tip);
        const color = rgb(hueX - Math.min(j, colH + 2) * (0.028 * listen + 0.05 * scan), hot);
        let a = (0.82 + 0.18 * ihash(j, roll, i + 101)) * k * (fromTop > 0 ? 1 : 0.85);
        let px = x;
        if (moving) {
          /* only some cells travel as streaks (a bright head with a thin slanted line behind it); the rest fade in place */
          const streaker = ihash(i, j, 5) < (enter < 1 ? 0.45 : 0.25);
          const d = ihash(i, j, 9) * 0.35;
          const slope = (ihash(j, i, 11) - 0.35) * 0.34;
          let p = 0;
          let len = 0;
          if (enter < 1) {
            if (!streaker) {
              a *= smooth(0.55, 0.95, enter);
            } else {
              /* fly in from the button side and decelerate onto the cell */
              p = clamp01((enter - d) / 0.6);
              if (p <= 0) continue;
              const e = 1 - (1 - p) ** 3;
              const from = ox + (ihash(i, j, 13) - 0.5) * w * 0.08;
              px = from + (x - from) * e;
              len = Math.min(Math.abs(from - px), w * 0.14) * (1 - p * p);
              y += (px - x) * slope;
              a *= Math.min(1, p * 3);
            }
          } else if (!streaker) {
            a *= 1 - smooth(0.05, 0.35, leave);
          } else {
            /* streak off past the button, accelerating and fading */
            p = clamp01((leave - 0.12 - d) / 0.55);
            if (p >= 1) continue;
            const e = p * p;
            px = x + (ox + w * 0.06 - x) * e;
            len = Math.min(px - x, w * 0.11);
            y -= (px - x) * Math.abs(slope);
            a *= 1 - p ** 3;
          }
          if (a <= 0.01) continue;
          if (len > 1) {
            const dir = enter < 1 ? 1 : -1;
            ctx.strokeStyle = `rgba(${color},${(a * 0.6).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.6, cell * 0.3);
            ctx.beginPath();
            ctx.moveTo(px + cell / 2, y + cell / 2);
            ctx.lineTo(px + cell / 2 + dir * len, y + cell / 2 + (enter < 1 ? -1 : 1) * Math.abs(slope) * len);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
        ctx.fillRect(px, y, cell, cell);
      }
    }
    if (k <= 0) return;
    /* bloom: the lit layer blurred behind itself, a tight halo and a wide haze that tints the surface */
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, bloom.width, bloom.height);
    bctx.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = "destination-over";
    ctx.globalAlpha = 0.8 * k;
    ctx.filter = `blur(${(cell * 4.5 * dpr).toFixed(1)}px)`;
    ctx.drawImage(bloom, 0, 0);
    /* light adds up: the tight halo brightens the cells and fills the gaps between neighbours */
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.55 * k;
    ctx.filter = `blur(${(cell * 0.8 * dpr).toFixed(1)}px)`;
    ctx.drawImage(bloom, 0, 0);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  return { resize, draw };
}
