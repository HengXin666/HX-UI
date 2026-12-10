"use client"

// Tree 的懒加载状态: 哪些枝在加载, 哪些加载失败 (带原因), 失败的枝保持展开并可重试
import * as React from "react"
import type { TreeNode } from "@/components/ui/tree-model"

const NO_FAILED: ReadonlyMap<string, string> = new Map()

export function useTreeLoad<T>(loadChildren: ((node: TreeNode<T>) => Promise<void> | void) | undefined) {
  const [pending, setPending] = React.useState<ReadonlySet<string>>(() => new Set())
  const [failed, setFailed] = React.useState<ReadonlyMap<string, string>>(NO_FAILED)

  const load = (node: TreeNode<T>) => {
    if (!loadChildren || node.disabled || !node.hasChildren || node.children?.length || pending.has(node.id)) return
    setPending((s) => new Set(s).add(node.id))
    // 重试期间保留上次的失败原因 (提示行显示 "加载中" 优先), 成功才清掉
    const done = (error?: unknown) => {
      setPending((s) => {
        const next = new Set(s)
        next.delete(node.id)
        return next
      })
      const reason = error === undefined ? null : error instanceof Error && error.message ? error.message : "加载失败"
      setFailed((m) => {
        if (reason === null && !m.has(node.id)) return m
        const next = new Map(m)
        if (reason === null) next.delete(node.id)
        else next.set(node.id, reason)
        return next
      })
    }
    Promise.resolve()
      .then(() => loadChildren(node))
      .then(() => done(), (e: unknown) => done(e ?? "加载失败"))
  }

  return { pending, failed, load }
}
