"use client"

/**
 * 签名板: 手写 (变宽墨迹, 撤销 / 清空) 或键入 (手写体字体) 两种方式, 导出 SVG path 与 PNG.
 *
 *   const pad = useRef<SignaturePadHandle>(null)
 *   <SignaturePad ref={pad} onInkChange={setHasInk} />
 *   const sig = pad.current?.export()   // { svg, path, png, width, height }
 *
 * 墨迹只在指针事件里画, 没有常驻动画循环; 画布按 devicePixelRatio 取像素, 尺寸变化时用同一份笔画重画.
 * 坐标按 offsetWidth / 包围盒 换算, 外层被 transform 缩放 (手机框演示) 时落笔仍然准.
 * 颜色全走 CSS 变量: --hx-sign-ink (墨, 默认 foreground), --hx-sign-surface (纸, 默认 muted),
 * --hx-sign-dot (点阵), --hx-sign-chip (撤销胶囊), --hx-sign-script (键入时的手写体字体栈).
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import {
  DEFAULT_INK,
  pathToSvg,
  signatureBounds,
  signaturePath,
  strokePath,
  textToSvg,
  translateStrokes,
  type InkOptions,
  type SignatureExport,
  type SignaturePoint,
  type SignatureStroke,
} from "@/components/ui/signature-pad-model"

export {
  DEFAULT_INK,
  signaturePath,
  signatureBounds,
  strokePath,
  type InkOptions,
  type InkPressure,
  type SignatureExport,
  type SignaturePoint,
  type SignatureStroke,
} from "@/components/ui/signature-pad-model"

export type SignatureMode = "draw" | "type"

/** 手写体字体栈: 系统里常见的手写体依次兜底, 最后落到 cursive */
export const SCRIPT_FONT = `"Segoe Script", "Snell Roundhand", "Bradley Hand", "Lucida Handwriting", "Brush Script MT", "Caveat", cursive`

export interface SignaturePadLabels {
  draw: string
  type: string
  undo: string
  clear: string
  typePlaceholder: string
  /** 画布的无障碍名称 */
  canvas: string
}

const LABELS: SignaturePadLabels = {
  draw: "Draw signature",
  type: "Type signature",
  undo: "Undo",
  clear: "Clear",
  typePlaceholder: "Your full name",
  canvas: "Signature area, draw with mouse, finger or pen",
}

export interface ExportOptions {
  /** PNG 的像素倍率, 默认 3 */
  scale?: number
  /** 墨迹框外留白, px, 默认 6 */
  padding?: number
  /** 导出颜色, 默认取当前墨色 */
  color?: string
}

export interface SignaturePadHandle {
  undo(): void
  clear(): void
  isEmpty(): boolean
  /** 当前签名导出; 空时为 null */
  export(options?: ExportOptions): SignatureExport | null
  /** 导出图在视口里的位置 (含 padding, 飞向文档时的起点); 空时为 null */
  inkRect(padding?: number): DOMRect | null
}

export interface SignaturePadProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  mode?: SignatureMode
  defaultMode?: SignatureMode
  onModeChange?: (mode: SignatureMode) => void
  /** 显示 手写 / 键入 切换 */
  tabs?: boolean
  /** 右上角的操作: 默认只有撤销 */
  actions?: readonly ("undo" | "clear")[]
  ink?: Partial<InkOptions>
  /** 点阵间距 px; 0 关掉 */
  grid?: number
  /** 画布高度 px */
  height?: number
  /** 键入模式的字体栈 */
  scriptFont?: string
  labels?: Partial<SignaturePadLabels>
  /** 有没有墨 (手写有笔画, 或键入了文字) 变化时 */
  onInkChange?: (hasInk: boolean) => void
  disabled?: boolean
  /** 暂时藏起墨迹 (签名飞走时), 笔画保留 */
  inkHidden?: boolean
}

const chip =
  "inline-flex h-7 items-center gap-1.5 rounded-full bg-[var(--hx-sign-chip,color-mix(in_oklch,var(--foreground)_4.5%,transparent))] px-3 text-[14px] text-foreground/90 outline-none transition-[opacity,transform,background-color] duration-150 hover:bg-[color-mix(in_oklch,var(--foreground)_8%,transparent)] focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"

function UndoIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 3.5 2.5 6.5l3 3" />
      <path d="M2.8 6.5h7.2a3.5 3.5 0 0 1 0 7H7.5" />
    </svg>
  )
}

/** 指针坐标 -> 元素自身坐标 (兼容外层 transform 缩放) */
function localPoint(el: HTMLElement, e: { clientX: number; clientY: number; pressure: number; timeStamp: number }): SignaturePoint {
  const rect = el.getBoundingClientRect()
  const sx = el.offsetWidth / (rect.width || 1)
  const sy = el.offsetHeight / (rect.height || 1)
  return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy, t: e.timeStamp, p: e.pressure || 0.5 }
}

