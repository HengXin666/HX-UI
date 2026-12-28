"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  fromOptionKey,
  groupOptions,
  toOptionKey,
  type OptionValue,
  type SelectOption,
} from "@/components/ui/option-select-model"

export interface OptionSelectProps<V extends OptionValue = string> {
  options: readonly SelectOption<V>[]
  /** 受控值; "" 是合法选项; null 为未选 */
  value?: V | null
  defaultValue?: V
  onValueChange?: (value: V) => void
  placeholder?: React.ReactNode
  size?: "sm" | "default" | "lg"
  /** 触发器里值前的图标 */
  icon?: React.ReactNode
  disabled?: boolean
  required?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  id?: string
  "aria-label"?: string
  /** 触发器 className, 默认 w-full; 值区占满, 有 icon 时靠左 */
  className?: string
  contentClassName?: string
  position?: "popper" | "item-aligned"
}

/** 选项数组版 Select: 接受 "" 与 number 值, 回调原类型; 放在 Field 里读 label / error */
export function OptionSelect<V extends OptionValue = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  size = "default",
  icon,
  disabled,
  required,
  open,
  onOpenChange,
  id,
  "aria-label": ariaLabel,
  className,
  contentClassName,
  position = "popper",
}: OptionSelectProps<V>) {
  const groups = React.useMemo(() => groupOptions(options), [options])
  const change = React.useCallback(
    (key: string) => {
      const next = fromOptionKey(options, key)
      if (next !== undefined) onValueChange?.(next)
    },
    [options, onValueChange]
  )
  return (
    <Select
      value={toOptionKey(value)}
      defaultValue={toOptionKey(defaultValue)}
      onValueChange={change}
      disabled={disabled}
      required={required}
      open={open}
      onOpenChange={onOpenChange}
    >
      <SelectTrigger
        size={size}
        className={cn(
          "*:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1",
          className ?? "w-full"
        )}
        {...(id ? { id } : {})}
        {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
      >
        {icon}
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position={position} className={contentClassName}>
        {groups.map((g, i) => {
          const items = g.options.map((o) => (
            <SelectItem
              key={toOptionKey(o.value)}
              value={toOptionKey(o.value)!}
              disabled={o.disabled}
              textValue={o.textValue}
            >
              {o.label}
            </SelectItem>
          ))
          if (g.group === undefined) return <React.Fragment key="_">{items}</React.Fragment>
          return (
            <SelectGroup key={g.group}>
              {i > 0 && <SelectSeparator />}
              <SelectLabel>{g.group}</SelectLabel>
              {items}
            </SelectGroup>
          )
        })}
      </SelectContent>
    </Select>
  )
}

export type { OptionValue, SelectOption }
