import * as React from "react"
import { cn } from "@/lib/utils"
import { Tooltip as TooltipPrimitive } from "radix-ui"

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

/* Look comes from --hx-tooltip-* vars whose defaults are the base tokens; a host overrides them (docs entry themeVars) */
const LOOK =
  "rounded-[var(--hx-tooltip-radius,calc(var(--radius)_-_2px))] bg-[var(--hx-tooltip-bg,var(--foreground))] p-[var(--hx-tooltip-padding,0.375rem_0.75rem)] text-[length:var(--hx-tooltip-text,0.75rem)] leading-[var(--hx-tooltip-leading,calc(1/0.75))] text-[var(--hx-tooltip-fg,var(--background))] [font-weight:var(--hx-tooltip-weight,400)] [box-shadow:var(--hx-tooltip-shadow,none)] [backdrop-filter:var(--hx-tooltip-backdrop,none)]"

function TooltipContent({
  className,
  arrow = true,
  sideOffset = arrow ? 0 : 6,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
  /** false drops the arrow and leaves a 6px gap instead */
  arrow?: boolean
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        data-arrow={arrow}
        sideOffset={sideOffset}
        className={cn(
          "z-50 w-fit origin-(--radix-tooltip-content-transform-origin) animate-in text-balance fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          LOOK,
          className
        )}
        {...props}
      >
        {children}
        {arrow && <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-[var(--hx-tooltip-bg,var(--foreground))] fill-[var(--hx-tooltip-bg,var(--foreground))]" />}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