export const SignaturePad = React.forwardRef<SignaturePadHandle, SignaturePadProps>(function SignaturePad(
  {
    mode: modeProp,
    defaultMode = "draw",
    onModeChange,
    tabs = true,
    actions = ["undo"],
    ink: inkProp,
    grid = 16,
    height = 184,
    scriptFont = `var(--hx-sign-script, ${SCRIPT_FONT})`,
    labels: labelsProp,
    onInkChange,
    disabled,
    inkHidden,
    className,
    style,
    ...rest
  },
  ref
) {
  const labels = { ...LABELS, ...labelsProp }
  const [modeState, setModeState] = React.useState<SignatureMode>(defaultMode)
  const mode = modeProp ?? modeState
  const setMode = (m: SignatureMode) => {
    if (modeProp === undefined) setModeState(m)
    onModeChange?.(m)
  }
  const { minWidth, maxWidth, pressure, smoothing, taper } = { ...DEFAULT_INK, ...inkProp }
  const ink = React.useMemo<InkOptions>(() => ({ minWidth, maxWidth, pressure, smoothing, taper }), [minWidth, maxWidth, pressure, smoothing, taper])
  const [strokes, setStrokes] = React.useState<SignatureStroke[]>([])
  const [text, setText] = React.useState("")
  const live = React.useRef<SignaturePoint[] | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const typedRef = React.useRef<HTMLInputElement>(null)
  const frame = React.useRef(0)
  const hasInk = mode === "draw" ? strokes.length > 0 : text.trim().length > 0

  const onInk = React.useRef(onInkChange)
  onInk.current = onInkChange
  React.useEffect(() => onInk.current?.(hasInk), [hasInk])

  const paint = React.useCallback(() => {
    frame.current = 0
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext("2d")
    if (!ctx) return
    const dpr = c.width / Math.max(1, c.offsetWidth)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = getComputedStyle(c).color
    for (const s of strokes) ctx.fill(new Path2D(strokePath(s, ink)))
    if (live.current) ctx.fill(new Path2D(strokePath(live.current, ink)))
  }, [strokes, ink])

  const schedule = React.useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(paint)
  }, [paint])

  React.useEffect(() => {
    paint()
    return () => cancelAnimationFrame(frame.current)
  }, [paint])

  React.useEffect(() => {
    const c = canvasRef.current
    if (!c || mode !== "draw") return
    const fit = () => {
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      const w = Math.round(c.offsetWidth * dpr)
      const h = Math.round(c.offsetHeight * dpr)
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
        paint()
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    return () => ro.disconnect()
  }, [mode, paint])

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    live.current = [localPoint(e.currentTarget, e)]
    schedule()
  }
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!live.current) return
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const ev of evs.length ? evs : [e.nativeEvent]) live.current.push(localPoint(e.currentTarget, ev))
    schedule()
  }
  const finish = () => {
    const s = live.current
    live.current = null
    if (s?.length) setStrokes((all) => [...all, s])
  }

  const exportNow = (o: ExportOptions = {}): SignatureExport | null => {
    const color = o.color ?? (canvasRef.current ? getComputedStyle(canvasRef.current).color : "#111")
    const scale = o.scale ?? 3
    const pad = o.padding ?? 6
    if (mode === "draw") {
      const b = signatureBounds(strokes, ink)
      if (!b) return null
      const moved = translateStrokes(strokes, pad - b.x, pad - b.y)
      const path = signaturePath(moved, ink)
      const width = Math.ceil(b.width + pad * 2)
      const height = Math.ceil(b.height + pad * 2)
      const png = document.createElement("canvas")
      png.width = width * scale
      png.height = height * scale
      const ctx = png.getContext("2d")!
      ctx.scale(scale, scale)
      ctx.fillStyle = color
      ctx.fill(new Path2D(path))
      return { kind: "draw", svg: pathToSvg(path, { width, height, color }), path, png: png.toDataURL("image/png"), width, height }
    }
    const value = text.trim()
    const el = typedRef.current
    if (!value || !el) return null
    const cs = getComputedStyle(el)
    const size = parseFloat(cs.fontSize)
    const font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`
    const probe = document.createElement("canvas").getContext("2d")!
    probe.font = font
    const m = probe.measureText(value)
    const width = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight + pad * 2)
    const height = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + pad * 2)
    const png = document.createElement("canvas")
    png.width = width * scale
    png.height = height * scale
    const ctx = png.getContext("2d")!
    ctx.scale(scale, scale)
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(value, pad + m.actualBoundingBoxLeft, pad + m.actualBoundingBoxAscent)
    return {
      kind: "type",
      svg: textToSvg(value, { family: cs.fontFamily, size }, { width, height, color }),
      path: "",
      png: png.toDataURL("image/png"),
      width,
      height,
      text: value,
    }
  }

  React.useImperativeHandle(ref, () => ({
    undo: () => (mode === "draw" ? setStrokes((s) => s.slice(0, -1)) : setText((t) => t.slice(0, -1))),
    clear: () => (mode === "draw" ? setStrokes([]) : setText("")),
    isEmpty: () => !hasInk,
    export: exportNow,
    inkRect: (pad = 6) => {
      if (mode === "type") return typedRef.current?.value.trim() ? typedRef.current.getBoundingClientRect() : null
      const c = canvasRef.current
      const b = signatureBounds(strokes, ink)
      if (!c || !b) return null
      const r = c.getBoundingClientRect()
      const k = r.width / (c.offsetWidth || 1)
      return new DOMRect(r.left + (b.x - pad) * k, r.top + (b.y - pad) * k, Math.ceil(b.width + pad * 2) * k, Math.ceil(b.height + pad * 2) * k)
    },
  }))

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && mode === "draw" && strokes.length) {
      e.preventDefault()
      setStrokes((s) => s.slice(0, -1))
    }
  }

  return (
    <div data-slot="signature-pad" data-mode={mode} className={cn("flex flex-col gap-6", className)} style={style} onKeyDown={onKeyDown} {...rest}>
      {tabs && <ModeTabs mode={mode} onChange={setMode} labels={labels} disabled={disabled} />}
      <div
        className="relative overflow-hidden rounded-[18px] bg-[var(--hx-sign-surface,var(--muted))] text-[var(--hx-sign-ink,var(--foreground))]"
        style={{
          height,
          backgroundImage: grid > 0 ? `radial-gradient(circle, var(--hx-sign-dot, color-mix(in oklch, var(--foreground) 10%, transparent)) 0.75px, transparent 1.2px)` : undefined,
          backgroundSize: grid > 0 ? `${grid}px ${grid}px` : undefined,
          backgroundPosition: grid > 0 ? `${grid / 2}px ${grid / 2}px` : undefined,
        }}
      >
        {mode === "draw" ? (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={labels.canvas}
            tabIndex={0}
            style={inkHidden ? { opacity: 0 } : undefined}
            className="absolute inset-0 size-full cursor-crosshair touch-none outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          />
        ) : (
          <input
            ref={typedRef}
            value={text}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
            placeholder={labels.typePlaceholder}
            aria-label={labels.type}
            autoComplete="name"
            spellCheck={false}
            className="absolute inset-0 size-full bg-transparent px-6 text-center text-[40px] leading-none text-current outline-none placeholder:text-[color-mix(in_oklch,currentColor_22%,transparent)] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            style={{ fontFamily: scriptFont }}
          />
        )}
        <div className={cn("absolute top-2 right-2 flex gap-1.5 transition-opacity duration-150", hasInk ? "opacity-100" : "pointer-events-none opacity-0")}>
          {actions.includes("clear") && (
            <button type="button" tabIndex={hasInk ? 0 : -1} className={chip} onClick={() => (mode === "draw" ? setStrokes([]) : setText(""))}>
              {labels.clear}
            </button>
          )}
          {actions.includes("undo") && (
            <button type="button" tabIndex={hasInk ? 0 : -1} className={chip} onClick={() => (mode === "draw" ? setStrokes((s) => s.slice(0, -1)) : setText((t) => t.slice(0, -1)))}>
              <UndoIcon />
              {labels.undo}
            </button>
          )}
        </div>
      </div>
    </div>
  )
})

function ModeTabs({ mode, onChange, labels, disabled }: { mode: SignatureMode; onChange: (m: SignatureMode) => void; labels: SignaturePadLabels; disabled?: boolean }) {
  const modes: SignatureMode[] = ["draw", "type"]
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    e.preventDefault()
    const next = mode === "draw" ? "type" : "draw"
    onChange(next)
    ;(e.currentTarget.querySelector(`[data-value="${next}"]`) as HTMLElement | null)?.focus()
  }
  return (
    <div role="tablist" onKeyDown={onKey} className="relative grid h-[38px] grid-cols-2 rounded-full bg-[var(--hx-sign-track,color-mix(in_oklch,var(--foreground)_5%,transparent))] p-[3px]">
      <span
        aria-hidden
        className="absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-[var(--hx-sign-sheet,var(--card))] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_4px_12px_-2px_rgb(0_0_0/0.08)] transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{ transform: mode === "type" ? "translateX(100%)" : undefined }}
      />
      {modes.map((m) => (
        <button
          key={m}
          type="button"
          role="tab"
          data-value={m}
          aria-selected={mode === m}
          tabIndex={mode === m ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(m)}
          className={cn(
            "relative z-10 rounded-full text-[14px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50",
            mode === m ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {m === "draw" ? labels.draw : labels.type}
        </button>
      ))}
    </div>
  )
}
