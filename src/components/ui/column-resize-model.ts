/**
 * 列宽拖拽的纯逻辑: 列定义, 夹紧, 生成 grid-template-columns, 解析存储.
 * 不碰 DOM, 不写 "use client", 可在 scripts/ui-check.ts 里直接测.
 *
 * 宽度一律是像素. 弹性列 (flex) 没拖过时是 minmax(min, 1fr), 吃掉剩余空间; 拖过就变成固定宽.
 * 所有弹性列都固定后, 末尾补一条 minmax(0, 1fr) 的填充轨道: 前面每一列的位置不变, 自动排布的格子不受影响.
 */

export interface ColumnSpec {
  id: string
  /** 默认宽 (px); 弹性列可不写 */
  width?: number
  /** 最小宽 (px), 再窄内容就挤坏了 */
  min: number
  /** 最大宽 (px), 默认 DEFAULT_MAX */
  max?: number
  /** 没拖过时占剩余空间 */
  flex?: boolean
  /** false: 不给把手 (勾选框, 行尾按钮这类工具列) */
  resizable?: boolean
}

/** 用户拖过的列: id -> 像素. 没拖过的列不在里面 */
export type ColumnWidths = Readonly<Record<string, number>>

/** 行读的变量名: grid-template-columns: var(--hx-cols) */
export const COLS_VAR = "--hx-cols"

export const DEFAULT_MAX = 960
/** 方向键一步与 Shift 一大步 (px) */
export const KEY_STEP = 8
export const KEY_STEP_BIG = 32

export function clampWidth(spec: ColumnSpec, w: number): number {
  const max = Math.max(spec.min, spec.max ?? DEFAULT_MAX)
  return Math.round(Math.min(max, Math.max(spec.min, w)))
}

/** 一列的轨道; maxContent 为 true 时给 max-content (双击自适应时量宽用) */
function track(spec: ColumnSpec, widths: ColumnWidths, maxContent: boolean): string {
  if (maxContent) return "max-content"
  const w = widths[spec.id]
  if (w !== undefined) return `${clampWidth(spec, w)}px`
  if (spec.flex) return `minmax(${spec.min}px,1fr)`
  return `${clampWidth(spec, spec.width ?? spec.min)}px`
}

/** grid-template-columns. measure: 这一列换成 max-content, 其余照旧 */
export function columnTemplate(specs: readonly ColumnSpec[], widths: ColumnWidths, measure?: string): string {
  const tracks = specs.map((s) => track(s, widths, s.id === measure))
  const flexLeft = specs.some((s) => s.flex && widths[s.id] === undefined && s.id !== measure)
  if (!flexLeft) tracks.push("minmax(0,1fr)")
  return tracks.join(" ")
}

/** 存储里读出的宽度: 只留认识的可拖列和有限数字, 并夹紧. 坏数据当没存过 */
export function parseWidths(raw: string | null | undefined, specs: readonly ColumnSpec[]): ColumnWidths {
  if (!raw) return {}
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return {}
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return {}
  const out: Record<string, number> = {}
  for (const s of specs) {
    const v = (data as Record<string, unknown>)[s.id]
    if (s.resizable !== false && typeof v === "number" && Number.isFinite(v)) out[s.id] = clampWidth(s, v)
  }
  return out
}

/** 改一列 (undefined = 回到默认), 返回新对象 */
export function withWidth(widths: ColumnWidths, spec: ColumnSpec, w: number | undefined): ColumnWidths {
  const next: Record<string, number> = { ...widths }
  if (w === undefined) delete next[spec.id]
  else next[spec.id] = clampWidth(spec, w)
  return next
}

/** 方向键: -1 变窄, 1 变宽 */
export function keyWidth(spec: ColumnSpec, current: number, dir: -1 | 1, big: boolean): number {
  return clampWidth(spec, current + dir * (big ? KEY_STEP_BIG : KEY_STEP))
}
