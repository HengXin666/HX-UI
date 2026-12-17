// Property pickers: a popover with a filterable option list, used by the issue page, the list and the create dialog
import * as React from "react";
import { Check } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import { PRIORITY_LABEL, STATUS_LABEL, sameActor } from "./meta";
import { dispatch, useWorkspace } from "./store";
import { PRIORITIES, STATUSES, type ActorRef, type Issue, type PriorityId, type StatusId } from "./types";

export interface Option<V> {
  value: V;
  label: string;
  icon?: React.ReactNode;
  group?: string;
}

export function Picker<V>({ options, selected, onPick, children, placeholder, heading, multi, align = "start" }: {
  options: Option<V>[];
  selected: (v: V) => boolean;
  onPick: (v: V) => void;
  children: React.ReactElement;
  placeholder: string;
  heading?: string;
  multi?: boolean;
  align?: "start" | "end";
}) {
  const [open, setOpen] = React.useState(false);
  const groups = [...new Set(options.map((o) => o.group ?? heading ?? ""))];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align={align} className="w-64 rounded-xl border-(--multica-edge) p-0 shadow-(--multica-menu-shadow)" onClick={(e) => e.stopPropagation()}>
        <Command loop>
          <CommandInput placeholder={placeholder} className="h-9 text-[13px]" />
          <CommandList className="max-h-72 p-1">
            <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">没有匹配的结果</CommandEmpty>
            {groups.map((g) => (
              <CommandGroup key={g} heading={g || undefined} className="p-0 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground">
                {options
                  .filter((o) => (o.group ?? heading ?? "") === g)
                  .map((o) => (
                    <CommandItem
                      key={o.label}
                      value={o.label}
                      onSelect={() => {
                        onPick(o.value);
                        if (!multi) setOpen(false);
                      }}
                      className="h-8 gap-2 rounded-md px-2 text-[13px]"
                    >
                      {o.icon}
                      <span className="flex-1 truncate">{o.label}</span>
                      <Check className={cn("size-3.5", selected(o.value) ? "opacity-100" : "opacity-0")} />
                    </CommandItem>
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export const statusOptions: Option<StatusId>[] = STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], icon: <StatusIcon status={s} /> }));
export const priorityOptions: Option<PriorityId>[] = PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p], icon: <PriorityIcon priority={p} /> }));

export function useActorOptions(): Option<ActorRef | null>[] {
  const w = useWorkspace();
  return [
    { value: null, label: "未指派", icon: <ActorAvatar w={w} actor={null} size={16} /> },
    ...w.agents.map((g) => ({ value: { kind: "agent", id: g.id } as ActorRef, label: g.name, icon: <ActorAvatar w={w} actor={{ kind: "agent", id: g.id }} size={16} />, group: "智能体" })),
    ...w.members.map((m) => ({ value: { kind: "member", id: m.id } as ActorRef, label: m.name, icon: <ActorAvatar w={w} actor={{ kind: "member", id: m.id }} size={16} />, group: "成员" })),
  ];
}

export function useProjectOptions(): Option<string | null>[] {
  const w = useWorkspace();
  return [{ value: null, label: "无项目" }, ...w.projects.map((p) => ({ value: p.id as string | null, label: p.name, icon: <span className="w-4 text-center text-xs">{p.icon}</span> }))];
}

export function useLabelOptions(): Option<string>[] {
  const w = useWorkspace();
  return w.labels.map((l) => ({ value: l.id, label: l.name, icon: <span className="size-2.5 rounded-full" style={{ background: l.color }} /> }));
}

export function StatusPicker({ issue, children }: { issue: Issue; children: React.ReactElement }) {
  return (
    <Picker options={statusOptions} heading="状态" placeholder="更改状态..." selected={(v) => v === issue.status} onPick={(v) => dispatch({ type: "move", id: issue.id, status: v, before: null })}>
      {children}
    </Picker>
  );
}

export function PriorityPicker({ issue, children }: { issue: Issue; children: React.ReactElement }) {
  return (
    <Picker options={priorityOptions} heading="优先级" placeholder="设置优先级..." selected={(v) => v === issue.priority} onPick={(v) => dispatch({ type: "update", id: issue.id, patch: { priority: v } })}>
      {children}
    </Picker>
  );
}

export function AssigneePicker({ issue, children }: { issue: Issue; children: React.ReactElement }) {
  const options = useActorOptions();
  return (
    <Picker options={options} placeholder="指派给..." selected={(v) => sameActor(v, issue.assignee)} onPick={(v) => dispatch({ type: "update", id: issue.id, patch: { assignee: v } })}>
      {children}
    </Picker>
  );
}

export function ProjectPicker({ issue, children }: { issue: Issue; children: React.ReactElement }) {
  const options = useProjectOptions();
  return (
    <Picker options={options} heading="项目" placeholder="移到项目..." selected={(v) => v === issue.projectId} onPick={(v) => dispatch({ type: "update", id: issue.id, patch: { projectId: v } })}>
      {children}
    </Picker>
  );
}

export function LabelPicker({ issue, children }: { issue: Issue; children: React.ReactElement }) {
  const options = useLabelOptions();
  const toggle = (id: string) => dispatch({ type: "update", id: issue.id, patch: { labelIds: issue.labelIds.includes(id) ? issue.labelIds.filter((x) => x !== id) : [...issue.labelIds, id] } });
  return (
    <Picker options={options} heading="标签" placeholder="添加标签..." multi selected={(v) => issue.labelIds.includes(v)} onPick={toggle}>
      {children}
    </Picker>
  );
}
