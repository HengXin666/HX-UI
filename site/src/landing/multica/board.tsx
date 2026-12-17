// Kanban board of the issues screen with cards dragged between columns
import * as React from "react";
import { Ellipsis, EyeOff, Plus } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { IssueCard } from "./card";
import { useCardDrag } from "./dnd";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import { setDisplay, type Display, type Group } from "./issues-model";
import { href } from "./route";
import { useShell } from "./shell";
import { dispatch } from "./store";
import type { Workspace } from "./types";

function GroupMark({ w, g }: { w: Workspace; g: Group }) {
  if (g.status) return <StatusIcon status={g.status} className="size-3" />;
  if (g.priority) return <PriorityIcon priority={g.priority} className="size-3" />;
  return <ActorAvatar w={w} actor={g.actor ?? null} size={14} />;
}

export function dropOnGroup(groups: Group[], id: string, col: string, before: string | null) {
  const g = groups.find((x) => x.key === col);
  if (!g) return;
  if (g.status) dispatch({ type: "move", id, status: g.status, before });
  else if (g.priority) dispatch({ type: "update", id, patch: { priority: g.priority } });
  else dispatch({ type: "update", id, patch: { assignee: g.actor ?? null } });
}

export function Board({ w, groups, d }: { w: Workspace; groups: Group[]; d: Display }) {
  const shell = useShell();
  const scroller = React.useRef<HTMLDivElement>(null);
  const { drag, onPointerDown, onClickCapture } = useCardDrag((id, col, before) => dropOnGroup(groups, id, col, before), scroller);
  const dragged = drag && w.issues.find((i) => i.id === drag.id);

  return (
    <div ref={scroller} className="mz-scroll flex min-h-0 flex-1 gap-4 overflow-x-auto overflow-y-hidden p-2" onClickCapture={onClickCapture}>
      {groups.map((g) => {
        const over = drag?.col === g.key;
        const cards = g.issues.filter((i) => i.id !== drag?.id);
        const at = over ? (drag.before ? cards.findIndex((i) => i.id === drag.before) : cards.length) : -1;
        return (
          <div key={g.key} data-col={g.key} role="group" aria-label={g.label} className={cn("group/column relative flex w-[280px] shrink-0 flex-col rounded-xl bg-muted/40 p-2 transition-shadow", over && "ring-1 ring-foreground/10")}>
            <div className="mb-2 flex items-center justify-between gap-2 px-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold">
                  <GroupMark w={w} g={g} />
                  <span className="truncate">{g.label}</span>
                </span>
                <span className="inline-flex h-6 items-center text-xs text-muted-foreground tabular-nums">{g.issues.length}</span>
              </div>
              <div className="flex items-center gap-1">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label="更多操作" className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-(--multica-hover) hover:text-foreground data-[state=open]:bg-(--multica-hover)">
                      <Ellipsis className="size-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setDisplay({ hidden: [...d.hidden, g.key] })}>
                      <EyeOff />隐藏此列
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <button type="button" aria-label="新建任务" onClick={() => shell.openCreate({ status: g.status })} className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-(--multica-hover) hover:text-foreground">
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
            <div className="relative min-h-[200px] flex-1 rounded-lg">
              <div className="mz-scroll absolute inset-0 overflow-y-auto rounded-lg p-1">
                {cards.length === 0 && !over && <p className="py-6 text-center text-xs text-muted-foreground">无任务</p>}
                {cards.map((i, n) => (
                  <React.Fragment key={i.id}>
                    {n === at && <Slot h={drag!.height} first={n === 0} />}
                    <div className={n === 0 && at !== 0 ? "" : "pt-2"}>
                      <a
                        href={href(`/issues/${i.id}`)}
                        data-card={i.id}
                        draggable={false}
                        onPointerDown={(e) => onPointerDown(e, i.id, g.key)}
                        className="group/card block select-none outline-none focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <IssueCard w={w} issue={i} d={d} />
                      </a>
                    </div>
                  </React.Fragment>
                ))}
                {at === cards.length && <Slot h={drag!.height} first={cards.length === 0} />}
              </div>
            </div>
          </div>
        );
      })}
      {dragged && drag && (
        <div className="pointer-events-none fixed z-50" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.width }} aria-hidden>
          <IssueCard w={w} issue={dragged} d={d} ghost />
        </div>
      )}
    </div>
  );
}

function Slot({ h, first }: { h: number; first: boolean }) {
  return (
    <div className={first ? "" : "pt-2"}>
      <div className="rounded-lg border border-dashed border-foreground/15 bg-foreground/[0.03]" style={{ height: h }} />
    </div>
  );
}
