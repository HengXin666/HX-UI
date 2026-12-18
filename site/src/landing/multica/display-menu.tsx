// Display settings popover of the issues screen: layout, grouping, ordering, columns and card properties
import { ArrowUpDown, Columns3, List } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CARD_PROPS, CARD_PROP_LABEL, GROUP_LABEL, SORT_LABEL, groupIssues, setDisplay, useDisplay, type GroupBy, type SortBy } from "./issues-model";
import { HeaderButton } from "./page-kit";
import { go, type Loc } from "./route";
import { useWorkspace } from "./store";
import type { Layout } from "./types";

const chip = "inline-flex h-6 items-center gap-1 rounded-md border border-(--multica-edge) px-2 text-xs transition-colors aria-pressed:border-transparent aria-pressed:bg-input aria-pressed:text-foreground text-muted-foreground hover:text-foreground";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

export function DisplayMenu({ loc, layout }: { loc: Loc; layout: Layout }) {
  const w = useWorkspace();
  const d = useDisplay();
  const path = `/${loc.parts.join("/")}`;
  const setLayout = (l: Layout) => {
    const q = new URLSearchParams(loc.query);
    if (l === "board") q.delete("layout");
    else q.set("layout", l);
    go(path, q, true);
  };
  const columns = groupIssues(w, w.issues, d, true);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <HeaderButton label="显示设置" tip={false}>{layout === "board" ? <Columns3 /> : <List />}</HeaderButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] rounded-xl border-(--multica-edge) p-3 shadow-(--multica-menu-shadow)">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="布局">
          {(
            [
              ["board", "看板", Columns3],
              ["list", "列表", List],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={layout === id}
              onClick={() => setLayout(id)}
              className={cn("flex flex-col items-center gap-1 rounded-md py-1.5 text-xs text-muted-foreground transition-colors", layout === id && "bg-background text-foreground shadow-(--shadow-soft)")}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-1">
          <Row label="分组">
            <Select value={d.group} onValueChange={(v) => setDisplay({ group: v as GroupBy })}>
              <SelectTrigger size="sm" className="h-8 w-36 text-[13px]" aria-label="分组"><SelectValue /></SelectTrigger>
              <SelectContent position="popper" align="end">
                {(Object.keys(GROUP_LABEL) as GroupBy[]).map((g) => <SelectItem key={g} value={g}>{GROUP_LABEL[g]}</SelectItem>)}
              </SelectContent>
            </Select>
          </Row>
          <Row label="排序">
            <div className="flex items-center gap-1">
              <span className="inline-flex size-8 items-center justify-center rounded-md border border-(--multica-edge) text-muted-foreground"><ArrowUpDown className="size-3.5" /></span>
              <Select value={d.sort} onValueChange={(v) => setDisplay({ sort: v as SortBy })}>
                <SelectTrigger size="sm" className="h-8 w-36 text-[13px]" aria-label="排序"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="end">
                  {(Object.keys(SORT_LABEL) as SortBy[]).map((s) => <SelectItem key={s} value={s}>{SORT_LABEL[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </Row>
          <Row label="显示子任务">
            <Switch checked={d.subtasks} onCheckedChange={(v) => setDisplay({ subtasks: v })} aria-label="显示子任务" />
          </Row>
        </div>
        <div className="mt-3 border-t pt-3">
          <p className="text-[13px] font-medium">{layout === "board" ? "看板选项" : "列表选项"}</p>
          <p className="mt-2 text-xs text-muted-foreground">{layout === "board" ? "列" : "分组"}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {columns.map((c) => (
              <button key={c.key} type="button" aria-pressed={!d.hidden.includes(c.key)} onClick={() => setDisplay({ hidden: toggle(d.hidden, c.key) })} className={chip}>
                {c.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">卡片属性</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CARD_PROPS.map((p) => (
              <button key={p} type="button" aria-pressed={d.props[p]} onClick={() => setDisplay({ props: { ...d.props, [p]: !d.props[p] } })} className={chip}>
                {CARD_PROP_LABEL[p]}
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
