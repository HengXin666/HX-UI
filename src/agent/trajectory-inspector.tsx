"use client";
/**
 * 轨迹记录检查器 (对标 DSH Trajectory 选中记录后的检查器): 类型, 名称, 状态, 开始时刻, 耗时 / 首 token,
 * 输入 / 输出 / 思考 token, 然后是这条记录的输入 (工具参数, 用户消息) 与输出 (工具结果, 回答, 思考全文).
 * 正文固定 13px / 20px 行高, 代码与 JSON 等宽, 长内容在区块里滚动; Esc 或关闭按钮收起.
 */
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TrajectoryRow } from "./model/trajectory";
import { formatDuration, formatTokens } from "./parts/format";

const KIND_LABEL: Record<TrajectoryRow["kind"], string> = { user: "用户", assistant: "助手", reasoning: "思考", tool: "工具", subtool: "子工具", agent: "子 Agent", text: "回答", notice: "提示" };
const STATUS_LABEL: Record<NonNullable<TrajectoryRow["status"]>, string> = { error: "失败", interrupted: "中断", denied: "已拒绝", waiting: "等批准" };

function Field({ k, v }: { k: string; v?: React.ReactNode }) {
  if (v == null || v === "") return null;
  return (
    <>
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0 truncate text-right tabular text-foreground">{v}</dd>
    </>
  );
}

function Block({ title, text }: { title: string; text?: string }) {
  if (!text) return null;
  return (
    <section className="space-y-1">
      <h4 className="text-xs font-medium text-muted-foreground">{title}</h4>
      <pre className="max-h-72 overflow-auto rounded-md border bg-muted/40 p-2 font-mono text-[12px] leading-5 whitespace-pre-wrap break-words scrollbar-thin">{text}</pre>
    </section>
  );
}

export function TrajectoryInspector({ row, now, onClose, className }: { row: TrajectoryRow; now: number; onClose: () => void; className?: string }) {
  React.useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);
  const end = row.live ? now : row.end;
  const dur = row.start != null && end != null ? formatDuration(end - row.start) : undefined;
  return (
    <aside data-slot="trajectory-inspector" aria-label="记录详情" className={cn("flex min-h-0 flex-col text-[13px] leading-5", className)}>
      <div className="flex h-9 shrink-0 items-center gap-2 border-b px-3">
        <span className="font-medium">{KIND_LABEL[row.kind]}</span>
        {row.label && <span className="min-w-0 truncate font-mono text-[12px] text-foreground/85">{row.label}</span>}
        {row.status && <span className="text-xs text-destructive">{STATUS_LABEL[row.status]}</span>}
        <button type="button" aria-label="关闭详情" onClick={onClose} className="ml-auto grid size-6 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground">
          <X className="size-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3 scrollbar-thin">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
          <Field k="开始" v={row.start != null ? new Date(row.start).toLocaleTimeString("zh-CN", { hour12: false }) : undefined} />
          <Field k="耗时" v={row.live ? `进行中 · ${dur ?? ""}` : dur} />
          <Field k="首 token" v={row.ttftMs != null ? formatDuration(row.ttftMs) : undefined} />
          <Field k="输入 token" v={row.input ? formatTokens(row.input) : undefined} />
          <Field k="输出 token" v={row.output ? formatTokens(row.output) : undefined} />
          <Field k="思考 token" v={row.think ? formatTokens(row.think) : undefined} />
          <Field k="子调用" v={row.children?.length || undefined} />
        </dl>
        <Block title="输入" text={row.detail?.input} />
        <Block title={row.kind === "reasoning" ? "思考" : "输出"} text={row.detail?.output} />
        {!row.detail?.input && !row.detail?.output && <p className="text-xs text-muted-foreground">{row.text || "这条记录没有内容"}</p>}
      </div>
    </aside>
  );
}
