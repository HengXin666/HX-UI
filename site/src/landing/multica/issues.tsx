// The issues screen: header with view picker, filters and display settings over the board or the list
import * as React from "react";
import { ChevronDown, ClipboardCheck, ListChecks, SquarePen } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Board } from "./board";
import { DisplayMenu } from "./display-menu";
import { FilterMenu } from "./filter-menu";
import { groupIssues, queryIssues, useDisplay } from "./issues-model";
import { IssueList } from "./list";
import { filterCount, writeFilters } from "./meta";
import { EmptyState, HeaderButton, PageHeader } from "./page-kit";
import { go, type Loc } from "./route";
import { useShell } from "./shell";
import { dispatch, newId, useWorkspace } from "./store";
import type { Layout } from "./types";
import { viewHref } from "./work-panel";

export function IssuesScreen({ loc, mine = false, projectId, title }: { loc: Loc; mine?: boolean; projectId?: string; title?: React.ReactNode }) {
  const w = useWorkspace();
  const d = useDisplay();
  const shell = useShell();
  const layout: Layout = loc.query.get("layout") === "list" ? "list" : "board";
  const { filters, issues } = queryIssues(w, loc.query, d, mine);
  const scoped = projectId ? issues.filter((i) => i.projectId === projectId) : issues;
  const groups = groupIssues(w, scoped, d);
  const view = mine ? w.views.find((v) => v.id === "mine") : w.views.find((v) => v.id === (loc.query.get("view") ?? "all"));
  const n = filterCount(filters);
  const path = `/${loc.parts.join("/")}`;

  const saveView = (name: string) => {
    const id = newId("v");
    const q = writeFilters(new URLSearchParams(), filters).toString();
    dispatch({ type: "view", id, name, query: q });
    go("/issues", `view=${id}&${q}`, true);
  };

  return (
    <>
      <PageHeader
        actions={
          <>
            <DisplayMenu loc={loc} layout={layout} />
            <HeaderButton label="新建任务" onClick={() => shell.openCreate({ projectId: projectId ?? null })}>
              <SquarePen />
            </HeaderButton>
          </>
        }
      >
        {title ?? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="inline-flex h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-sm font-medium outline-none hover:bg-(--mz-hover) data-[state=open]:bg-(--mz-selected)">
                <ClipboardCheck className="size-4 shrink-0" />
                <span className="truncate">{view?.name ?? "全部任务"}</span>
                <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {w.views.map((v) => (
                <DropdownMenuItem key={v.id} asChild>
                  <a href={viewHref(v)}>{v.name}</a>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <FilterMenu loc={loc} filters={filters} />
        {n > 0 && (
          <>
            <button type="button" onClick={() => go(path, writeFilters(loc.query, { status: [], priority: [], assignee: [], project: [], label: [] }), true)} className="hidden h-7 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-(--mz-hover) hover:text-foreground sm:inline-flex sm:items-center">
              重置
            </button>
            <SaveView onSave={saveView} />
          </>
        )}
      </PageHeader>
      {scoped.length === 0 && n > 0 ? (
        <EmptyState icon={<ListChecks />} title="没有符合筛选条件的任务" action={<button type="button" className="text-[13px] text-(--mz-brand) hover:underline" onClick={() => go(path, writeFilters(loc.query, { status: [], priority: [], assignee: [], project: [], label: [] }), true)}>清除筛选</button>} />
      ) : layout === "board" ? (
        <Board w={w} groups={groups} d={d} />
      ) : (
        <IssueList w={w} groups={groups} d={d} />
      )}
    </>
  );
}

function SaveView({ onSave }: { onSave: (name: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim());
    setName("");
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="hidden h-7 rounded-md bg-primary px-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 sm:inline-flex sm:items-center">保存为视图</button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 rounded-xl border-(--mz-surface-border) p-3 shadow-(--mz-menu-shadow)">
        <form onSubmit={submit} className="flex flex-col gap-2">
          <label className="text-xs text-muted-foreground" htmlFor="mz-view-name">视图名称</label>
          <input id="mz-view-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="例如: 本周要发布的" className="h-8 rounded-md border border-input bg-transparent px-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />
          <button type="submit" disabled={!name.trim()} className="h-8 rounded-md bg-primary text-[13px] font-medium text-primary-foreground disabled:opacity-50">保存</button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
