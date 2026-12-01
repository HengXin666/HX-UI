"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { useFieldControl } from "@/components/ui/field"

function Textarea({ className, ...rest }: React.ComponentProps<"textarea">) {
  // field-sizing: content 让高度跟着内容长, 用 min-h / max-h 限定范围
  const props = useFieldControl(rest)
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow,border-color] outline-none hover:border-foreground/20 placeholder:text-muted-foreground focus-visible:border-brand/70 focus-visible:ring-[3px] focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
