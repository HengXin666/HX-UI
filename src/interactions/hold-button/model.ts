// HoldButton 的纯逻辑: 点阵布局, 时间线, 每段在某一时刻的样子; 不碰 DOM

export type HoldPhase = "idle" | "holding" | "rewinding" | "done" | "resetting";

/** 一次动画用到的时长 (毫秒); 减弱动效时除 duration 外都是 0 */
export interface HoldTiming {
  duration: number;
  /** 一段由抖动铺满的时长 */
  dither: number;
  /** 铺满后从粉白冷却到红的时长 */
  cool: number;
  /** 松手倒回的总时长 */
  rewind: number;
  /** 完成时一道闪光扫过, 每段相隔 */
  waveStep: number;
  /** 闪光衰减时长 */
  flash: number;
  /** 复原时每段相隔 */
  resetStep: number;
  /** 复原时一段消散的时长 */
  resetFade: number;
  /** 热度与闪光强度, 1 为原作 */
  intensity: number;
}

/** 时间线: 每段点亮与开始消散的时刻, 没有就是 Infinity */
export interface Timeline {
  phase: HoldPhase;
  pressAt: number;
  on: Float64Array;
  off: Float64Array;
  /** 当前这一轮消散的时长 */
  fade: number;
  /** 消散用不规则阈值 (复原) 还是有序阈值 (倒回) */
  ragged: boolean;
  doneAt: number;
}

export interface SegmentLook {
  /** 0..1 露出的格子比例 */
  cover: number;
  /** 0..1 往粉白偏的程度 */
  heat: number;
  /** 完成后格子是否变成一整片 (不再是棋盘格) */
  solid: boolean;
}

export function createTimeline(segments: number): Timeline {
  return { phase: "idle", pressAt: 0, on: new Float64Array(segments).fill(Infinity), off: new Float64Array(segments).fill(Infinity), fade: 0, ragged: false, doneAt: Infinity };
}

export function press(tl: Timeline, now: number, t: HoldTiming) {
  const n = tl.on.length;
  tl.phase = "holding";
  tl.pressAt = now;
  tl.ragged = false;
  tl.doneAt = Infinity;
  for (let i = 0; i < n; i++) {
    // 第 i 段在 (i + 0.5) / (n + 1) 处点亮, 最后一段铺满时正好按满 (原作实测每段 79ms)
    tl.on[i] = now + (t.duration * (i + 0.5)) / (n + 1);
    tl.off[i] = Infinity;
  }
}

/** 松手: 没点亮的段取消, 点亮的从右往左在 rewind 内消散, 热度立刻退掉 */
export function release(tl: Timeline, now: number, t: HoldTiming) {
  const lit: number[] = [];
  for (let i = 0; i < tl.on.length; i++) {
    if (tl.on[i] <= now) lit.push(i);
    else tl.on[i] = Infinity;
  }
  const fade = Math.min(40, t.rewind);
  const step = lit.length > 1 ? (t.rewind - fade) / (lit.length - 1) : 0;
  lit.forEach((i, k) => { tl.off[i] = now + (lit.length - 1 - k) * step; });
  tl.phase = "rewinding";
  tl.fade = fade;
  tl.ragged = false;
}

export function complete(tl: Timeline, now: number) {
  for (let i = 0; i < tl.on.length; i++) tl.on[i] = Math.min(tl.on[i], now);
  tl.phase = "done";
  tl.doneAt = now;
}

/** 完成后复原: 从右往左不规则地消散 */
export function reset(tl: Timeline, now: number, t: HoldTiming) {
  const n = tl.on.length;
  for (let i = 0; i < n; i++) tl.off[i] = now + (n - 1 - i) * t.resetStep;
  tl.phase = "resetting";
  tl.fade = t.resetFade;
  tl.ragged = true;
}

/** 这一轮所有变化在何时结束; 之后不用再画 */
export function settlesAt(tl: Timeline, t: HoldTiming): number {
  let end = 0;
  for (let i = 0; i < tl.on.length; i++) {
    if (tl.off[i] !== Infinity) end = Math.max(end, tl.off[i] + tl.fade);
    else if (tl.on[i] !== Infinity) end = Math.max(end, tl.on[i] + t.dither + t.cool);
  }
  if (tl.doneAt !== Infinity) end = Math.max(end, tl.doneAt + tl.on.length * t.waveStep + t.flash);
  return end;
}

const easeOut = (x: number) => 1 - (1 - x) * (1 - x);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function segmentLook(tl: Timeline, i: number, now: number, t: HoldTiming): SegmentLook {
  const on = tl.on[i];
  if (on > now) return { cover: 0, heat: 0, solid: false };
  const age = now - on;
  let cover = t.dither > 0 ? clamp01(age / t.dither) : 1;
  let heat = 0;
  if (age >= t.dither && t.cool > 0 && tl.phase !== "rewinding") heat = 1 - easeOut(clamp01((age - t.dither) / t.cool));
  let solid = false;
  if (tl.doneAt <= now) {
    const flashAt = tl.doneAt + i * t.waveStep;
    solid = now >= flashAt;
    if (solid && t.flash > 0) heat = Math.max(heat, 0.5 * (1 - easeOut(clamp01((now - flashAt) / t.flash))));
  }
  const off = tl.off[i];
  if (off <= now) cover *= tl.fade > 0 ? 1 - clamp01((now - off) / tl.fade) : 0;
  return { cover, heat: clamp01(heat * t.intensity), solid };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** 格子露出的阈值 0..1: 有序抖动 (Bayer 4x4); ragged 叠一点哈希噪声, 消散时更碎 */
export function threshold(col: number, row: number, ragged: boolean): number {
  const b = (BAYER[(row & 3) * 4 + (col & 3)] + 0.5) / 16;
  if (!ragged) return b;
  let h = (col * 374761393 + row * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  const n = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  return b * 0.8 + n * 0.2;
}

export interface Grid {
  cols: number;
  rows: number;
  /** 每列属于第几段, 段与段之间的隔条列为 -1 */
  segOf: Int16Array;
}

/** 按宽高与格距排点阵; 段之间各让出一列做隔条, 首尾不留 */
export function grid(width: number, height: number, pitch: number, segments: number): Grid {
  const cols = Math.max(segments * 2 - 1, Math.round(width / pitch));
  const rows = Math.max(1, Math.round(height / pitch));
  const segOf = new Int16Array(cols);
  // 第 k 条隔条在 round(k * (cols + 1) / segments) - 1, 段宽 6 / 5 交错, 与原作一致
  let seg = 0;
  let bar = Math.round((cols + 1) / segments) - 1;
  for (let c = 0; c < cols; c++) {
    if (c === bar && seg < segments - 1) {
      segOf[c] = -1;
      seg++;
      bar = Math.round(((seg + 1) * (cols + 1)) / segments) - 1;
    } else segOf[c] = seg;
  }
  return { cols, rows, segOf };
}

/** 倒计时文案里的秒数: 四舍五入到 0.1 秒, 按满前最少显示 0.1 */
export function secondsLeft(tl: Timeline, now: number, duration: number): string {
  const left = Math.max(0, tl.pressAt + duration - now);
  return Math.max(0.1, Math.round(left / 100) / 10).toFixed(1);
}
