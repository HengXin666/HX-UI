// Filter menu of the issues screen; every choice is written to the url query
import * as React from "react";
import { ListFilter, Search } from "lucide-react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FIELDS, NO_FILTERS, filterCount, writeFilters, type FilterField, type Filters } from "./filters";
import { HeaderButton } from "./page-kit";
import { go, type Loc } from "./route";
import { useWorkspace } from "./store";

const sub = "w-56 rounded-xl border-(--multica-edge) shadow-(--multica-menu-shadow)";

export function FilterMenu({ loc, filters }: { loc: Loc; filters: Filters }) {
  const w = useWorkspace();
  const [q, setQ] = React.useState("");
  const path = `/${loc.parts.join("/")}`;
  const apply = (next: Filters) => {
    const query = writeFilters(loc.query, next);
    query.delete("view");
    go(path, query, true);
  };
  const toggle = (k: string, v: string) => {
    const cur = filters[k] ?? [];
    apply({ ...filters, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  const n = filterCount(filters);
  const term = q.trim();
  const hits = term ? FIELDS.flatMap((f) => f.values(w).filter((v) => v.label.includes(term) || f.label.includes(term)).map((v) => ({ f, v }))) : [];
  const summary = (f: FilterField) => {
    const sel = f.values(w).filter((v) => filters[f.key]?.includes(v.value));
    return sel.length ? `是 ${sel.map((s) => s.label).join(", ")}` : "";
  };
  const item = (f: FilterField, v: { value: string; label: string; icon?: React.ReactNode }, prefix?: boolean) => (
    <DropdownMenuCheckboxItem key={`${f.key}:${v.value}`} checked={filters[f.key]?.includes(v.value) ?? false} onSelect={(e) => e.preventDefault()} onCheckedChange={() => toggle(f.key, v.value)} className="h-8 text-[13px]">
      {v.icon}
      {prefix && <span className="text-muted-foreground">{f.label}:</span>}
      {v.label}
    </DropdownMenuCheckboxItem>
  );
  return (
    <DropdownMenu onOpenChange={(o) => !o && setQ("")}>
      <DropdownMenuTrigger asChild>
        <HeaderButton label="筛选" tip={false} className={n ? "w-auto gap-1.5 bg-muted px-2" : ""}>
          <ListFilter />
          {n > 0 && <span className="rounded bg-(--mz-brand)/12 px-1 text-xs font-medium text-(--mz-brand) tabular-nums">{n}</span>}
        </HeaderButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-xl border-(--multica-edge) p-1 shadow-(--multica-menu-shadow)">
        <div className="-mx-1 -mt-1 mb-1 flex items-center gap-2 border-b px-3">
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key !== "Escape" && e.key !== "ArrowDown" && e.stopPropagation()}
            placeholder="按字段或值筛选..."
            aria-label="按字段或值筛选"
            className="h-10 w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
          />
        </div>
        {term
          ? hits.length === 0
            ? <p className="px-2 py-3 text-xs text-muted-foreground">没有匹配的筛选项</p>
            : hits.map(({ f, v }) => item(f, v, true))
          : FIELDS.map((f) => (
              <DropdownMenuSub key={f.key}>
                <DropdownMenuSubTrigger className="h-8 gap-2 text-[13px] [&_svg]:size-4 [&_svg]:text-muted-foreground">
                  {f.icon}
                  <span className="flex-1">{f.label}</span>
                  <span className="max-w-24 truncate text-xs text-muted-foreground">{summary(f)}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className={sub}>{f.values(w).map((v) => item(f, v))}</DropdownMenuSubContent>
              </DropdownMenuSub>
            ))}
        {n > 0 && (
          <>
            <DropdownMenuSeparator />
            <button type="button" className="h-8 w-full rounded-sm px-2 text-left text-[13px] text-muted-foreground hover:bg-accent" onClick={() => apply(NO_FILTERS)}>
              清除全部筛选
            </button>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
