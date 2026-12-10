"use client"

// Tree 的懒加载状态: 哪些枝在加载, 哪些加载失败 (带原因), 失败的枝保持展开并可重试
import * as React from "react"
import type { TreeNode } from "@/components/ui/tree-model"

const NO_FAILED: ReadonlyMap<string, string> = new Map()

export function useTreeLoad<T>(loadChildren: ((node: TreeNode<T>) => Promise<void> | void) | undefined) {
  const [pending, setPending] = React.useState<ReadonlySet<string>>(() => new Set())
  const [failed, setFailed] = React.useState<ReadonlyMap<string, string>>(NO_FAILED)

  const load = (node: TreeNode<T>) => {
    if (!loadChildren || !node.hasChildren || node.children?.length || pending.has(node.id)) return
    setPending((s) => new Set(s).add(node.id))
    setFailed((m) => {
      if (!m.has(node.id)) return m
      const next = new Map(m)
      next.delete(node.id)
      return next
    })
    const done = (error?: unknown) => {
      setPending((s) => {
        const next = new Set(s)
        next.delete(node.id)
        return next
      })
      if (error === undefined) return
      const reason = error instanceof Error && error.message ? error.message : "加载失败"
      setFailed((m) => new Map(m).set(node.id, reason))
    }
    Promise.resolve()
      .then(() => loadChildren(node))
      .then(() => done(), (e: unknown) => done(e ?? "加载失败"))
  }

  return { pending, failed, load }
}
