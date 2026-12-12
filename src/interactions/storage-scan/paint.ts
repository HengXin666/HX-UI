// StorageScan bar painter: dot-matrix blocks with per-column heat, a dissolving edge and sparks

export type RGB = readonly [number, number, number];

export interface BarSegment {
  x0: number;
  x1: number;
  rgb: RGB;
  /** Alpha multiplier, 1 normal, lower when another category is focused */
  dim: number;
  /** 0..1 extra lit cells on the focused block */
  boost: number;
}

export interface BarLook {
  pitch: number;
  cell: number;
  radius: number;
  density: number;
  twinkle: number;
  sparks: number;
  /** Seconds a freshly filled column takes to cool to 1/e */
  cooldown: number;
  hot: RGB;
  track: RGB;
  trackAlpha: number;
}

export interface BarFrame {
  w: number;
  h: number;
  t: number;
  dt: number;
  segs: readonly BarSegment[];
  /** Index into segs of the block being cleaned, -1 for none */
  cleaning: number;
  /** Shrink of the cleaned block since last frame, px */
  shrink: number;
  /** Still frame: no twinkle, no sparks, no heat */
  still: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  fill: string;
  s: number;
}

export interface BarState {
  born: Float64Array;
  sparks: Spark[];
  primed: boolean;
}

const MAX_SPARKS = 900;

export const createBarState = (): BarState => ({
  born: new Float64Array(0),
  sparks: [],
  primed: false,
});

