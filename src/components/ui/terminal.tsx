"use client"

/**
 * 终端视图: xterm.js (可选 peer @xterm/xterm + @xterm/addon-fit, 首次挂载时才加载), 不绑定传输层.
 *
 *   import "@xterm/xterm/css/xterm.css"
 *   const term = React.useRef<TerminalHandle>(null)
 *   <Terminal ref={term} onData={(d) => pty.send(d)} onResize={({ cols, rows }) => pty.resize(cols, rows)} />
 *   pty.onOutput((bytes) => term.current?.write(bytes))
 *
 * - 自动 fit: 容器尺寸变化时重算 cols / rows, 经 onResize 回调; 藏起来 (display: none) 时不动, 再显示时补算
 * - 配色读 HX-UI 令牌 (--background, --foreground, --destructive ...), 可用 --terminal-<键> 单独覆盖; 亮暗 / 皮肤切换时就地换色, 不重建
 * - 字体跟随 --font-mono; 进程退出时底部显示退出码与 "重开"
 * - 键盘: Tab 进入后直接打字; 连按两次 Esc 或 Ctrl+Shift+方向键 离开终端 (焦点落在外框, 再 Tab 往后走, Enter 回到终端)
 * - 触屏: 底部一行 Esc / Tab / Ctrl / 方向键 / Ctrl+C
 */

import * as React from "react"
import { RotateCcw } from "lucide-react"
import type { FitAddon } from "@xterm/addon-fit"
import type { ITheme, Terminal as XTerm } from "@xterm/xterm"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ctrlChord, ESC_LEAVE_MS, exitLabel, isDarkRgb, keySequence, terminalThemeExprs, type TerminalKey, type TerminalSize, type TerminalThemeSlot } from "@/components/ui/terminal-model"

export { TERMINAL_HEIGHT, type TerminalSize } from "@/components/ui/terminal-model"

const MONO_FALLBACK = '"Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace'

export interface TerminalHandle {
  /** 写入输出 (pty 的字节或字符串); xterm 还没加载完时先排队 */
  write: (data: string | Uint8Array) => void
  /** 当作用户键入: 触发 onData */
  input: (data: string) => void
  /** 清掉回滚缓冲, 只留当前行 */
  clear: () => void
  /** 整个终端复位 */
  reset: () => void
  focus: () => void
  /** 立即按容器重算 cols / rows */
  fit: () => void
  /** 当前选中的文字 */
  selection: () => string
  /** 当前尺寸; 还没加载完时为 null */
  size: () => TerminalSize | null
}

export interface TerminalExit {
  /** 退出码; null 为被信号结束或未知 */
  code?: number | null
  /** 自定义说明, 给了就不显示默认的 "进程已退出, 退出码 N" */
  reason?: string
}

export interface TerminalProps extends Omit<React.ComponentProps<"div">, "ref" | "onResize" | "children"> {
  ref?: React.Ref<TerminalHandle>
  /** 键入的数据 (含粘贴, 快捷键条), 原样发给 pty */
  onData?: (data: string) => void
  /** 二进制键入 (少数鼠标上报), latin1 字符串 */
  onBinary?: (data: string) => void
  /** cols / rows 变了 (含首次 fit) */
  onResize?: (size: TerminalSize) => void
  /** xterm 加载并挂上之后 */
  onReady?: () => void
  /** 字号 px, 默认 13 */
  fontSize?: number
  /** 行高倍数, 默认 1.2 */
  lineHeight?: number
  /** 回滚行数, 默认 5000 */
  scrollback?: number
  /** 光标闪烁, 默认 true */
  cursorBlink?: boolean
  /** 这个终端是否在显示 (多标签里藏起来的传 false): 变回 true 时补 fit, autoFocus 时抢焦点 */
  active?: boolean
  autoFocus?: boolean
  /** 进程已退出: 底部显示退出码, 不再接受键入 */
  exit?: TerminalExit | null
  /** 给了就在退出条上出 "重开" */
  onRestart?: () => void
  /** 快捷键条: "auto" (默认) 只在触屏 (pointer: coarse) 显示 */
  keyBar?: boolean | "auto"
}

let canvas: CanvasRenderingContext2D | null = null

