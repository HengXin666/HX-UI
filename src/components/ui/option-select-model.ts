import type * as React from "react"

/** Radix Select 不收 "" 值, 用哨兵代替 */
export const EMPTY_OPTION_VALUE = "__hx_empty__"

export type OptionValue = string | number

export interface SelectOption<V extends OptionValue = string> {
  value: V
  label: React.ReactNode
  disabled?: boolean
  /** label 非字符串时的首字跳转文本 */
  textValue?: string
  /** 同名的连续或分散选项归一组, 组名做 SelectLabel */
  group?: string
}

/** 值 -> Radix key; null 为受控的未选 (显示 placeholder) */
export function toOptionKey(value: OptionValue | null | undefined): string | undefined {
  if (value === undefined) return undefined
  if (value === null) return ""
  return String(value) || EMPTY_OPTION_VALUE
}

/** Radix key -> 原值 (保留 number 类型) */
export function fromOptionKey<V extends OptionValue>(options: readonly SelectOption<V>[], key: string): V | undefined {
  return options.find((o) => toOptionKey(o.value) === key)?.value
}

export interface OptionGroup<V extends OptionValue> {
  group?: string
  options: SelectOption<V>[]
}

/** 按 group 首次出现的顺序归组, 无 group 的归入首个无名组 */
export function groupOptions<V extends OptionValue>(options: readonly SelectOption<V>[]): OptionGroup<V>[] {
  const out: OptionGroup<V>[] = []
  const at = new Map<string | undefined, OptionGroup<V>>()
  for (const o of options) {
    let g = at.get(o.group)
    if (!g) {
      g = { group: o.group, options: [] }
      at.set(o.group, g)
      out.push(g)
    }
    g.options.push(o)
  }
  return out
}
