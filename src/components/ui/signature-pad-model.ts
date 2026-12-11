/**
 * 签名板的纯逻辑: 笔迹点 -> 变宽墨迹轮廓 (SVG path), 边界, SVG 导出. 没有 DOM, 服务端与 node 自检都能跑.
 *
 * 墨迹宽度像蘸水笔: 有真实压感 (触控笔) 时按压力, 否则按速度 (慢粗快细), 再做一阶平滑, 首尾各收一小段锋.
 * 轨迹用 Catmull-Rom 插值后按固定步长重采样, 轮廓是左右偏移点的二次曲线, 首尾半圆封口, 整笔填充 (不是 stroke),
 * 所以画布与 SVG / PNG 导出是同一份几何.
 */

export interface SignaturePoint {
  x: number
  y: number
  /** 毫秒时间戳 */
  t: number
  /** 0..1 的压力; 鼠标 / 手指没有压感时为 0.5 */
  p: number
}

export type SignatureStroke = readonly SignaturePoint[]

/** 宽度从哪来: auto 有压感用压感, 没有就按速度; velocity 只看速度; pen 只看压感; none 等宽 */
export type InkPressure = "auto" | "velocity" | "pen" | "none"

export interface InkOptions {
  /** 最细 (快速运笔) 的线宽, px */
  minWidth: number
  /** 最粗 (慢速 / 重压) 的线宽, px */
  maxWidth: number
  pressure: InkPressure
  /** 0..1, 越大越顺滑也越 "拖" */
  smoothing: number
  /** 首尾收锋的长度, px; 0 不收 */
  taper: number
}

export const DEFAULT_INK: InkOptions = { minWidth: 1.6, maxWidth: 3, pressure: "auto", smoothing: 0.5, taper: 10 }

/** 达到最细线宽的速度, px/ms */
const FAST = 1.8
const STEP = 1.25

interface Sample {
  x: number
  y: number
  w: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** 压感是否可信: 鼠标与多数手指固定报 0.5 或 0 */
export function hasRealPressure(stroke: SignatureStroke): boolean {
  return stroke.some((q) => q.p > 0 && Math.abs(q.p - 0.5) > 0.01)
}

/** 每个输入点的目标线宽 (已平滑) */
export function strokeWidths(stroke: SignatureStroke, ink: InkOptions = DEFAULT_INK): number[] {
  const { minWidth: lo, maxWidth: hi } = ink
  const usePen = ink.pressure === "pen" || (ink.pressure === "auto" && hasRealPressure(stroke))
  const out: number[] = []
  let w = (lo + hi) / 2
  let v = 0
  stroke.forEach((q, i) => {
    let target: number
    if (ink.pressure === "none") target = (lo + hi) / 2
    else if (usePen) target = lo + (hi - lo) * clamp(q.p, 0, 1)
    else {
      const prev = stroke[i - 1]
      if (prev) {
        const dt = Math.max(1, q.t - prev.t)
        v = 0.6 * v + 0.4 * (Math.hypot(q.x - prev.x, q.y - prev.y) / dt)
      }
      target = hi - (hi - lo) * clamp(v / FAST, 0, 1)
    }
    w = i === 0 ? target : w + (target - w) * (1 - 0.7 * ink.smoothing)
    out.push(w)
  })
  return out
}

/** 输入点去抖: 指数平滑位置, 去掉过近的点 */
function smoothPoints(stroke: SignatureStroke, smoothing: number): SignaturePoint[] {
  const k = clamp(smoothing, 0, 1) * 0.55
  const out: SignaturePoint[] = []
  for (const q of stroke) {
    const last = out[out.length - 1]
    if (!last) {
      out.push({ ...q })
      continue
    }
    const x = last.x * k + q.x * (1 - k)
    const y = last.y * k + q.y * (1 - k)
    if (Math.hypot(x - last.x, y - last.y) < 0.6) continue
    out.push({ x, y, t: q.t, p: q.p })
  }
  const tail = stroke[stroke.length - 1]
  if (tail && out.length > 1) out[out.length - 1] = { ...out[out.length - 1], x: tail.x, y: tail.y }
  return out
}

/** Catmull-Rom 插值 + 固定步长重采样, 宽度线性插值, 首尾收锋 */
export function sampleStroke(stroke: SignatureStroke, ink: InkOptions = DEFAULT_INK): Sample[] {
  const pts = smoothPoints(stroke, ink.smoothing)
  if (pts.length === 0) return []
  const ws = strokeWidths(pts, ink)
  if (pts.length === 1) return [{ x: pts[0].x, y: pts[0].y, w: ws[0] }]
  const out: Sample[] = []
  let carry = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const len = Math.hypot(p2.x - p1.x, p2.y - p1.y)
    const n = Math.max(1, Math.ceil(len / STEP))
    for (let j = carry; j < n; j++) {
      const t = j / n
      const t2 = t * t
      const t3 = t2 * t
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y), w: ws[i] + (ws[i + 1] - ws[i]) * t })
    }
    carry = 0
  }
  const last = pts[pts.length - 1]
  out.push({ x: last.x, y: last.y, w: ws[ws.length - 1] })
  if (ink.taper > 0) {
    let d = 0
    for (let i = 1; i < out.length && d < ink.taper; i++) {
      d += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y)
      out[i - 1].w *= 0.55 + 0.45 * Math.min(1, d / ink.taper)
    }
    d = 0
    for (let i = out.length - 1; i > 0 && d < ink.taper; i--) {
      d += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y)
      out[i].w *= 0.45 + 0.55 * Math.min(1, d / ink.taper)
    }
  }
  return out
}