/** 任意 CSS 颜色表达式 (oklch, color-mix, var) 在 el 下的实际值 -> rgb() / rgba(); xterm 只认这两种 */
function resolveColor(el: HTMLElement, expr: string): [string, number[]] {
  const probe = document.createElement("span")
  probe.style.cssText = `display:none;color:${expr}`
  el.appendChild(probe)
  const c = getComputedStyle(probe).color
  probe.remove()
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!canvas) return [c, [0, 0, 0, 255]]
  canvas.clearRect(0, 0, 1, 1)
  canvas.fillStyle = "#000"
  canvas.fillStyle = c
  canvas.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
  return [a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`, [r, g, b, a]]
}

function readTheme(el: HTMLElement): ITheme {
  const [, bg] = resolveColor(el, "var(--terminal-background, var(--background))")
  const theme: Record<string, string> = {}
  for (const [k, expr] of Object.entries(terminalThemeExprs(isDarkRgb(bg[0], bg[1], bg[2])))) theme[k as TerminalThemeSlot] = resolveColor(el, expr)[0]
  return theme
}

const readFont = (el: HTMLElement) => getComputedStyle(el).getPropertyValue("--font-mono").trim() || MONO_FALLBACK

/** 键盘用户正停在别处 (例如用方向键切标签): 这时显示出来不抢焦点; 鼠标点出来的照常抢 */
function keyboardElsewhere(root: HTMLElement | null) {
  const a = document.activeElement
  return Boolean(a && a !== document.body && !root?.contains(a) && a.matches(":focus-visible"))
}

function useCoarsePointer() {
  const [coarse, setCoarse] = React.useState(false)
  React.useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)")
    const on = () => setCoarse(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return coarse
}

export function Terminal({
  ref,
  onData,
  onBinary,
  onResize,
  onReady,
  fontSize = 13,
  lineHeight = 1.2,
  scrollback = 5000,
  cursorBlink = true,
  active = true,
  autoFocus,
  exit,
  onRestart,
  keyBar = "auto",
  className,
  "aria-label": ariaLabel = "终端",
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: TerminalProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const host = React.useRef<HTMLDivElement>(null)
  const term = React.useRef<XTerm | null>(null)
  const fitter = React.useRef<FitAddon | null>(null)
  const queue = React.useRef<(string | Uint8Array)[]>([])
  const leaving = React.useRef(false)
  const [error, setError] = React.useState<string | null>(null)
  const [ctrl, setCtrl] = React.useState(false)
  const ctrlRef = React.useRef(false)
  const hintId = React.useId()
  const coarse = useCoarsePointer()
  const cb = React.useRef({ onData, onBinary, onResize, onReady })
  cb.current = { onData, onBinary, onResize, onReady }
  // 加载 xterm 期间 props 可能变, 建实例时读最新的
  const latest = React.useRef({ fontSize, lineHeight, scrollback, cursorBlink, exit, active, autoFocus })
  latest.current = { fontSize, lineHeight, scrollback, cursorBlink, exit, active, autoFocus }
  const lastSize = React.useRef<TerminalSize | null>(null)
  const notifyResize = React.useCallback((size: TerminalSize) => {
    const prev = lastSize.current
    if (prev && prev.cols === size.cols && prev.rows === size.rows) return
    lastSize.current = size
    cb.current.onResize?.(size)
  }, [])

  const armCtrl = React.useCallback((on: boolean) => {
    ctrlRef.current = on
    setCtrl(on)
  }, [])

  const fit = React.useCallback(() => {
    const el = host.current
    if (!el || !fitter.current || el.clientWidth === 0 || el.clientHeight === 0) return
    fitter.current.fit()
  }, [])

  const leave = React.useCallback(() => {
    leaving.current = true
    term.current?.blur()
    root.current?.focus()
  }, [])

  React.useImperativeHandle(
    ref,
    () => ({
      write: (data) => (term.current ? term.current.write(data) : queue.current.push(data)),
      input: (data) => term.current?.input(data, true),
      clear: () => term.current?.clear(),
      reset: () => term.current?.reset(),
      focus: () => term.current?.focus(),
      fit,
      selection: () => term.current?.getSelection() ?? "",
      size: () => (term.current ? { cols: term.current.cols, rows: term.current.rows } : null),
    }),
    [fit]
  )

  // 建一次 xterm; 之后的选项变化各自就地改
  React.useEffect(() => {
    const el = root.current
    const box = host.current
    if (!el || !box) return
    let disposed = false
    let ro: ResizeObserver | null = null
    let frame = 0
    const family = readFont(el)
    const fonts = document.fonts?.load(`${latest.current.fontSize}px ${family}`).catch(() => undefined)
    Promise.all([import("@xterm/xterm"), import("@xterm/addon-fit"), fonts])
      .then(([{ Terminal: XTermCtor }, { FitAddon: Fit }]) => {
        if (disposed) return
        const o = latest.current
        const t = new XTermCtor({ fontFamily: family, fontSize: o.fontSize, lineHeight: o.lineHeight, scrollback: o.scrollback, cursorBlink: o.cursorBlink, disableStdin: Boolean(o.exit), theme: readTheme(el) })
        const f = new Fit()
        t.loadAddon(f)
        t.open(box)
        if (t.textarea) t.textarea.tabIndex = -1
        term.current = t
        fitter.current = f
        // 上一次单独按下 Esc 的时间; 中间按了别的键就作废, 长按的自动重复不算
        let lastEsc: number | null = null
        t.attachCustomKeyEventHandler((e) => {
          if (e.type !== "keydown") return true
          if (e.ctrlKey && e.shiftKey && e.key.startsWith("Arrow")) {
            lastEsc = null
            leave()
            return false
          }
          if (e.key !== "Escape" || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) {
            if (!["Control", "Shift", "Alt", "Meta"].includes(e.key)) lastEsc = null
            return true
          }
          if (e.repeat) return true
          if (lastEsc !== null && e.timeStamp - lastEsc < ESC_LEAVE_MS) {
            lastEsc = null
            leave()
            return false
          }
          lastEsc = e.timeStamp
          return true
        })
        t.onData((d) => {
          if (ctrlRef.current) {
            const chord = ctrlChord(d)
            armCtrl(false)
            if (chord) d = chord
          }
          cb.current.onData?.(d)
        })
        t.onBinary((d) => cb.current.onBinary?.(d))
        t.onResize((s) => notifyResize({ cols: s.cols, rows: s.rows }))
        for (const chunk of queue.current) t.write(chunk)
        queue.current = []
        // 藏着的标签量不出尺寸, 不报默认的 80x24; 显示出来时 ResizeObserver 再算
        if (box.clientWidth > 0 && box.clientHeight > 0) {
          fit()
          notifyResize({ cols: t.cols, rows: t.rows })
          if (latest.current.active && latest.current.autoFocus && !keyboardElsewhere(el)) t.focus()
        }
        ro = new ResizeObserver(() => {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(fit)
        })
        ro.observe(box)
        cb.current.onReady?.()
      })
      .catch((e: unknown) => !disposed && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      ro?.disconnect()
      term.current?.dispose()
      term.current = null
      fitter.current = null
    }
  }, [armCtrl, fit, leave, notifyResize])

  React.useEffect(() => {
    const t = term.current
    if (!t) return
    t.options.fontSize = fontSize
    t.options.lineHeight = lineHeight
    t.options.scrollback = scrollback
    t.options.cursorBlink = cursorBlink
    fit()
  }, [fontSize, lineHeight, scrollback, cursorBlink, fit])

  React.useEffect(() => {
    if (term.current) term.current.options.disableStdin = Boolean(exit)
  }, [exit])

  // 亮暗 / 皮肤切换: 盯住每一层祖先的 class, style, data-theme (主题可能挂在任意一层), 再加系统配色
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    let frame = 0
    const apply = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const t = term.current
        if (!t) return
        t.options.theme = readTheme(el)
        const family = readFont(el)
        if (t.options.fontFamily !== family) t.options.fontFamily = family
      })
    }
    const mo = new MutationObserver(apply)
    // style 只看根元素 (主题脚本在那里写 color-scheme); 祖先的 style 常随布局变 (抽屉高度), 不必每次重读
    for (let n: HTMLElement | null = el.parentElement; n; n = n.parentElement) mo.observe(n, { attributes: true, attributeFilter: n === document.documentElement ? ["class", "style", "data-theme"] : ["class", "data-theme"] })
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    mq.addEventListener("change", apply)
    return () => {
      cancelAnimationFrame(frame)
      mo.disconnect()
      mq.removeEventListener("change", apply)
    }
  }, [])

  React.useEffect(() => {
    if (!active) return
    const frame = requestAnimationFrame(() => {
      fit()
      if (autoFocus && !keyboardElsewhere(root.current)) term.current?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [active, autoFocus, fit])

  const press = (key: TerminalKey) => {
    const t = term.current
    if (!t || exit) return
    t.input(keySequence(key, t.modes.applicationCursorKeysMode), true)
    t.focus()
  }

  const showKeys = keyBar === true || (keyBar === "auto" && coarse)

  return (
    <div
      ref={root}
      role="group"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-describedby={hintId}
      data-slot="terminal"
      data-exited={exit ? "" : undefined}
      {...props}
      onFocus={(e) => {
        onFocus?.(e)
        if (e.target === e.currentTarget && !leaving.current) term.current?.focus()
      }}
      onBlur={(e) => {
        onBlur?.(e)
        if (e.target === e.currentTarget) leaving.current = false
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (!e.defaultPrevented && e.target === e.currentTarget && e.key === "Enter") {
          e.preventDefault()
          term.current?.focus()
        }
      }}
      className={cn(
        "relative flex min-h-0 flex-col overflow-hidden bg-[var(--terminal-background,var(--background))] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
        className
      )}
    >
      <span id={hintId} className="sr-only">
        按 Enter 进入终端; 在终端里连按两次 Esc 或按 Ctrl+Shift+方向键 离开
      </span>
      {error ? (
        <p role="alert" className="m-auto max-w-sm px-4 text-center text-sm text-muted-foreground">
          终端没能加载: {error}
        </p>
      ) : (
        <div ref={host} className={cn("min-h-0 flex-1 py-1.5 pl-2.5 pr-1", exit && "opacity-80")} />
      )}
      {exit && (
        <div role="status" className="flex h-9 shrink-0 items-center gap-2 border-t px-3 text-xs text-muted-foreground">
          <span className={cn("size-1.5 shrink-0 rounded-full", exit.code ? "bg-destructive" : "bg-muted-foreground/60")} aria-hidden />
          <span className="min-w-0 flex-1 truncate">{exitLabel(exit)}</span>
          {onRestart && (
            <Button size="xs" variant="outline" onClick={onRestart}>
              <RotateCcw />
              重开
            </Button>
          )}
        </div>
      )}
      {showKeys && !error && <KeyBar ctrl={ctrl} disabled={Boolean(exit)} onKey={press} onCtrl={() => armCtrl(!ctrlRef.current)} />}
    </div>
  )
}

const KEYS: { key: TerminalKey | "ctrl"; label: React.ReactNode; name: string }[] = [
  { key: "esc", label: "Esc", name: "Esc" },
  { key: "tab", label: "Tab", name: "Tab" },
  { key: "ctrl", label: "Ctrl", name: "Ctrl (作用于下一个键)" },
  { key: "ctrl-c", label: "^C", name: "Ctrl+C 中断" },
  { key: "left", label: "←", name: "左" },
  { key: "up", label: "↑", name: "上" },
  { key: "down", label: "↓", name: "下" },
  { key: "right", label: "→", name: "右" },
]

/** 触屏快捷键条: 按下时不抢焦点, 软键盘不收起; 不进 Tab 序列 (键盘用户直接按键) */
function KeyBar({ ctrl, disabled, onKey, onCtrl }: { ctrl: boolean; disabled: boolean; onKey: (k: TerminalKey) => void; onCtrl: () => void }) {
  return (
    <div role="toolbar" aria-label="终端快捷键" className="flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-t bg-muted/40 px-1.5 [scrollbar-width:none]">
      {KEYS.map((k) => (
        <button
          key={k.key}
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={k.name}
          aria-pressed={k.key === "ctrl" ? ctrl : undefined}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => (k.key === "ctrl" ? onCtrl() : onKey(k.key))}
          className={cn(
            "h-8 min-w-11 shrink-0 touch-manipulation rounded-md border bg-background px-2.5 font-mono text-[13px] text-foreground transition-colors active:bg-accent disabled:opacity-50",
            k.key === "ctrl" && ctrl && "border-brand bg-brand text-brand-foreground active:bg-brand"
          )}
        >
          {k.label}
        </button>
      ))}
    </div>
  )
}
