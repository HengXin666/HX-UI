"use client"

/**
 * 签署底部面板: 收起时是一条 "等你签名" 的提示条, 点开后先看单据摘要, 再翻到签名板, 签完按钮上手写出 "Signed",
 * 面板落下, 墨迹从签名板飞到文档的签名位 (target) 上, 落地闪一下暖光.
 *
 *   const slot = useRef<HTMLDivElement>(null)
 *   const [sig, setSig] = useState<SignatureExport | null>(null)
 *   <SignaturePreview ref={slot} value={sig} className="h-11" />
 *   <SignatureSheet title="Design services" details={rows} target={slot} onSign={upload} onSigned={setSig} />
 *
 * 阶段: review (摘要) -> sign (签名板) -> signing (onSign 进行中, 按钮写字) -> done (落下, 不再显示提示条).
 * onSign 抛错就退回 sign, 签名保留. 动效时长都乘 1 / speed; 系统减弱动效时全部直接到位, 不飞行.
 * 裁切一律用 overflow: clip 而不是 hidden: hidden 的容器能被 scrollIntoView / 聚焦滚动, 面板会被整块顶上去.
 * contained: 铺在最近的定位父元素里 (手机框演示), 否则固定在视口底部, 宽屏居中且不超过 480px.
 * 颜色: --hx-sign-sheet (面板, 默认 card), --hx-sign-primary (主按钮, 默认 primary), --hx-sign-attention (提示色,
 * 默认 destructive 与 warning 的混色), --hx-sign-scrim (背景压暗), 以及 SignaturePad / SignaturePreview 的变量.
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import { fitRect, type SignatureAlign, type SignatureExport } from "@/components/ui/signature-pad-model"
import { SignaturePad, type SignaturePadHandle, type SignaturePadProps } from "@/components/ui/signature-pad"
import { SignedScript } from "@/components/ui/signature-preview"
import { useReducedMotion } from "@/motion/use-reduced-motion"

export type SignaturePhase = "review" | "sign" | "signing" | "done"

export interface SignatureDetail {
  label: React.ReactNode
  value: React.ReactNode
}

export interface SignatureSheetLabels {
  status: React.ReactNode
  close: string
  next: string
  submit: string
  preview: string
  signTitle: React.ReactNode
  signDescription: React.ReactNode
}

const LABELS: SignatureSheetLabels = {
  status: "Awaiting your signature",
  close: "Close",
  next: "Add signature",
  submit: "Sign & send",
  preview: "Preview",
  signTitle: "Your signature",
  signDescription: "Draw your name or type it below",
}

/** 原作的节奏 (ms), 取自 60fps 逐帧 */
const T = { open: 600, slide: 340, writeDelay: 150, write: 1100, hold: 350, dismiss: 460, fly: 380 }
const EASE_SHEET = "cubic-bezier(0.33, 1, 0.68, 1)"
/** 翻页时两页之间的空隙, 占面板宽度的比例 (原作的两页不是紧贴着走的) */
const PAGE_GAP = 33
const PEEK = 76

export interface SignatureSheetProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  /** 摘要卡片, 每组之间一条分隔线 */
  details?: readonly (readonly SignatureDetail[])[]
  labels?: Partial<SignatureSheetLabels>
  /** 签名飞去的元素 (通常是 SignaturePreview); 不给就不飞 */
  target?: React.RefObject<HTMLElement | null>
  targetAlign?: SignatureAlign
  /** 提交签名; 返回 Promise 时按钮一直写字直到它完成 */
  onSign?: (signature: SignatureExport) => void | Promise<void>
  /** 签名落到 target 上之后 */
  onSigned?: (signature: SignatureExport) => void
  onPhaseChange?: (phase: SignaturePhase) => void
  /** 点 Preview 胶囊; 默认收起面板看文档. 传 null 不显示胶囊 */
  onPreview?: (() => void) | null
  /** 动效倍速, 1 是原作节奏 */
  speed?: number
  contained?: boolean
  padProps?: Omit<SignaturePadProps, "onInkChange">
  className?: string
}

function WarnIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="currentColor">
      <path d="M6.6 2.4a1.6 1.6 0 0 1 2.8 0l5.3 9.4a1.6 1.6 0 0 1-1.4 2.4H2.7a1.6 1.6 0 0 1-1.4-2.4z" />
      <path d="M8 5.6v3.6M8 11.2v.1" stroke="var(--hx-sign-sheet, var(--card))" strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="size-4">
      <path fill="currentColor" d="M10 4C5.6 4 2.6 7.4 1.5 9.2a1.5 1.5 0 0 0 0 1.6C2.6 12.6 5.6 16 10 16s7.4-3.4 8.5-5.2a1.5 1.5 0 0 0 0-1.6C17.4 7.4 14.4 4 10 4" />
      <circle cx="10" cy="10" r="3.1" fill="var(--hx-sign-sheet, var(--card))" />
    </svg>
  )
}

/** 把签名的副本从 from 飞到 target 里的落点; 落地后 resolve */
function fly(sig: SignatureExport, from: DOMRect, target: HTMLElement, align: SignatureAlign, duration: number) {
  const box = target.getBoundingClientRect()
  const to = fitRect(box, sig.width / sig.height, align)
  const el = document.createElement("div")
  el.setAttribute("aria-hidden", "true")
  Object.assign(el.style, {
    position: "fixed",
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
    zIndex: "2147483000",
    pointerEvents: "none",
    transformOrigin: "0 0",
    color: getComputedStyle(target).color,
  })
  if (sig.kind === "draw") el.innerHTML = `<svg viewBox="0 0 ${sig.width} ${sig.height}" width="100%" height="100%" preserveAspectRatio="none"><path fill="currentColor" d="${sig.path}"/></svg>`
  else el.innerHTML = `<img alt="" src="${sig.png}" style="width:100%;height:100%"/>`
  document.body.appendChild(el)
  const k = from.width / to.width
  const a = el.animate(
    [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${k})` }, { transform: "none" }],
    { duration, easing: "cubic-bezier(0.6, 0, 0.25, 1)", fill: "both" }
  )
  return { done: a.finished.then(() => undefined, () => undefined), remove: () => el.remove() }
}

export function SignatureSheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  details,
  labels: labelsProp,
  target,
  targetAlign = "start",
  onSign,
  onSigned,
  onPhaseChange,
  onPreview,
  speed = 1,
  contained,
  padProps,
  className,
}: SignatureSheetProps) {
  const labels = { ...LABELS, ...labelsProp }
  const reduced = useReducedMotion()
  const k = reduced ? 0 : 1 / Math.max(0.1, speed)
  const [openState, setOpenState] = React.useState(defaultOpen)
  const open = openProp ?? openState
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOpenState(v)
    onOpenChange?.(v)
  }
  const [phase, setPhaseState] = React.useState<SignaturePhase>("review")
  const setPhase = (p: SignaturePhase) => {
    setPhaseState(p)
    onPhaseChange?.(p)
  }
  const [hasInk, setHasInk] = React.useState(false)
  const pad = React.useRef<SignaturePadHandle>(null)
  const sheet = React.useRef<HTMLDivElement>(null)
  const titleId = React.useId()

  const shown = open && phase !== "done"
  const onSignPage = phase !== "review"
  const pillOn = open || phase === "done"

  const close = () => {
    if (phase === "signing") return
    setOpen(false)
    if (phase === "sign") window.setTimeout(() => setPhaseState((p) => (p === "sign" ? "review" : p)), T.open * k)
  }

  const closeRef = React.useRef(close)
  closeRef.current = close
  React.useEffect(() => {
    if (!shown) return
    sheet.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shown])

  const submit = async () => {
    const sig = pad.current?.export()
    if (!sig) return
    const from = pad.current?.inkRect()
    setPhase("signing")
    const writing = new Promise((r) => window.setTimeout(r, (T.writeDelay + T.write + T.hold) * k))
    try {
      await Promise.all([onSign?.(sig), writing])
    } catch {
      setPhase("sign")
      return
    }
    setPhase("done")
    setOpen(false)
    const el = target?.current
    if (!el || !from || !k || !el.animate) {
      onSigned?.(sig)
      return
    }
    const f = fly(sig, from, el, targetAlign, T.fly * k)
    await f.done
    onSigned?.(sig)
    requestAnimationFrame(() => requestAnimationFrame(f.remove))
  }

  const sheetTransform = phase === "done" ? "translateY(calc(100% + 64px))" : open ? "none" : `translateY(calc(100% - ${PEEK}px))`
  const primaryLabel = phase === "review" ? labels.next : labels.submit
  const primaryOn = phase === "review" || phase === "signing" || hasInk

  return (
    <div
      data-slot="signature-sheet"
      data-phase={phase}
      data-open={open}
      className={cn("pointer-events-none inset-0 overflow-clip", contained ? "absolute" : "fixed z-50", className)}
    >
      <div
        aria-hidden
        onClick={close}
        className={cn("absolute inset-0", shown && "pointer-events-auto")}
        style={{
          background: "var(--hx-sign-scrim, rgb(0 0 0 / 0.26))",
          backdropFilter: "blur(2.5px)",
          WebkitBackdropFilter: "blur(2.5px)",
          opacity: shown ? 1 : 0,
          transition: `opacity ${(shown ? 220 : T.dismiss) * k}ms ease ${shown ? 340 * k : 0}ms`,
        }}
      />
      <div
        ref={sheet}
        role={shown ? "dialog" : undefined}
        aria-modal={shown || undefined}
        aria-labelledby={titleId}
        tabIndex={-1}
        className="pointer-events-auto absolute inset-x-0 bottom-0 mx-auto max-w-[480px] outline-none"
        style={{ transform: sheetTransform, transition: `transform ${(phase === "done" ? T.dismiss : T.open) * k}ms ${phase === "done" ? "cubic-bezier(0.55, 0, 0.75, 0.3)" : EASE_SHEET}` }}
      >
        {onPreview !== null && (
          <button
            type="button"
            onClick={() => (onPreview ? onPreview() : setOpen(!open))}
            tabIndex={shown ? 0 : -1}
            style={{ opacity: pillOn ? 1 : 0, transform: `translateX(-50%) translateY(${pillOn ? 0 : 10}px) scale(${pillOn ? 1 : 0.92})`, transition: `opacity ${220 * k}ms ease, transform ${T.open * k}ms ${EASE_SHEET}` }}
            className="absolute -top-[38px] left-1/2 inline-flex h-[30px] items-center gap-1.5 rounded-full bg-[var(--hx-sign-sheet,var(--card))] pr-3 pl-2.5 text-[13px] font-medium text-foreground/85 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_6px_16px_-6px_rgb(0_0_0/0.18)] outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <EyeIcon />
            {labels.preview}
          </button>
        )}
        <div className="relative overflow-clip rounded-t-[40px] bg-[var(--hx-sign-sheet,var(--card))] pb-[max(24px,env(safe-area-inset-bottom))] text-foreground shadow-[0_-1px_0_rgb(0_0_0/0.02),0_-12px_40px_-24px_rgb(0_0_0/0.25)]">
          <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 rounded-full bg-[color-mix(in_oklch,var(--foreground)_7%,transparent)]" />
          {!open && phase !== "done" && (
            <button type="button" aria-label={`${typeof labels.status === "string" ? labels.status : ""}`.trim() || "Open"} className="absolute inset-x-0 top-0 z-20 rounded-t-[40px] outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset" style={{ height: PEEK }} onClick={() => setOpen(true)} />
          )}
          <div className="overflow-clip">
            <div
              className="flex items-start"
              style={{ gap: `${PAGE_GAP}%`, transform: onSignPage ? `translateX(-${100 + PAGE_GAP}%)` : "none", transition: `transform ${T.slide * k}ms cubic-bezier(0.45, 0, 0.25, 1)` }}
            >
              <section inert={onSignPage} className="w-full shrink-0 px-5">
                <p className="mt-[22.5px] flex h-[22px] items-center justify-center gap-1.5 text-[14px] font-medium text-[var(--hx-sign-attention,color-mix(in_oklch,var(--destructive)_55%,var(--warning)))]">
                  <WarnIcon className="size-[14px]" />
                  {labels.status}
                </p>
                <h2 id={onSignPage ? undefined : titleId} className="mt-[13px] text-center text-[31px] leading-[34px] font-semibold tracking-[-0.02em]">
                  {title}
                </h2>
                {description && <p className="mx-auto mt-[5px] max-w-[320px] text-center text-[15.5px] leading-[22px] text-muted-foreground">{description}</p>}
                {details && details.length > 0 && (
                  <dl className="mt-[24.5px] rounded-[18px] bg-[var(--hx-sign-surface,var(--muted))] px-4 text-[15px]">
                    {details.map((group, g) => (
                      <div key={g} className={cn("pt-2 pb-[6.5px]", g > 0 && "border-t border-[color-mix(in_oklch,var(--foreground)_6%,transparent)]")}>
                        {group.map((row, i) => (
                          <div key={i} className="flex h-[37px] items-center justify-between gap-4">
                            <dt className="text-muted-foreground">{row.label}</dt>
                            <dd className="flex items-center gap-1.5 font-medium">{row.value}</dd>
                          </div>
                        ))}
                      </div>
                    ))}
                  </dl>
                )}
              </section>
              <section inert={!onSignPage} className="w-full shrink-0 px-5">
                <h2 id={onSignPage ? titleId : undefined} className="mt-[26px] text-center text-[31px] leading-[36px] font-semibold tracking-[-0.02em]">
                  {labels.signTitle}
                </h2>
                <p className="mt-[3px] text-center text-[15.5px] leading-[21.5px] text-muted-foreground">{labels.signDescription}</p>
                <SignaturePad ref={pad} {...padProps} inkHidden={phase === "done" && !!target?.current && k > 0} disabled={phase !== "sign" || padProps?.disabled} onInkChange={setHasInk} className={cn("mt-[22px]", padProps?.className)} />
              </section>
            </div>
          </div>
          <div className="mt-[25px] flex gap-2 px-5">
            <button
              type="button"
              onClick={close}
              className="h-[46px] rounded-full bg-[color-mix(in_oklch,var(--foreground)_5%,transparent)] px-[18px] text-[15px] font-medium text-foreground/85 outline-none transition-transform duration-100 focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-[0.97]"
            >
              {labels.close}
            </button>
            <button
              type="button"
              aria-disabled={!primaryOn || phase === "signing"}
              aria-label={phase === "signing" ? "Signed" : undefined}
              onClick={() => (phase === "review" ? setPhase("sign") : phase === "sign" && hasInk ? submit() : undefined)}
              className={cn(
                "relative grid h-[46px] flex-1 place-items-center overflow-hidden rounded-full text-[15px] font-medium text-[var(--hx-sign-on-primary,var(--primary-foreground))] outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2",
                primaryOn && phase !== "signing" && "active:scale-[0.97]"
              )}
              style={{
                backgroundColor: primaryOn
                  ? "var(--hx-sign-primary, var(--primary))"
                  : "color-mix(in oklch, var(--hx-sign-primary, var(--primary)) 27%, var(--hx-sign-sheet, var(--card)))",
                boxShadow: primaryOn ? "0 10px 18px -10px rgb(0 0 0 / 0.55), 0 2px 4px -2px rgb(0 0 0 / 0.2)" : "0 8px 16px -12px rgb(0 0 0 / 0.25)",
                transition: `background-color ${180 * k}ms ease, box-shadow ${180 * k}ms ease, transform 100ms ease`,
              }}
            >
              <span
                aria-hidden
                className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent"
                style={{ opacity: primaryOn ? 1 : 0, transition: `opacity ${180 * k}ms ease` }}
              />
              {[labels.next, labels.submit].map((l) => (
                <span
                  key={l}
                  className="relative col-start-1 row-start-1"
                  style={
                    phase === "review" || phase === "sign" ? (l === primaryLabel ? { opacity: 1, transition: `opacity ${150 * k}ms ease ${130 * k}ms` } : { opacity: 0, transition: `opacity ${100 * k}ms ease` }) : { opacity: 0, transition: `opacity ${100 * k}ms ease` }
                  }
                >
                  {l}
                </span>
              ))}
              {(phase === "signing" || phase === "done") && <SignedScript delay={T.writeDelay * k} duration={T.write * k} className="relative col-start-1 row-start-1 h-[32px] w-[70px]" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
