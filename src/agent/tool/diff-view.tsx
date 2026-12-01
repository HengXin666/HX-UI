"use client";
import * as React from "react";
import { ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DiffRow } from "../parts/diff";
import { ONE_AUTO, ONE_DARK, type HighlightToken } from "../code/highlight";
import { useHighlight } from "../code/use-highlight";
import type { CodeTheme } from "../code/code-block";

export interface DiffViewProps {
  rows: DiffRow[];
  /** 超过多少行折叠 (DSH: 9 行够放文件头 + 一对增删 + 上下各 3 行); Infinity 不折叠 */
  fold?: number;
  /** 语法高亮的语言 (Shiki id 或别名, 如 "ts", "py"); 不给按纯文本 */
  lang?: string;
  /** 配色: "dark" (默认, One Dark Pro) 或 "auto" (亮色 One Light, 暗色 One Dark Pro) */
  theme?: CodeTheme;
  /** 长行折行而不是横向滚动 */
  wrap?: boolean;
  className?: string;
}

function Tokens({ tokens }: { tokens: HighlightToken[] }) {
  return (
    <>
      {tokens.map((t, i) => (
        <span key={i} data-tk="" style={t.style} className={cn(t.fontStyle && t.fontStyle & 1 && "italic", t.fontStyle && t.fontStyle & 2 && "font-semibold")}>
          {t.content}
        </span>
      ))}
    </>
  );
}

/** 统一 diff 视图: 旧 / 新行号, 增删行底色与左侧色条, 可选语法高亮, 超长折叠 */
export function DiffView({ rows, fold = 12, lang, theme = "dark", wrap = false, className }: DiffViewProps) {
  const [open, setOpen] = React.useState(false);
  const shown = !open && rows.length > fold ? rows.slice(0, fold) : rows;
  const w = String(rows.reduce((mx, r) => Math.max(mx, r.oldNo ?? 0, r.newNo ?? 0), 0)).length;
  // 整段一起高亮 (按显示顺序拼起来), 多行字符串 / 注释的着色比逐行高亮准; hunk 行占空行保持行号对齐
  const code = React.useMemo(() => (lang ? rows.map((r) => (r.kind === "hunk" ? "" : r.text)).join("\n") : ""), [rows, lang]);
  const { lines } = useHighlight(code, lang ?? "", theme === "auto" ? ONE_AUTO : ONE_DARK);
  return (
    <div data-slot="diff" data-code-theme={theme} className={cn("hx-code overflow-hidden rounded-md border border-[var(--hx-code-border)] bg-[var(--hx-code-bg)] font-mono text-xs leading-5 text-[var(--hx-code-fg)]", className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <div className={cn("py-1", wrap ? "w-full" : "w-max min-w-full")}>
          {shown.map((r, i) =>
            r.kind === "hunk" ? (
              <div key={i} className="mt-1 bg-[var(--hx-code-hl)] px-3 py-0.5 text-[var(--hx-code-muted)] first:mt-0">{r.text}</div>
            ) : (
              <div
                key={i}
                data-kind={r.kind}
                className={cn(
                  "flex border-l-2 border-transparent",
                  r.kind === "add" && "border-[var(--hx-code-add-fg)] bg-[var(--hx-code-add)]",
                  r.kind === "del" && "border-[var(--hx-code-del-fg)] bg-[var(--hx-code-del)]",
                )}
              >
                <span aria-hidden className="shrink-0 pl-2 text-right text-[var(--hx-code-ln)] tabular select-none" style={{ width: `${w + 1}ch` }}>{r.oldNo ?? ""}</span>
                <span aria-hidden className="shrink-0 pl-2 text-right text-[var(--hx-code-ln)] tabular select-none" style={{ width: `${w + 1}ch` }}>{r.newNo ?? ""}</span>
                <span aria-hidden className={cn("w-6 shrink-0 text-center select-none", r.kind === "add" && "text-[var(--hx-code-add-fg)]", r.kind === "del" && "text-[var(--hx-code-del-fg)]")}>{r.kind === "add" ? "+" : r.kind === "del" ? "-" : ""}</span>
                <span className={cn("pr-4", wrap ? "min-w-0 break-all whitespace-pre-wrap" : "whitespace-pre")}>
                  {lines[i]?.tokens ? <Tokens tokens={lines[i].tokens!} /> : r.text || "\u200b"}
                </span>
              </div>
            ),
          )}
        </div>
      </div>
      {rows.length > fold && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-center gap-1.5 border-t border-[var(--hx-code-border)] py-1 text-[var(--hx-code-muted)] transition-colors duration-150 hover:text-[var(--hx-code-fg)]">
          <ChevronsUpDown className="size-3.5" />
          {open ? "收起" : `展开其余 ${rows.length - fold} 行`}
        </button>
      )}
    </div>
  );
}

/** +12 -3 (悬停行时上色) */
export function DiffStat({ added, removed }: { added: number; removed: number }) {
  if (!added && !removed) return null;
  return (
    <span className="font-mono tabular">
      <span className="group-hover/row:text-success">+{added}</span> <span className="group-hover/row:text-destructive">-{removed}</span>
    </span>
  );
}
