// Filter menu of the issues screen; every choice is written to the url query
import * as React from "react";
import { CircleDot, CircleUser, Folder, ListFilter, SignalHigh, Tag } from "lucide-react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import { PRIORITY_LABEL, STATUS_LABEL, filterCount, writeFilters, type FilterKey, type Filters } from "./meta";
import { HeaderButton } from "./page-kit";
import { go, type Loc } from "./route";
import { useWorkspace } from "./store";
import { PRIORITIES, STATUSES } from "./types";

interface Field {
  key: FilterKey;
  label: string;
  icon: React.ReactNode;
  values: { value: string; label: string; icon: React.ReactNode }[];
}

function useFields(): Field[] {
  const w = useWorkspace();
  return [
    { key: "status", label: "状态", icon: <CircleDot />, values: STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], icon: <StatusIcon status={s} /> })) },
    { key: "priority", label: "优先级", icon: <SignalHigh />, values: PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p], icon: <PriorityIcon priority={p} /> })) },
    {
      key: "assignee",
      label: "负责人",
      icon: <CircleUser />,
      values: [
        { value: "me", label: "我", icon: <ActorAvatar w={w} actor={{ kind: "member", id: w.me }} size={16} /> },
        { value: "none", label: "未指派", icon: <ActorAvatar w={w} actor={null} size={16} /> },
        ...w.agents.map((g) => ({ value: `agent:${g.id}`, label: g.name, icon: <ActorAvatar w={w} actor={{ kind: "agent", id: g.id }} size={16} /> })),
        ...w.members.filter((m) => m.id !== w.me).map((m) => ({ value: `member:${m.id}`, label: m.name, icon: <ActorAvatar w={w} actor={{ kind: "member", id: m.id }} size={16} /> })),
      ],
    },
    { key: "project", label: "项目", icon: <Folder />, values: [{ value: "none", label: "无项目", icon: <Folder /> }, ...w.projects.map((p) => ({ value: p.id, label: p.name, icon: <span className="w-4 text-center text-xs">{p.icon}</span> }))] },
    { key: "label", label: "标签", icon: <Tag />, values: w.labels.map((l) => ({ value: l.id, label: l.name, icon: <span className="mx-[3px] size-2.5 rounded-full" style={{ background: l.color }} /> })) },
  ];
}

export function FilterMenu({ loc, filters }: { loc: Loc; filters: Filters }) {
  const fields = useFields();
  const [q, setQ] = React.useState("");
  const path = `/${loc.parts.join("/")}`;
  const toggle = (k: FilterKey, v: string) => {
    const cur = filters[k] as string[];
    const next = { ...filters, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } as Filters;
    const query = writeFilters(loc.query, next);
    query.delete("view");
    go(path, query, true);
  };
  const n = filterCount(filters);
  const hits = q.trim() ? fields.flatMap((f) => f.values.filter((v) => v.label.includes(q.trim()) || f.label.includes(q.trim())).map((v) => ({ f, v }))) : [];
  const summary = (f: Field) => {
    const sel = f.values.filter((v) => (filters[f.key] as string[]).includes(v.value));
    return sel.length ? `是 ${sel.map((s) => s.label).join(", ")}` : "";
  };
  return (
    <div className="flex items-center gap-1">
      <DropdownMenu onOpenChange={(o) => !o && setQ("")}>
        <DropdownMenuTrigger asChild>
          <HeaderButton label="筛选" tip={false} className={n ? "w-auto gap-1.5 bg-muted px-2" : ""}>
            <ListFilter />
            {n > 0 && <span className="rounded bg-(--mz-brand)/12 px-1 text-xs font-medium text-(--mz-brand) tabular-nums">{n}</span>}
          </HeaderButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64 rounded-xl border-(--mz-surface-border) p-1 shadow-(--mz-menu-shadow)">
          <div className="flex items-center gap-2 border-b px-2 pb-1.5">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key !== "Escape" && e.key !== "ArrowDown" && e.stopPropagation()}
              placeholder="按字段或值筛选..."
              aria-label="按字段或值筛选"
              className="h-8 w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
            />
          </div>
          {q.trim()
            ? hits.length === 0
              ? <p className="px-2 py-3 text-xs text-muted-foreground">没有匹配的筛选项</p>
              : hits.map(({ f, v }) => (
                  <DropdownMenuCheckboxItem key={`${f.key}:${v.value}`} checked={(filters[f.key] as string[]).includes(v.value)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => toggle(f.key, v.value)} className="text-[13px]">
                    {v.icon}
                    <span className="text-muted-foreground">{f.label}:</span> {v.label}
                  </DropdownMenuCheckboxItem>
                ))
            : fields.map((f) => (
                <DropdownMenuSub key={f.key}>
                  <DropdownMenuSubTrigger className="h-8 gap-2 text-[13px] [&_svg]:size-4 [&_svg]:text-muted-foreground">
                    {f.icon}
                    <span className="flex-1">{f.label}</span>
                    <span className="max-w-24 truncate text-xs text-muted-foreground">{summary(f)}</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-56 rounded-xl border-(--mz-surface-border) shadow-(--mz-menu-shadow)">
                    {f.values.map((v) => (
                      <DropdownMenuCheckboxItem key={v.value} checked={(filters[f.key] as string[]).includes(v.value)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => toggle(f.key, v.value)} className="text-[13px]">
                        {v.icon}
                        {v.label}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ))}
          {n > 0 && (
            <>
              <DropdownMenuSeparator />
              <button type="button" className="w-full rounded-sm px-2 py-1.5 text-left text-[13px] text-muted-foreground hover:bg-accent" onClick={() => go(path, writeFilters(loc.query, { status: [], priority: [], assignee: [], project: [], label: [] }), true)}>
                清除全部筛选
              </button>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
