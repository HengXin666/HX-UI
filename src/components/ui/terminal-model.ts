/**
 * Terminal 的纯逻辑: 主题令牌到 xterm 配色的映射, 抽屉高度夹取, 手机快捷键条的按键序列. 服务端可用
 */

export interface TerminalSize {
  cols: number
  rows: number
}

/** xterm ITheme 里本库要填的键 */
export type TerminalThemeSlot =
  | "background"
  | "foreground"
  | "cursor"
  | "cursorAccent"
  | "selectionBackground"
  | "selectionInactiveBackground"
  | "scrollbarSliderBackground"
  | "scrollbarSliderHoverBackground"
  | "scrollbarSliderActiveBackground"
  | AnsiName
  | `bright${Capitalize<AnsiName>}`

export type AnsiName = "black" | "red" | "green" | "yellow" | "blue" | "magenta" | "cyan" | "white"

export const ANSI_NAMES: readonly AnsiName[] = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"]

/** 彩色的 6 个取哪个令牌 */
const HUES: Record<Exclude<AnsiName, "black" | "white">, string> = {
  red: "var(--destructive)",
  green: "var(--success)",
  yellow: "var(--warning)",
  blue: "var(--info)",
  magenta: "var(--chart-4)",
  cyan: "var(--chart-2)",
}

const mix = (a: string, pct: number, b: string) => `color-mix(in oklch, ${a} ${pct}%, ${b})`
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/**
 * 每个配色键对应的 CSS 颜色表达式. 都先读 --terminal-<键> (如 --terminal-red, --terminal-background), 没设再落到 HX-UI 令牌;
 * dark 指底色是深色: 亮色底上 "white" 要压暗才看得见, "bright" 一律往前景色靠 (暗底更亮, 亮底更深, 都更醒目)
 */
export function terminalThemeExprs(dark: boolean): Record<TerminalThemeSlot, string> {
  const fg = "var(--foreground)"
  const bg = "var(--background)"
  const base: Record<AnsiName, string> = {
    black: dark ? mix(fg, 30, bg) : fg,
    white: dark ? mix(fg, 82, bg) : mix(fg, 45, bg),
    ...HUES,
  }
  const out = {
    background: bg,
    foreground: fg,
    cursor: fg,
    cursorAccent: bg,
    selectionBackground: mix("var(--brand)", 32, "transparent"),
    selectionInactiveBackground: mix(fg, 14, "transparent"),
    scrollbarSliderBackground: mix(fg, 16, "transparent"),
    scrollbarSliderHoverBackground: mix(fg, 28, "transparent"),
    scrollbarSliderActiveBackground: mix(fg, 36, "transparent"),
  } as Record<TerminalThemeSlot, string>
  for (const name of ANSI_NAMES) {
    out[name] = base[name]
    const bright = `bright${cap(name)}` as TerminalThemeSlot
    out[bright] = name === "black" ? "var(--muted-foreground)" : name === "white" ? (dark ? fg : mix(fg, 30, bg)) : mix(base[name], 72, fg)
  }
  for (const k of Object.keys(out) as TerminalThemeSlot[]) out[k] = `var(--terminal-${kebab(k)}, ${out[k]})`
  return out
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/** 相对亮度 < 0.5 视为深色底 (sRGB 0-255) */
export function isDarkRgb(r: number, g: number, b: number): boolean {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5
}

/** 抽屉高度默认值 (px) */
export const TERMINAL_HEIGHT = { min: 160, max: 640, initial: 280 } as const

/** 夹到 [min, max] 并取整; max 小于 min 时以 min 为准, NaN 当作 min */
export function clampHeight(h: number, min: number, max: number): number {
  const hi = Math.max(min, max)
  return Math.round(Math.min(hi, Math.max(min, Number.isNaN(h) ? min : h)))
}

/** 快捷键条上的键 */
export type TerminalKey = "esc" | "tab" | "up" | "down" | "left" | "right" | "ctrl-c"

/** 按键对应的字节; appCursor 为终端处在应用光标模式 (vim, less 等全屏程序) 时方向键用 ESC O 前缀 */
export function keySequence(key: TerminalKey, appCursor = false): string {
  const csi = appCursor ? "\x1bO" : "\x1b["
  switch (key) {
    case "esc":
      return "\x1b"
    case "tab":
      return "\t"
    case "ctrl-c":
      return "\x03"
    case "up":
      return `${csi}A`
    case "down":
      return `${csi}B`
    case "right":
      return `${csi}C`
    case "left":
      return `${csi}D`
  }
}

/** 粘住的 Ctrl 之后键入的一个字符 -> 控制字符 (a -> \x01, [ -> ESC, 空格 -> NUL); 不是单个可组合字符时返回 null */
export function ctrlChord(data: string): string | null {
  if (data.length !== 1) return null
  if (data === " ") return "\x00"
  const code = data.charCodeAt(0)
  // 只把 ASCII a-z 转大写; 其他字符 (ß, é ...) 不参与, 免得误发 Ctrl+S 这类控制字节
  const c = code >= 0x61 && code <= 0x7a ? code - 0x20 : code
  return c >= 0x40 && c <= 0x5f ? String.fromCharCode(c & 0x1f) : null
}

/** 连按两次 Esc 的最大间隔 (ms): 第二次不发给终端, 焦点离开终端 */
export const ESC_LEAVE_MS = 400

/** 进程退出态的说明文字 */
export function exitLabel(exit: { code?: number | null; reason?: string }): string {
  if (exit.reason) return exit.reason
  if (exit.code == null) return "进程已结束"
  return exit.code === 0 ? "进程已结束, 退出码 0" : `进程已退出, 退出码 ${exit.code}`
}
