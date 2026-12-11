// HoldButton 的点阵画法: 颜色从 CSS 变量解析成 RGB, 按时间线逐格画到 canvas
// hx:server-safe 只在函数里碰 document 与 canvas, 由组件在浏览器端调用

import { segmentLook, threshold, type Grid, type HoldTiming, type Timeline } from "./model";

type RGB = readonly [number, number, number, number];

export interface Palette {
  bright: RGB;
  dim: RGB;
  solid: RGB;
  gapOn: RGB;
  hot: RGB;
  track: RGB;
  trackAlt: RGB;
  gapOff: RGB;
  bar: RGB;
}

/** 颜色全部取 CSS 变量, 没设时从令牌按 oklch 推出来; tone 是令牌名 */
function expressions(tone: string): Record<keyof Palette, string> {
  const c = `var(--hx-hold-color, var(--${tone}))`;
  const t = "var(--hx-hold-track, color-mix(in oklch, var(--foreground) 10%, var(--card)))";
  return {
    bright: c,
    // 只降亮度不降彩度, 暗格仍是饱和的红
    dim: `oklch(from ${c} calc(l - 0.15) c h)`,
    solid: `oklch(from ${c} calc(l - 0.08) c h)`,
    gapOn: `oklch(from ${c} calc(l * 0.45) calc(c * 0.6) h)`,
    hot: `var(--hx-hold-hot, color-mix(in oklch, ${c} 55%, white))`,
    track: t,
    trackAlt: `color-mix(in oklch, ${t} 96%, var(--foreground))`,
    gapOff: `color-mix(in oklch, ${t} 55%, var(--card))`,
    bar: `color-mix(in oklch, ${t} 30%, var(--card))`,
  };
}

let swatch: CanvasRenderingContext2D | null = null;

/** probe 是按钮里一个隐藏元素, 继承按钮所在处的变量与主题 */
export function resolvePalette(probe: HTMLElement, tone: string): Palette {
  swatch ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const out = {} as Record<keyof Palette, RGB>;
  for (const [key, expr] of Object.entries(expressions(tone)) as [keyof Palette, string][]) {
    probe.style.color = expr;
    let rgb: RGB = [0, 0, 0, 1];
    if (swatch) {
      swatch.fillStyle = "#000";
      swatch.fillStyle = getComputedStyle(probe).color;
      swatch.clearRect(0, 0, 1, 1);
      swatch.fillRect(0, 0, 1, 1);
      const d = swatch.getImageData(0, 0, 1, 1).data;
      rgb = [d[0], d[1], d[2], d[3] / 255];
    }
    out[key] = rgb;
  }
  return out;
}

// 半透明的令牌 (如 foreground 10% 叠 transparent) 保留透明度
const mix = (a: RGB, b: RGB, k: number) => `rgb(${a.map((v, i) => v + (b[i] - v) * k).join(" ")})`.replace(/ ([\d.]+)\)$/, " / $1)");
const css = (a: RGB) => mix(a, a, 0);

export interface Surface {
  ctx: CanvasRenderingContext2D;
  /** 设备像素 */
  w: number;
  h: number;
  dpr: number;
  radius: number;
  grid: Grid;
}

export function paint(s: Surface, tl: Timeline, now: number, timing: HoldTiming, p: Palette) {
  const { ctx, w, h, dpr, grid } = s;
  const { cols, rows, segOf } = grid;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, s.radius * dpr);
  ctx.clip();
  ctx.fillStyle = css(p.bar);
  ctx.fillRect(0, 0, w, h);
  // 格缝: 2x 屏上 1 设备像素, 格距大时按比例加宽
  const pitch = w / cols;
  const gap = Math.max(1, Math.round(pitch * 0.17));
  const inset = gap >> 1;
  const track = [css(p.track), css(p.trackAlt)];
  const gapOn = css(p.gapOn);
  const xe = (c: number) => Math.round((c * w) / cols);
  const ye = (r: number) => Math.round((r * h) / rows);
  const looks = new Map<number, ReturnType<typeof segmentLook>>();
  for (let c = 0; c < cols; c++) {
    const seg = segOf[c];
    if (seg < 0) continue;
    let look = looks.get(seg);
    if (!look) { look = segmentLook(tl, seg, now, timing); looks.set(seg, look); }
    const x0 = xe(c);
    const cw = xe(c + 1) - x0;
    ctx.fillStyle = look.cover >= 1 ? (look.heat > 0 ? mix(p.gapOn, p.hot, look.heat * 0.25) : gapOn) : mix(p.gapOff, p.gapOn, look.cover * 0.4);
    ctx.fillRect(x0, 0, cw, h);
    const lit = look.solid ? mix(p.solid, p.hot, look.heat) : "";
    const litA = look.solid ? lit : mix(p.bright, p.hot, look.heat);
    const litB = look.solid ? lit : mix(p.dim, p.hot, look.heat);
    for (let r = 0; r < rows; r++) {
      const y0 = ye(r);
      const odd = (c + r) & 1;
      const on = look.cover > 0 && threshold(c, r, tl.ragged) < look.cover;
      ctx.fillStyle = on ? (odd ? litB : litA) : track[odd];
      ctx.fillRect(x0 + inset, y0 + inset, cw - gap, ye(r + 1) - y0 - gap);
    }
  }
  ctx.restore();
}
