// Grouped list layout of the issues screen
import * as React from "react";
import { ChevronDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import type { Display, Group } from "./issues-model";
import { Chip } from "./page-kit";
import { StatusPicker } from "./pickers";
import { href } from "./route";
import { useShell } from "./shell";
import type { Workspace } from "./types";

export function IssueList({ w, groups, d }: { w: Workspace; groups: Group[]; d: Display }) {
  const shell = useShell();
  const [closed, setClosed] = React.useState<string[]>([]);
  return (
    <div className="mz-scroll min-h-0 flex-1 overflow-y-auto px-2 py-2 md:px-4">
      {groups.map((g) => {
        const open = !closed.includes(g.key);
        return (
          <section key={g.key} aria-label={g.label} className="mb-1">
            <div className="group/head flex h-9 items-center gap-2 rounded-lg bg-muted px-2">
              <button type="button" aria-expanded={open} aria-label={open ? "收起" : "展开"} onClick={() => setClosed(open ? [...closed, g.key] : closed.filter((k) => k !== g.key))} className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:text-foreground">
                <ChevronDown className={cn("size-3.5 transition-transform", !open && "-rotate-90")} />
              </button>
              {g.status ? <StatusIcon status={g.status} /> : g.priority ? <PriorityIcon priority={g.priority} /> : <ActorAvatar w={w} actor={g.actor ?? null} size={16} />}
              <span className="text-[13px] font-semibold">{g.label}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{g.issues.length}</span>
              <button type="button" aria-label="新建任务" onClick={() => shell.openCreate({ status: g.status })} className="ml-auto inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground">
                <Plus className="size-3.5" />
              </button>
            </div>
            {open &&
              g.issues.map((i) => {
                const project = w.projects.find((p) => p.id === i.projectId);
                return (
                  <div key={i.id} className="group/row relative flex h-9 items-center gap-2 rounded-lg px-2 hover:bg-(--multica-hover)">
                    <a href={href(`/issues/${i.id}`)} className="absolute inset-0 rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-ring" aria-label={`${i.id} ${i.title}`} />
                    <span className="inline-flex w-5 justify-center">{d.props.priority && i.priority !== "none" && <PriorityIcon priority={i.priority} />}</span>
                    <span className="w-12 shrink-0 text-xs text-muted-foreground tabular-nums">{i.id}</span>
                    <StatusPicker issue={i}>
                      <button type="button" aria-label="更改状态" className="relative z-10 inline-flex size-5 items-center justify-center rounded hover:bg-background">
                        <StatusIcon status={i.status} />
                      </button>
                    </StatusPicker>
                    <span className="min-w-0 flex-1 truncate text-[13px]">{i.title}</span>
                    {d.props.project && project && (
                      <Chip className="hidden sm:inline-flex">
                        <span className="text-xs leading-none">{project.icon}</span>
                        <span className="truncate">{project.name}</span>
                      </Chip>
                    )}
                    {d.props.due && i.due && <span className="hidden text-xs text-muted-foreground sm:inline">{i.due}</span>}
                    {d.props.assignee && <ActorAvatar w={w} actor={i.assignee} size={18} />}
                  </div>
                );
              })}
          </section>
        );
      })}
    </div>
  );
}
