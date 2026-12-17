// Create-issue dialog: title, description and property chips; Ctrl/Cmd+Enter creates
import * as React from "react";
import { toast } from "sonner";
import { ArrowLeftRight, ChevronDown, ChevronRight, Ellipsis, Folder, Maximize2, Paperclip, Tag, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ActorAvatar, AgentFace, PriorityIcon, StatusIcon } from "./icons";
import { PRIORITY_LABEL, STATUS_LABEL, actorName, sameActor } from "./meta";
import { Picker, priorityOptions, statusOptions, useActorOptions, useLabelOptions, useProjectOptions } from "./pickers";
import { go } from "./route";
import type { CreateDefaults } from "./shell";
import { dispatch, getState, useWorkspace } from "./store";
import type { ActorRef, PriorityId, StatusId } from "./types";

interface Draft {
  title: string;
  description: string;
  status: StatusId;
  priority: PriorityId;
  assignee: ActorRef | null;
  projectId: string | null;
  labelIds: string[];
  parentId: string | null;
}

const blank = (d?: CreateDefaults): Draft => ({ title: "", description: "", status: d?.status ?? "todo", priority: "none", assignee: { kind: "agent", id: "fixture" }, projectId: d?.projectId ?? null, labelIds: [], parentId: d?.parentId ?? null });

const chip = "inline-flex h-7 items-center gap-1.5 rounded-lg border border-(--multica-edge) bg-background px-2 text-[13px] outline-none hover:bg-(--multica-hover) focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-(--multica-hover)";

