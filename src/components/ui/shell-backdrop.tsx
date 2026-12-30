import * as React from "react"
import { cn } from "@/lib/utils"

export interface ShellBackdropProps extends React.ComponentProps<"div"> {
  /** 壁纸图片地址; 不给时 aurora 变体用强调色画一层抽象渐变, none 变体只有外壳底色 */
  image?: string
  variant?: "aurora" | "none"
  /** 用外壳底色压暗的程度, 0..1 */
  dim?: number
  /** 图片模糊 (px) */
  blur?: number
  /** start: 侧栏那一侧渐隐回外壳底色, 文字区保持安静 */
  calm?: "start" | "none"
  /** fixed 铺满视口 (默认), absolute 铺满最近的定位父元素 */
  position?: "fixed" | "absolute"
}

/**
 * 壁纸层: 放在外壳最前面 (z 轴在最后), 配 data-material="glass" / "relief" 让侧栏和内容面透出来.
 * 父元素不要有不透明背景. 图片与压暗走 --hx-wallpaper / --hx-wallpaper-dim / --hx-wallpaper-blur, 宿主也可以直接写变量.
 * 系统减少透明度时只留外壳底色. 无状态, server-safe.
 */
export function ShellBackdrop({ image, variant = "aurora", dim, blur, calm = "start", position = "fixed", className, style, ...props }: ShellBackdropProps) {
  const vars: Record<string, string> = {}
  if (image) vars["--hx-wallpaper"] = `url(${JSON.stringify(image)})`
  if (dim != null) vars["--hx-wallpaper-dim"] = String(Math.min(1, Math.max(0, dim)))
  if (blur != null) vars["--hx-wallpaper-blur"] = `${Math.max(0, blur)}px`
  return (
    <div
      aria-hidden
      data-slot="shell-backdrop"
      data-variant={variant}
      data-calm={calm}
      className={cn(position === "fixed" ? "fixed" : "absolute", "pointer-events-none inset-0 -z-10 overflow-hidden", className)}
      style={{ ...vars, ...style } as React.CSSProperties}
      {...props}
    >
      <div data-slot="shell-backdrop-image" />
    </div>
  )
}
