"use client"

/**
 * 文档上的签名位: 显示 SignaturePad 导出的签名, 新签名落下时墨迹闪一下暖光.
 *
 *   <SignaturePreview value={sig} className="h-11" />
 *
 * 签名按比例塞进自身盒子 (align 控制靠左或居中); SignatureSheet 的飞行动画落点用同一个 fitRect, 落地后无缝衔接.
 * 颜色: --hx-sign-ink (墨, 默认 foreground), --hx-sign-glint (落地光, 默认 chart-3 琥珀).
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import type { SignatureAlign, SignatureExport } from "@/components/ui/signature-pad-model"
import { useReducedMotion } from "@/motion/use-reduced-motion"

export { fitRect, type SignatureAlign } from "@/components/ui/signature-pad-model"

export interface SignaturePreviewProps extends React.HTMLAttributes<HTMLDivElement> {
  value: SignatureExport | null
  align?: SignatureAlign
  /** value 变成新签名时闪一下暖光 */
  glint?: boolean
  /** 暖光时长 ms */
  glintDuration?: number
}

export const SignaturePreview = React.forwardRef<HTMLDivElement, SignaturePreviewProps>(function SignaturePreview(
  { value, align = "start", glint = true, glintDuration = 700, className, ...rest },
  ref
) {
  const art = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  React.useEffect(() => {
    const el = art.current
    if (!value || !glint || reduced || !el?.animate) return
    const ink = getComputedStyle(el).color
    const glow = "var(--hx-sign-glint, var(--chart-3))"
    const a = el.animate(
      [
        { color: ink, filter: "drop-shadow(0 0 0 transparent)" },
        { color: `color-mix(in oklch, ${glow} 70%, ${ink})`, filter: `drop-shadow(0 0 5px color-mix(in oklch, ${glow} 80%, transparent))`, offset: 0.35 },
        { color: ink, filter: "drop-shadow(0 0 0 transparent)" },
      ],
      { duration: glintDuration, easing: "ease-out" }
    )
    return () => a.cancel()
  }, [value, glint, glintDuration, reduced])

  return (
    <div ref={ref} data-slot="signature-preview" className={cn("relative text-[var(--hx-sign-ink,var(--foreground))]", className)} {...rest}>
      {value && (
        <div ref={art} className="absolute inset-0">
          {value.kind === "draw" ? (
            <svg
              role="img"
              aria-label="Signature"
              viewBox={`0 0 ${value.width} ${value.height}`}
              preserveAspectRatio={align === "start" ? "xMinYMid meet" : "xMidYMid meet"}
              className="size-full"
            >
              <path fill="currentColor" d={value.path} />
            </svg>
          ) : (
            <img alt={value.text ?? "Signature"} src={value.png} className={cn("size-full object-contain", align === "start" ? "object-left" : "object-center")} />
          )}
        </div>
      )}
    </div>
  )
})

/** 按钮上自己写出来的 "Signed": 单线手写路径, 按笔顺逐笔描出 */
const SIGNED = [
  { d: "M20 9C17 5 8 5 8 11C8 17 19 18 18 25C17 32 6 33 4 27", len: 0.22 },
  {
    d: "M21 27C24 25 26 22 28 20C27 24 25 30 28 30C31 30 33 26 35 23C33 20 29 22 30 26C31 30 35 28 37 22C36 30 35 36 33 40C31 44 27 42 30 37C33 33 38 31 41 27C43 24 44 21 45 21C45 24 43 28 43 30C45 25 48 20 51 21C53 22 50 28 52 30C54 31 57 28 59 26C62 24 64 21 62 20C59 19 57 25 59 28C61 31 66 29 69 25C71 22 74 20 77 21C73 20 69 24 70 28C71 31 76 28 79 23C82 17 86 7 88 4C89 2 86 2 85 6C83 13 80 24 81 30C82 32 86 29 90 26",
    len: 0.74,
  },
  { d: "M28.5 15C28.8 15 29 15 29 15.4", len: 0.04 },
]

export interface SignedScriptProps extends React.SVGAttributes<SVGSVGElement> {
  /** 写完整个词的时长 ms; 0 直接显示 */
  duration?: number
  /** 开写前的停顿 ms */
  delay?: number
  onDone?: () => void
}

export function SignedScript({ duration = 1100, delay = 0, onDone, className, ...rest }: SignedScriptProps) {
  const root = React.useRef<SVGSVGElement>(null)
  const done = React.useRef(onDone)
  done.current = onDone
  React.useEffect(() => {
    const paths = [...(root.current?.querySelectorAll("path") ?? [])]
    if (!duration || !paths[0]?.animate) {
      done.current?.()
      return
    }
    let at = delay
    const anims = paths.map((p, i) => {
      const d = duration * SIGNED[i].len
      const a = p.animate([{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: 0.02 }, { strokeDashoffset: 0, opacity: 1 }], { duration: d, delay: at, easing: i === 1 ? "cubic-bezier(0.45, 0.05, 0.55, 0.95)" : "ease-in-out", fill: "both" })
      at += d
      return a
    })
    anims[anims.length - 1].finished.then(() => done.current?.(), () => {})
    return () => anims.forEach((a) => a.cancel())
  }, [duration, delay])
  return (
    <svg ref={root} viewBox="-2 0 98 46" aria-hidden fill="none" className={cn("overflow-visible", className)} {...rest}>
      <g transform="skewX(-14) translate(8 0)" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round">
        {SIGNED.map((s) => (
          <path key={s.d.slice(0, 12)} d={s.d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={duration ? 1 : 0} />
        ))}
      </g>
    </svg>
  )
}