export function CreateDialog({ open, defaults, onOpenChange }: { open: boolean; defaults?: CreateDefaults; onOpenChange: (o: boolean) => void }) {
  const w = useWorkspace();
  const [draft, setDraft] = React.useState<Draft>(() => blank(defaults));
  const [more, setMore] = React.useState(false);
  const [wide, setWide] = React.useState(false);
  const [agentMode, setAgentMode] = React.useState(false);
  const actors = useActorOptions();
  const projects = useProjectOptions();
  const labels = useLabelOptions();
  React.useEffect(() => {
    if (open) {
      setDraft(blank(defaults));
      setAgentMode(false);
    }
  }, [open, defaults]);
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const project = w.projects.find((p) => p.id === draft.projectId);
  const agent = draft.assignee?.kind === "agent" ? w.agents.find((g) => g.id === draft.assignee!.id) : null;
  const parent = draft.parentId ? w.issues.find((i) => i.id === draft.parentId) : null;

  const ready = agentMode ? !!draft.description.trim() : !!draft.title.trim();
  const submit = () => {
    if (!ready) return;
    const title = agentMode ? draft.description.trim().split("\n")[0].slice(0, 40) : draft.title.trim();
    dispatch({ type: "create", draft: { ...draft, title } });
    const created = getState().issues.at(-1)!;
    toast(`已创建 ${created.id}`, { description: created.title, action: { label: "查看", onClick: () => go(`/issues/${created.id}`) } });
    if (more) setDraft(blank(defaults));
    else onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-(--multica-scrim)"
        className={cn("top-[29%] translate-y-0 gap-0 rounded-xl border-(--multica-edge) bg-(--popover) p-0 shadow-(--shadow-float) sm:max-w-[672px]", wide && "top-[5%] sm:max-w-[900px]")}
        onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && (e.preventDefault(), submit())}
      >
        <div className="flex items-center gap-1 px-5 pt-4">
          <nav className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground">
            <span>{w.name}</span>
            <ChevronRight className="size-3" />
            {parent ? <span className="truncate">{parent.id} 的子任务</span> : <span className="text-foreground">{agentMode ? "通过智能体创建" : "手动创建"}</span>}
          </nav>
          <button type="button" aria-label={wide ? "还原" : "展开"} onClick={() => setWide(!wide)} className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-(--multica-hover)"><Maximize2 className="size-3.5" /></button>
          <button type="button" aria-label="关闭" onClick={() => onOpenChange(false)} className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-(--multica-hover)"><X className="size-4" /></button>
        </div>
        <DialogTitle className="sr-only">新建任务</DialogTitle>
        <DialogDescription className="sr-only">填写标题和属性后创建任务</DialogDescription>
        {agentMode ? (
          <div className="px-5">
            <div className="mt-3 flex flex-wrap items-center gap-1 text-[13px]">
              <span className="mr-2 text-muted-foreground">创建者</span>
              {w.agents.slice(0, 3).map((g) => {
                const on = draft.assignee?.kind === "agent" && draft.assignee.id === g.id;
                return (
                  <button key={g.id} type="button" aria-pressed={on} onClick={() => set({ assignee: { kind: "agent", id: g.id } })} className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-muted-foreground aria-pressed:bg-muted aria-pressed:font-medium aria-pressed:text-foreground">
                    <AgentFace hue={g.hue} size={16} />{g.name}
                  </button>
                );
              })}
              <Picker options={actors.filter((o) => o.value?.kind === "agent")} placeholder="选择智能体..." selected={(v) => sameActor(v, draft.assignee)} onPick={(v) => set({ assignee: v })}>
                <button type="button" aria-label="更多智能体" className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-(--multica-hover)"><ChevronDown className="size-4" /></button>
              </Picker>
            </div>
            <textarea autoFocus aria-label="告诉智能体要做什么" value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder="告诉智能体要做什么, 例如: 「修复网页项目中收件箱加载慢的问题」" className={cn("mt-3 w-full resize-none bg-transparent text-[15px] outline-none placeholder:text-muted-foreground", wide ? "h-80" : "h-[120px]")} />
            <div className="flex items-center gap-2 pb-3">
              <Picker options={projects} heading="项目" placeholder="移到项目..." selected={(v) => v === draft.projectId} onPick={(v) => set({ projectId: v })}>
                <button type="button" className={chip} aria-label="项目">{project ? <><span className="text-xs">{project.icon}</span>{project.name}</> : <><Folder className="size-3.5" />无项目</>}</button>
              </Picker>
              <button type="button" aria-label="更多属性" className={cn(chip, "px-1.5")}><Ellipsis className="size-4" /></button>
            </div>
          </div>
        ) : (
          <>
        <div className="px-5">
            <input autoFocus aria-label="任务标题" value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="任务标题" className="mt-3 w-full bg-transparent text-lg font-semibold outline-none placeholder:text-muted-foreground/70" />
            <textarea aria-label="添加描述" value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder="添加描述..." className={cn("mt-2 w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground", wide ? "h-80" : "h-[150px]")} />
          </div>
          {agent && (
            <p className="flex items-center gap-2 px-5 pb-2 text-xs text-muted-foreground">
              <AgentFace hue={agent.hue} size={18} />创建后 {agent.name} 会立即开始工作。
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
            <Picker options={statusOptions} heading="状态" placeholder="更改状态..." selected={(v) => v === draft.status} onPick={(v) => set({ status: v })}>
              <button type="button" className={chip} aria-label="状态"><StatusIcon status={draft.status} />{STATUS_LABEL[draft.status]}</button>
            </Picker>
            <Picker options={priorityOptions} heading="优先级" placeholder="设置优先级..." selected={(v) => v === draft.priority} onPick={(v) => set({ priority: v })}>
              <button type="button" className={chip} aria-label="优先级"><PriorityIcon priority={draft.priority} />{PRIORITY_LABEL[draft.priority]}</button>
            </Picker>
            <Picker options={actors} placeholder="指派给..." selected={(v) => sameActor(v, draft.assignee)} onPick={(v) => set({ assignee: v })}>
              <button type="button" className={chip} aria-label="负责人"><ActorAvatar w={w} actor={draft.assignee} size={16} />{actorName(w, draft.assignee)}</button>
            </Picker>
            <Picker options={labels} heading="标签" multi placeholder="添加标签..." selected={(v) => draft.labelIds.includes(v)} onPick={(v) => set({ labelIds: draft.labelIds.includes(v) ? draft.labelIds.filter((x) => x !== v) : [...draft.labelIds, v] })}>
              <button type="button" className={cn(chip, !draft.labelIds.length && "text-muted-foreground")} aria-label="标签">
                <Tag className="size-3.5" />
                {draft.labelIds.length ? w.labels.filter((l) => draft.labelIds.includes(l.id)).map((l) => l.name).join(", ") : "添加标签"}
              </button>
            </Picker>
            <Picker options={projects} heading="项目" placeholder="移到项目..." selected={(v) => v === draft.projectId} onPick={(v) => set({ projectId: v })}>
              <button type="button" className={chip} aria-label="项目">{project ? <><span className="text-xs">{project.icon}</span>{project.name}</> : <><Folder className="size-3.5" />无项目</>}</button>
            </Picker>
            <button type="button" aria-label="更多属性" className={cn(chip, "px-1.5")}><Ellipsis className="size-4" /></button>
          </div>
          </>
        )}
        <div className="flex items-center gap-2 border-t border-(--multica-edge) px-4 py-3">
          <button type="button" aria-label="添加附件" className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-(--multica-hover)"><Paperclip className="size-4" /></button>
          <button type="button" onClick={() => setAgentMode(!agentMode)} className={cn("ml-auto inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[13px] whitespace-nowrap", agentMode ? "text-muted-foreground hover:bg-(--multica-hover)" : "border border-(--mz-brand)/40 text-(--mz-brand) hover:bg-(--mz-brand)/8")}>
            <ArrowLeftRight className="size-3.5" />{agentMode ? "切换到手动" : "切换到智能体"}
          </button>
          <label className="flex items-center gap-2 text-[13px] whitespace-nowrap text-muted-foreground">
            <Switch size="sm" checked={more} onCheckedChange={setMore} aria-label="继续创建" /><span className="hidden sm:inline">继续创建</span>
          </label>
          <button type="button" onClick={submit} disabled={!ready} className="inline-flex h-8 items-center gap-2 rounded-lg bg-primary pr-1.5 pl-3 text-[13px] font-medium whitespace-nowrap text-primary-foreground transition-opacity hover:bg-primary/90 disabled:opacity-50">
            {agentMode ? "创建" : "创建任务"}
            <kbd className="hidden rounded bg-primary-foreground/15 px-1.5 py-0.5 font-sans text-[11px] sm:inline">Ctrl ↵</kbd>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
