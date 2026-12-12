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
/** Mound half width as a share of the surface width, and how flat its top is (2 is a gaussian) */
const SPAN = 0.27;
const FLAT = 2.6;
/** Palette rings per surface width and per second at speed 1: the colors slide right across the mound */
const HUE_X = 1.6;
const HUE_T = 0.22;
/** Thinking: seconds per pass at speed 1, and how long the tail lags the head */
const PASS = 0.9;
const LAG = 0.22;

/** Thinking packet center 0..1 at tau seconds after the sweep started: it leaves the mound to the right, then
 * runs edge to edge, resting at each end about half the time */
function sweep(tau: number) {
  const ph = frac((tau - 0.7) / (2 * PASS));
  const tri = 1 - 2 * Math.min(ph, 1 - ph);
  const x = smooth(0.25, 0.75, tri);
  return 0.5 + (x - 0.5) * smooth(0, 0.25, tau);
}

/** When the current thinking sweep began, per canvas, so a painter rebuilt mid-sweep (resize, new colors) keeps its phase */
const sweepFrom = new WeakMap<HTMLCanvasElement, number>();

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

  const at = (p: number, o: number) => lut[((frac(p) * (LUT - 1)) | 0) * 4 + o];
  /** Palette at p, pulled toward the palette at pw by warm, then toward white by hot */
  const rgb = (p: number, hot: number, pw = 0, warm = 0) => {
    let s = "";
    for (let o = 0; o < 3; o++) {
      const c = at(p, o) + (at(pw, o) - at(p, o)) * warm;
      s += `${(c + (255 - c) * hot) | 0}${o < 2 ? "," : ""}`;
    }
    return s;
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
    const pace = opts.drift / 0.12;
    /* thinking: the head runs ahead and the tail catches up, so the packet stretches while it moves and bunches at the ends */
    if (scan > 0.02 && !sweepFrom.has(canvas)) sweepFrom.set(canvas, t);
    if (scan <= 0.02) sweepFrom.delete(canvas);
    const tau = Math.max(0, t - (sweepFrom.get(canvas) ?? t)) * pace;
    const head = 0.12 + 0.76 * sweep(tau);
    const tail = 0.12 + 0.76 * sweep(Math.max(0, tau - LAG));
    const pa = Math.min(head, tail) - 0.13;
    const pb = Math.max(head, tail) + 0.13;
    const toRight = head >= tail;
    const ptr = f.pointer && f.pointer.k > 0.01 ? f.pointer : null;
    const ox = (f.origin ?? 0.9) * w;
    const enter = travel < 0 ? 1 + travel : 1;
    const leave = travel > 0 ? travel : 0;
    const moving = travel !== 0;
    const hueT = t * opts.drift * (HUE_T / 0.12);
    const lv = level ** 0.6;
    /* the light grows while streaming in and sinks before streaking off */
    const grow = enter < 1 ? smooth(0.2, 1, enter) : 1 - 0.7 * smooth(0, 0.3, leave);
    const moundAt = (u: number) => Math.exp(-((Math.abs(u - center) / SPAN) ** FLAT));
    /* pointer fountain: a sparse warm cloud about 60 px wide that climbs ~half the mound's height above it */
    const pu = ptr ? clamp01(ptr.x / w) : 0;
    const fBase = ptr ? peak * lv * moundAt(pu) * listen * grow : 0;
    const fTop = ptr ? Math.min((h - ptr.y) / pitch - 2, fBase + Math.max(6, fBase * 0.9 + 2) * ptr.k) : 0;
    const fHalf = Math.max(6, 44 / pitch);
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5) / cols;
      const x = x0 + i * pitch;
      /* listening: a flat-topped mound with a slow wobbly outline, plus a sparse hem that runs out almost to both corners */
      const env = moundAt(u);
      const hem = smooth(0.46, 0.26, Math.abs(u - center)) * smooth(0.03, 0.1, Math.min(u, 1 - u));
      const wob = 0.9 + 0.1 * Math.sin(t * 3.7 + u * 6.1) * Math.sin(t * 1.3 - u * 3.7) + 0.08 * (hash(i, Math.floor(t * 6)) - 0.5);
      const mound = lv * env * peak * wob;
      /* thinking: a flat packet with soft ends */
      const pkt = smooth(pa - 0.04, pa + 0.02, u) * smooth(pb + 0.04, pb - 0.02, u);
      const front = clamp01((u - pa) / Math.max(0.05, pb - pa));
      const pktH = pkt * 0.52 * peak * (0.9 + 0.1 * Math.sin(u * 37 + t * 5));
      const colH = (listen * mound + scan * pktH) * grow;
      const env2 = listen * env + scan * pkt;
      const hemK = listen * hem + scan * 0.32;
      const dx = ptr ? Math.abs(x + cell / 2 - ptr.x) / pitch : 99;
      const inFount = ptr !== null && dx < fHalf && !moving;
      const top = Math.min(rows, Math.ceil(Math.max(colH + 2, 2, inFount ? fTop : 0)));
      /* colors slide right through the palette along the base; the upper rows warm toward orange and red */
      const pBase = hueT - HUE_X * u + 0.08 * Math.sin(u * 7.3 - t * 1.1);
      const pWarm = 0.1 + 0.05 * Math.sin(u * 9 + t * 0.7);
      const pScan = 0.71 - 0.07 * front - 0.22 * smooth(0.7, 1, toRight ? front : 1 - front);
      for (let j = 0; j < top; j++) {
        const roll = Math.floor(t * TWINKLE + ihash(i, j, 7) * 13);
        const r1 = ihash(i, j, roll);
        const checker = (i + j) & 1;
        const fromTop = colH - j;
        let on = false;
        let spray = false;
        if (fromTop > 3.2) on = r1 < 0.96;
        /* the top few rows of the light weave into a checkerboard */
        else if (fromTop > 0) on = r1 < (checker ? 0.92 : 0.1 + 0.25 * (fromTop / 3.2));
        else if (fromTop > -1.5) on = checker === 1 && r1 < 0.28 * env2;
        if (!on && j < 2) on = r1 < hemK * (j === 0 ? 0.35 + 0.5 * checker : 0.25 * checker);
        if (!on && inFount && j >= colH - 1 && j <= fTop) {
          const q = clamp01((j - fBase) / Math.max(1, fTop - fBase));
          const cone = smooth(fHalf * (1 - 0.35 * q), fHalf * (0.45 - 0.3 * q), dx);
          on = spray = r1 < ptr!.k * cone * (0.3 - 0.14 * q);
        }
        let y = h - (j + 1) * pitch + (pitch - cell);
        if (!on) {
          /* ghost lattice: unlit LEDs as faint pin points under and around the light */
          if (!moving && j < Math.max(colH + 4, 6) && (env2 > 0.04 || j < 2)) {
            const g = 0.12 * k * (0.35 + 0.65 * Math.min(1, env2 * 1.5));
            const d = cell * 0.38;
            ctx.fillStyle = `rgba(${rgb(pBase, 0.55)},${g.toFixed(3)})`;
            ctx.fillRect(x + (cell - d) / 2, y + (cell - d) / 2, d, d);
          }
          continue;
        }
        const q = j / Math.max(1, colH);
        let color: string;
        if (spray) {
          /* fountain cells: red, orange and the odd peach-white spark */
          const r2 = ihash(i, j, roll + 31);
          color = rgb(0.02 + 0.14 * r2, r2 > 0.72 ? 0.55 : 0.1);
        } else {
          /* listening: the core goes pink-white, the foot stays saturated, the top warms; thinking: cyan body, pink crest, violet head */
          const hot = 0.08 + 0.58 * env2 * smooth(0.08, 0.3, q) * smooth(0.8, 0.5, q);
          const warm = smooth(0.38, 0.75, q) * 0.9 * smooth(3.5, 7, colH);
          const lc = rgb(pBase - 0.02 * j, hot, pWarm, warm);
          color = scan < 0.01 ? lc : rgb(pScan, 0.15 * pkt, 0.29, fromTop < 1 && pkt > 0.3 ? 0.85 : 0);
          if (scan > 0.01 && scan < 0.99) {
            const a1 = lc.split(",").map(Number);
            const a2 = color.split(",").map(Number);
            color = a1.map((c, n) => (c + (a2[n] - c) * scan) | 0).join(",");
          }
        }
        let a = (0.82 + 0.18 * ihash(j, roll, i + 101)) * k * (fromTop > 0 || spray ? 1 : 0.85);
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
