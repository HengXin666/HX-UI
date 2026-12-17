import { RotateCcwIcon } from "lucide-react"
import { ColumnResizeHandle, useColumnWidths } from "@/components/ui/column-resize"
import type { ColumnSpec } from "@/components/ui/column-resize-model"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { DemoProps } from "../types"

/** 场景: Agent 会话监控表, 两层缩进 (仓库 › 会话) 共用一套列; 拖表头列边改宽, 双击自适应, 刷新后还在 */
const COLUMNS: ColumnSpec[] = [
  { id: "state", width: 72, min: 56, max: 160 },
  { id: "title", flex: true, min: 160 },
  { id: "step", width: 160, min: 80, max: 480 },
  { id: "pr", width: 96, min: 64, max: 240 },
  { id: "last", width: 72, min: 56, max: 160 },
]
const HEAD: Record<string, string> = { state: "状态", title: "会话 · 当前计划项", step: "当前步", pr: "issue / PR", last: "最后活动" }
const ROWS = [
  { repo: "hxoa", items: [["在做", "实时活动总览每列可拖宽", "编码 web/ui/src/components/activity/ActivityTree.tsx", "#54", "12 秒前"], ["等你", "换上新版 hxoad", "等确认", "#55", "3 分钟前"]] },
  { repo: "HX-UI", items: [["在做", "做通用列宽原语并发布到界面库", "验证 npm run check", "#178", "40 秒前"], ["已完成", "业务特化分区", "-", "#176", "2 小时前"]] },
]
const ROW = "grid items-center gap-x-3 [grid-template-columns:var(--hx-cols)]"
const CELL = "min-w-0 truncate"

export default function ColumnResizeDemo({ values }: DemoProps) {
  const cols = useColumnWidths({ columns: COLUMNS, storageKey: values.persist ? "hx-demo.column-resize" : undefined })
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card text-card-foreground">
      <div className="flex items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
        <span>拖表头列边改宽, 双击自适应, 聚焦后方向键微调</span>
        <span className="flex-1" />
        <Button size="sm" variant="ghost" disabled={!cols.custom} onClick={cols.reset}>
          <RotateCcwIcon />
          重置列宽
        </Button>
      </div>
      <div ref={cols.rootRef} style={cols.style} className="overflow-x-auto py-2 text-sm">
        <div className={cn(ROW, "border-b px-3 pb-1.5 text-[11px] font-medium text-muted-foreground")}>
          {COLUMNS.map((c) => (
            <span key={c.id} data-col={c.id} className={cn(CELL, "relative")}>
              {HEAD[c.id]}
              <ColumnResizeHandle {...cols.handle(c.id, HEAD[c.id])} />
            </span>
          ))}
        </div>
        {ROWS.map((g) => (
          <div key={g.repo}>
            <div className="px-3 pt-2 pb-1 text-xs font-semibold">{g.repo}</div>
            {g.items.map((r) => (
              <div key={r[1]} className={cn(ROW, "rounded-md px-3 py-1.5 hover:bg-muted/50", values.indent && "pl-7")}>
                {r.map((v, i) => (
                  <span key={i} data-col={COLUMNS[i].id} title={v} className={cn(CELL, i === 2 && "font-mono text-xs text-muted-foreground", i === 4 && "text-xs text-muted-foreground")}>
                    {v}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