const r = (v: number) => Math.round(v * 100) / 100

function dot(x: number, y: number, rad: number) {
  return `M${r(x - rad)} ${r(y)}a${r(rad)} ${r(rad)} 0 1 0 ${r(rad * 2)} 0a${r(rad)} ${r(rad)} 0 1 0 ${r(-rad * 2)} 0Z`
}

/** 一笔的填充轮廓 (SVG path d). 单点画成圆点 */
export function strokePath(stroke: SignatureStroke, ink: InkOptions = DEFAULT_INK): string {
  const s = sampleStroke(stroke, ink)
  if (s.length === 0) return ""
  if (s.length === 1) return dot(s[0].x, s[0].y, s[0].w / 2)
  const left: [number, number][] = []
  const right: [number, number][] = []
  for (let i = 0; i < s.length; i++) {
    const a = s[Math.max(0, i - 1)]
    const b = s[Math.min(s.length - 1, i + 1)]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    const h = s[i].w / 2
    left.push([s[i].x + nx * h, s[i].y + ny * h])
    right.push([s[i].x - nx * h, s[i].y - ny * h])
  }
  const ring = [...left, ...right.reverse()]
  const head = s[0]
  const tail = s[s.length - 1]
  const mid = (p: [number, number], q: [number, number]) => `${r((p[0] + q[0]) / 2)} ${r((p[1] + q[1]) / 2)}`
  let d = `M${mid(ring[0], ring[1])}`
  for (let i = 1; i < left.length - 1; i++) d += `Q${r(ring[i][0])} ${r(ring[i][1])} ${mid(ring[i], ring[i + 1])}`
  const capR = tail.w / 2
  const lastL = left[left.length - 1]
  const firstR = ring[left.length]
  d += `L${r(lastL[0])} ${r(lastL[1])}A${r(capR)} ${r(capR)} 0 0 1 ${r(firstR[0])} ${r(firstR[1])}`
  for (let i = left.length; i < ring.length - 1; i++) d += `Q${r(ring[i][0])} ${r(ring[i][1])} ${mid(ring[i], ring[i + 1])}`
  const lastR = ring[ring.length - 1]
  const headR = head.w / 2
  d += `L${r(lastR[0])} ${r(lastR[1])}A${r(headR)} ${r(headR)} 0 0 1 ${r(ring[0][0])} ${r(ring[0][1])}Z`
  return d
}

/** 全部笔画合成一条 path d */
export function signaturePath(strokes: readonly SignatureStroke[], ink: InkOptions = DEFAULT_INK): string {
  return strokes.map((s) => strokePath(s, ink)).filter(Boolean).join("")
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** 墨迹外接框 (含线宽); 没有笔画时为 null */
export function signatureBounds(strokes: readonly SignatureStroke[], ink: InkOptions = DEFAULT_INK): Box | null {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const st of strokes)
    for (const q of sampleStroke(st, ink)) {
      x0 = Math.min(x0, q.x - q.w / 2)
      y0 = Math.min(y0, q.y - q.w / 2)
      x1 = Math.max(x1, q.x + q.w / 2)
      y1 = Math.max(y1, q.y + q.w / 2)
    }
  return x0 === Infinity ? null : { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

/** 平移笔画 (导出时裁到墨迹框) */
export function translateStrokes(strokes: readonly SignatureStroke[], dx: number, dy: number): SignatureStroke[] {
  return strokes.map((s) => s.map((q) => ({ ...q, x: q.x + dx, y: q.y + dy })))
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export interface SvgOptions {
  width: number
  height: number
  /** 填充色, 默认 currentColor (嵌进页面时跟随文字色) */
  color?: string
}

/** 手写签名 -> 独立 SVG 文本 */
export function pathToSvg(d: string, { width, height, color = "currentColor" }: SvgOptions): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}"><path fill="${esc(color)}" d="${d}"/></svg>`
}

/** 键入签名 -> 独立 SVG 文本 (文字用 <text>, 字体由查看方解析) */
export function textToSvg(text: string, font: { family: string; size: number }, { width, height, color = "currentColor" }: SvgOptions): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}"><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="${esc(font.family)}" font-size="${font.size}" fill="${esc(color)}">${esc(text)}</text></svg>`
}

/** 签名结果: 两种来源统一成 SVG + PNG; 手写的 path 是填充轮廓, 键入的 path 为空串 */
export interface SignatureExport {
  kind: "draw" | "type"
  /** 独立 SVG 文本 */
  svg: string
  /** 墨迹轮廓 path d (坐标原点在墨迹框左上角) */
  path: string
  /** PNG data URL (透明底) */
  png: string
  width: number
  height: number
  /** 键入的文字 */
  text?: string
}

export type SignatureAlign = "start" | "center"

/** 宽高比为 aspect 的内容按 contain 放进 box, 纵向居中; 预览位与飞行落点共用 */
export function fitRect(box: { left: number; top: number; width: number; height: number }, aspect: number, align: SignatureAlign) {
  const height = Math.min(box.width / aspect, box.height)
  const width = height * aspect
  const left = align === "start" ? box.left : box.left + (box.width - width) / 2
  return { left, top: box.top + (box.height - height) / 2, width, height }
}
