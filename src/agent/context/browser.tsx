"use client";
/**
 * 上下文浏览器 (dsh-context 的 browser): 此刻 (下一次请求) 的构成, 按类别折叠的手风琴;
 * 每类: 条数, ≈tokens, 占比, 与上一步 / 上一轮相比的增量徽标; 展开列出这类的每一项 (多时可筛选)
 */
import * as React from "react";
import { ChevronRight, FolderTree, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTEXT_CATEGORIES, CONTEXT_LABEL, type ContextBreakdown, type ContextCategory, type ContextItem } from "../model/context";
import type { ContextRequest } from "../model/context-requests";
import { formatTokens } from "../parts/format";
import { Card, CAT_COLOR, dimmed, exact, pctText, Segmented, signedTokens, StackedBar, Swatch, type HoverProps } from "./parts";

/** 一类里的项多于这么多时出筛选框 */
const FILTER_AT = 8;

type Against = "step" | "turn";

/** 对比的基准: 最后一次请求 (上一步), 或当前轮之前最后一次请求 (上一轮) */
function baseline(requests: readonly ContextRequest[], against: Against, turn: number): ContextRequest | undefined {
  const last = requests[requests.length - 1];
  if (against === "step" || !last) return last;
  for (let i = requests.length - 1; i >= 0; i--) if (requests[i].turn < turn) return requests[i];
  return undefined;
}

export function ContextBrowserCard({ breakdown: b, requests, turn, topItems, hover, onHover }: HoverProps & { breakdown: ContextBreakdown; requests: readonly ContextRequest[]; turn: number; topItems: number }) {
  const [open, setOpen] = React.useState<ContextCategory | null>(null);
  const [against, setAgainst] = React.useState<Against>("step");
  const base = baseline(requests, against, turn);
  const groups = React.useMemo(() => {
    const m = new Map<ContextCategory, ContextItem[]>(CONTEXT_CATEGORIES.map((c) => [c, []]));
    for (const it of b.items) m.get(it.category)!.push(it);
    return m;
  }, [b.items]);
  return (
    <Card icon={<FolderTree />} title="上下文浏览" right={<Segmented label="对比" value={against} onChange={setAgainst} options={[["step", "上一步"], ["turn", "上一轮"]] as const} />}>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <b className="font-semibold">此刻 · 下一次请求</b>
        {b.estimatedTokens > 0 && <span className="text-muted-foreground">估算 ≈{formatTokens(b.estimatedTokens)}</span>}
        <span className="text-muted-foreground">报告 {b.reported != null ? formatTokens(b.reported) : "—"}</span>
        <span className="ml-auto text-muted-foreground" title={exact(b.total)}>
          合计 {formatTokens(b.total)}
        </span>
      </div>
      <StackedBar className="mt-2" byCategory={b.byCategory} scale={b.total} height={8} hover={hover} onHover={onHover} />
      <ul className="mt-3 grid gap-1.5">
        {CONTEXT_CATEGORIES.map((c) => {
          const list = groups.get(c) ?? [];
          const delta = base ? b.byCategory[c] - base.byCategory[c] : 0;
          return (
            <CategoryRow
              key={c}
              c={c}
              items={list}
              tokens={b.byCategory[c]}
              total={b.total}
              delta={Math.abs(delta) >= 1 ? delta : 0}
              open={open === c}
              onToggle={() => setOpen(open === c ? null : c)}
              topItems={topItems}
              hover={hover}
              onHover={onHover}
            />
          );
        })}
      </ul>
    </Card>
  );
}

function CategoryRow({ c, items, tokens, total, delta, open, onToggle, topItems, hover, onHover }: HoverProps & { c: ContextCategory; items: readonly ContextItem[]; tokens: number; total: number; delta: number; open: boolean; onToggle: () => void; topItems: number }) {
  const empty = items.length === 0;
  const id = React.useId();
  return (
    <li className={cn("min-w-0 rounded-lg border transition-opacity duration-150 motion-reduce:transition-none", dimmed(hover, c) && "opacity-50")} style={{ backgroundColor: `color-mix(in oklab, ${CAT_COLOR[c]} 7%, transparent)` }}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={empty && !open}
        onClick={onToggle}
        onMouseEnter={() => onHover?.(c)}
        onMouseLeave={() => onHover?.(null)}
        className="grid h-9 w-full min-w-0 grid-cols-[auto_auto_minmax(0,1fr)_auto_auto_2.75rem] items-center gap-x-2 px-2.5 text-left disabled:cursor-default"
      >
        <ChevronRight aria-hidden className={cn("size-3.5 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none", open && "rotate-90", empty && "opacity-40")} />
        <Swatch color={CAT_COLOR[c]} />
        <span className={cn("flex min-w-0 items-baseline gap-2", empty && "text-muted-foreground")}>
          <span className="truncate font-medium">{CONTEXT_LABEL[c]}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{items.length} 项</span>
        </span>
        {delta ? <span className={cn("rounded px-1.5 text-xs font-medium", delta > 0 ? "bg-success/15 text-success" : "bg-chart-4/15 text-chart-4")}>{signedTokens(delta)}</span> : <span />}
        <span className="text-right">≈{formatTokens(tokens)}</span>
        <span className="text-right text-muted-foreground">{pctText(tokens, total)}</span>
      </button>
      {open && (
        <div id={id} className="animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          <ItemList items={items} total={total} topItems={topItems} />
        </div>
      )}
    </li>
  );
}

function ItemList({ items, total, topItems }: { items: readonly ContextItem[]; total: number; topItems: number }) {
  const [q, setQ] = React.useState("");
  const [all, setAll] = React.useState(false);
  const needle = q.trim().toLowerCase();
  const hits = needle ? items.filter((it) => `${it.label} ${it.detail ?? ""}`.toLowerCase().includes(needle)) : items;
  const shown = all || needle ? hits : hits.slice(0, topItems);
  return (
    <div className="border-t px-2.5 pt-2 pb-2.5">
      {(items.length > FILTER_AT || q) && (
        <label className="mb-1.5 flex h-7 items-center gap-1.5 rounded-md border bg-background px-2 text-xs focus-within:ring-2 focus-within:ring-ring/50">
          <Search aria-hidden className="size-3 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="按名称或对象筛选" aria-label="筛选" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" />
        </label>
      )}
      <ol className="grid gap-px text-xs">
        {shown.map((it) => (
          <li key={it.id} title={it.detail ? `${it.label} · ${it.detail}` : it.label} className="grid h-6 min-w-0 grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-x-2 rounded px-1.5 hover:bg-accent/60">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate">{it.label}</span>
              {it.detail && <span className="truncate text-muted-foreground">{it.detail}</span>}
            </span>
            <span className="text-right">
              {it.estimated ? "≈" : ""}
              {formatTokens(it.tokens)}
            </span>
            <span className="text-right text-muted-foreground">{pctText(it.tokens, total)}</span>
          </li>
        ))}
        {needle && !hits.length && <li className="px-1.5 py-1 text-muted-foreground">没有匹配的项</li>}
      </ol>
      {!needle && hits.length > topItems && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 h-6 w-full rounded text-xs text-muted-foreground transition-colors duration-150 hover:bg-accent/60 hover:text-foreground motion-reduce:transition-none">
          {all ? "收起" : `展开全部 ${hits.length} 项`}
        </button>
      )}
    </div>
  );
}