/** Stable hash of a cell and a roll counter, 0..1 */
function hash(c: number, r: number, k: number) {
  let h = (c * 374761393 + r * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const mix = (a: RGB, b: RGB, m: number): RGB => [
  a[0] + (b[0] - a[0]) * m,
  a[1] + (b[1] - a[1]) * m,
  a[2] + (b[2] - a[2]) * m,
];
const rgba = (c: RGB, a: number) =>
  `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a.toFixed(3)})`;

/** Resting share of lit cells per row: a bright top row, a lit floor, sparse dust between */
function rowRest(r: number, rows: number) {
  const e = Math.min(r, rows - 1 - r);
  if (e === 0) return 0.95;
  if (e === 1) return 0.5;
  return 0.22 + 0.14 / e;
}

const HEAT_STEPS = 6;
const LIT_ALPHA = [0.5, 0.75, 1];

export function paintBar(
  ctx: CanvasRenderingContext2D,
  st: BarState,
  f: BarFrame,
  look: BarLook,
) {
  const { w, h, t, segs } = f;
  const { pitch, cell, radius } = look;
  const cols = Math.max(1, Math.floor(w / pitch)),
    rows = Math.max(1, Math.floor(h / pitch));
  const ox = (w - cols * pitch) / 2 + pitch / 2,
    oy = (h - rows * pitch) / 2 + pitch / 2;
  if (st.born.length !== cols) {
    st.born = new Float64Array(cols).fill(-1);
    st.primed = false;
  }
  const extent = segs.reduce((m, s) => Math.max(m, s.x1), 0);
  const tau = Math.max(0.05, look.cooldown);
  const heat = new Float32Array(cols);
  for (let c = 0; c < cols; c++) {
    const covered = ox + c * pitch < extent;
    if (!covered) st.born[c] = -1;
    else if (st.born[c] < 0) st.born[c] = st.primed && !f.still ? t : -1e9;
    heat[c] = st.born[c] > -1e8 ? Math.exp(-(t - st.born[c]) / tau) : 0;
  }
  st.primed = true;

  const R = Math.min(radius, h / 2);
  const shape = () => {
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, R);
  };
  const cellPath = (x: number, y: number) =>
    ctx.rect(x - cell / 2, y - cell / 2, cell, cell);

  ctx.save();
  shape();
  ctx.clip();
  ctx.fillStyle = rgba(look.track, look.trackAlpha);
  ctx.beginPath();
  for (let c = 0; c < cols; c++) {
    const x = ox + c * pitch;
    if (x < extent) continue;
    for (let r = 0; r < rows; r++) cellPath(x, oy + r * pitch);
  }
  ctx.fill();
  ctx.restore();
  shape();
  ctx.strokeStyle = rgba(look.track, look.trackAlpha * 0.9);
  ctx.lineWidth = 1;
  ctx.stroke();

  const roll = f.still ? 0 : t * 2.4 * look.twinkle;
  const shown = segs.map((s) => s.x1 - s.x0 > 0.25);
  const first = shown.indexOf(true),
    last = shown.lastIndexOf(true);
  segs.forEach((s, si) => {
    const sw = s.x1 - s.x0;
    if (!shown[si]) return;
    const rl = si === first ? R : 0,
      rr = si === last ? Math.min(R, sw / 2) : 0;
    const path = () => {
      ctx.beginPath();
      ctx.roundRect(s.x0, 0, sw, h, [rl, rr, rr, rl]);
    };
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = rgba(s.rgb, 0.07 * s.dim);
    ctx.fillRect(s.x0, 0, sw, h);

    const edgeHot = si === f.cleaning ? s.x1 : -1;
    const styles: string[] = [];
    for (let k = 0; k <= HEAT_STEPS; k++) {
      const c = mix(s.rgb, look.hot, (k / HEAT_STEPS) ** 1.2 * 0.94);
      for (const a of LIT_ALPHA) styles.push(rgba(c, a * s.dim));
    }
    const ghost = rgba(s.rgb, 0.11 * s.dim);
    const buckets: number[][] = styles.map(() => []);
    const dark: number[] = [];
    const c0 = Math.max(0, Math.ceil((s.x0 - ox) / pitch)),
      c1 = Math.min(cols - 1, Math.ceil((s.x1 - ox) / pitch) - 1);
    for (let c = c0; c <= c1; c++) {
      let hc = heat[c];
      if (edgeHot >= 0)
        hc = Math.max(hc, 1 - (edgeHot - (ox + c * pitch)) / (pitch * 2.5));
      hc = f.still ? 0 : Math.max(0, hc);
      for (let r = 0; r < rows; r++) {
        const p = rowRest(r, rows) * look.density + hc * 0.95 + s.boost * 0.42;
        const k = r === 0 ? 0 : Math.floor(roll + hash(c, r, 99) * 8);
        const id = c * rows + r;
        if (hash(c, r, k) < p) {
          const sparkle = hash(c, r, k + 7) < 0.03 ? 0.55 : 0;
          const a =
            hc > 0.5 || r === 0 || r === rows - 1
              ? 2
              : Math.floor(hash(c, r, k + 3) * 3);
          buckets[
            Math.round(Math.max(hc, sparkle) * HEAT_STEPS) * LIT_ALPHA.length +
              a
          ].push(id);
        } else dark.push(id);
      }
    }
    const fillList = (list: number[], style: string) => {
      if (!list.length) return;
      ctx.fillStyle = style;
      ctx.beginPath();
      for (const id of list)
        cellPath(ox + Math.floor(id / rows) * pitch, oy + (id % rows) * pitch);
      ctx.fill();
    };
    fillList(dark, ghost);
    buckets.forEach((list, k) => fillList(list, styles[k]));
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(s.x0 + 0.75, 0.75, Math.max(0, sw - 1.5), h - 1.5, [
      Math.max(0, rl - 0.75),
      Math.max(0, rr - 0.75),
      Math.max(0, rr - 0.75),
      Math.max(0, rl - 0.75),
    ]);
    ctx.strokeStyle = rgba(s.rgb, 0.72 * s.dim);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    if (edgeHot >= 0 && !f.still) {
      ctx.fillStyle = rgba(look.hot, 0.9);
      ctx.fillRect(edgeHot - 1.5, 1, 1.5, h - 2);
    }
  });

  for (let i = first; i < last; i++) {
    if (!shown[i]) continue;
    const a = segs[i],
      b = segs.slice(i + 1).find((s) => s.x1 - s.x0 > 0.25);
    if (!b) continue;
    ctx.fillStyle = rgba(look.hot, 0.38 * Math.min(a.dim, b.dim));
    ctx.fillRect(a.x1 - 0.5, 1, 1, h - 2);
  }

  if (f.still) {
    st.sparks.length = 0;
    return;
  }
  const cs = segs[f.cleaning];
  if (cs && f.shrink > 0 && look.sparks > 0) {
    const n = Math.min(
      60,
      (f.shrink / pitch) * rows * 0.9 * look.sparks +
        (Math.random() < 0.6 ? 1 : 0),
    );
    for (let i = 0; i < n && st.sparks.length < MAX_SPARKS; i++) {
      const r = Math.floor(Math.random() * rows);
      st.sparks.push({
        x: cs.x1 - Math.random() * pitch * 2,
        y: oy + r * pitch,
        vx: 6 + Math.random() * 46,
        vy: -(26 + Math.random() * 110),
        age: 0,
        life: 0.45 + Math.random() * 0.9,
        fill: rgba(mix(cs.rgb, look.hot, Math.random() * 0.75), 1),
        s: Math.max(1.5, cell * (0.6 + Math.random() * 0.7)),
      });
    }
  }
  if (st.sparks.length) {
    st.sparks = st.sparks.filter((p) => {
      p.age += f.dt;
      if (p.age >= p.life) return false;
      p.vy -= 24 * f.dt;
      p.vx *= 1 - 1.2 * f.dt;
      p.x += p.vx * f.dt;
      p.y += p.vy * f.dt;
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.fill;
      ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      return true;
    });
    ctx.globalAlpha = 1;
  }
}

export const sparksAlive = (st: BarState) => st.sparks.length > 0;
