"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/ui/field"
import { Spin } from "@/components/ui/spin"
import { HoldButton } from "@/interactions/hold-button"

export interface ConfirmDialogProps {
  /** 打开对话框的按钮 (asChild) */
  trigger?: React.ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** destructive: 删除这类不可撤销的操作, 主按钮变红 */
  tone?: "default" | "destructive"
  /** 要求输入这段文字才能确认, 如项目名; 防手滑 */
  confirmText?: string
  /** 长按确认: 主按钮换成 HoldButton, 按住这么久 (毫秒, true 或非正数为 1500) 才执行; 防手滑的另一种做法 */
  hold?: boolean | number
  /** hold 时 onConfirm 成功后按钮上的文案, 如 "项目已删除"; 等结果时显示转圈与 confirmLabel */
  doneLabel?: React.ReactNode
  /** 可以返回 Promise: 期间按钮转圈, 不能关; 抛错则留在对话框里显示错误 */
  onConfirm: () => void | Promise<unknown>
}

/** 确认对话框: 二次确认, 异步提交, 输入名称确认, 失败重试都内置. */
function ConfirmDialog({ trigger, open: openProp, onOpenChange, title, description, confirmLabel = "确认", cancelLabel = "取消", tone = "default", confirmText, hold, doneLabel, onConfirm }: ConfirmDialogProps) {
  const [inner, setInner] = React.useState(false)
  const open = openProp ?? inner
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const [typed, setTyped] = React.useState("")
  // 长按失败后换一个 key, 按钮回到待命
  const [round, setRound] = React.useState(0)
  // 长按成功后停在完成态, 这段时间也不能关
  const [done, setDone] = React.useState(false)
  const holdMs = hold === true ? 1500 : typeof hold === "number" ? (hold > 0 ? hold : 1500) : undefined
  const setOpen = (v: boolean) => {
    if (pending || done) return
    if (!v) { setError(undefined); setTyped("") }
    setInner(v)
    onOpenChange?.(v)
  }
  const blocked = confirmText != null && typed.trim() !== confirmText
  const run = async () => {
    setError(undefined)
    setPending(true)
    try {
      await onConfirm()
      setPending(false)
      // 长按: 结果回来后才显示完成文案, 停 900ms 再关
      if (holdMs) { setDone(true); await new Promise((ok) => setTimeout(ok, 900)); setDone(false) }
      setInner(false); onOpenChange?.(false); setTyped("")
    } catch (e) {
      setPending(false)
      if (holdMs) setRound((n) => n + 1)
      setError(e instanceof Error ? e.message : "操作失败，请重试。")
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent role="alertdialog" showCloseButton={false} onInteractOutside={(e) => e.preventDefault()} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {confirmText != null && (
          <Field label={<>输入 <span className="font-mono">{confirmText}</span> 以确认</>}>
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} disabled={pending} onKeyDown={(e) => { if (e.key === "Enter" && !blocked && !pending && !holdMs) run() }} />
          </Field>
        )}
        <p aria-live="assertive" className="text-sm text-destructive empty:hidden">{error}</p>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline" disabled={pending || done} className={holdMs ? "sm:h-13" : undefined}>{cancelLabel}</Button></DialogClose>
          {holdMs ? (
            <HoldButton
              key={round}
              className="sm:flex-1"
              tone={tone === "destructive" ? "destructive" : "brand"}
              duration={holdMs}
              disabled={blocked}
              aria-busy={pending || undefined}
              check={!pending}
              doneLabel={pending ? <><Spin size="sm" variant="ring2" />{confirmLabel}</> : (doneLabel ?? confirmLabel)}
              onComplete={run}
            >
              {confirmLabel}
            </HoldButton>
          ) : <Button variant={tone === "destructive" ? "destructive" : "default"} disabled={blocked || pending} aria-busy={pending || undefined} onClick={run}>
            {pending && <Spin size="sm" variant="ring2" />}
            {confirmLabel}
          </Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export type ConfirmOptions = Omit<ConfirmDialogProps, "trigger" | "open" | "onOpenChange" | "onConfirm"> & {
  /** 确认后要做的事; 返回 Promise 时对话框转圈等它, 抛错留在对话框里可重试, 成功后 confirm() 才得到 true */
  onConfirm?: () => void | Promise<unknown>
}

type ConfirmRequest = { id: number; options: ConfirmOptions; closing: boolean; confirmed: () => void; settle: () => void }

let requests: ConfirmRequest[] = []
let nextId = 0
let hosts = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
const snapshot = () => requests

/** 命令式确认: `if (await confirm({ title: "删除？", tone: "destructive" })) ...`; 取消得到 false. 需要页面里挂一个 <ConfirmHost />; 同时多次调用会排队依次弹出 */
function confirm(options: ConfirmOptions): Promise<boolean> {
  if (hosts === 0) {
    console.error("confirm() needs a mounted <ConfirmHost />")
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    const id = nextId++
    let ok = false
    requests = [...requests, {
      id,
      options,
      closing: false,
      confirmed: () => { ok = true },
      settle: () => {
        resolve(ok)
        requests = requests.map((r) => (r.id === id ? { ...r, closing: true } : r))
        emit()
        // 等退场动画播完再卸载
        setTimeout(() => { requests = requests.filter((r) => r.id !== id); emit() }, 300)
      },
    }]
    emit()
  })
}

/** confirm() 的宿主: 在应用根部挂一次 */
function ConfirmHost() {
  const list = React.useSyncExternalStore(subscribe, snapshot, snapshot)
  React.useEffect(() => {
    hosts++
    return () => {
      // 最后一个宿主卸载: 还没答复的确认一律当取消, 不留到下一个宿主
      if (--hosts === 0) for (const r of requests) if (!r.closing) r.settle()
    }
  }, [])
  // 上一个还在退场时不弹下一个, 排队的依次出现
  const active = list.some((r) => r.closing) ? undefined : list.find((r) => !r.closing)
  return list.filter((r) => r.closing || r === active).map((r) => (
    <ConfirmDialog
      key={r.id}
      {...r.options}
      open={!r.closing}
      onOpenChange={(open) => { if (!open && !r.closing) r.settle() }}
      onConfirm={async () => { await r.options.onConfirm?.(); r.confirmed() }}
    />
  ))
}

export { ConfirmDialog, ConfirmHost, confirm }
