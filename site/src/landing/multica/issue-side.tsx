// Properties column of the issue page
import * as React from "react";
import { ChevronDown, Plus, SlidersHorizontal, Workflow, X } from "lucide-react";
import { ActorAvatar, AgentFace, PriorityIcon, StatusIcon } from "./icons";
import { PRIORITY_LABEL, STATUS_LABEL, actorName } from "./meta";
import { AssigneePicker, LabelPicker, PriorityPicker, ProjectPicker, StatusPicker } from "./pickers";
import { dispatch } from "./store";
import type { Issue, Workspace } from "./types";

const value = "flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-[13px] outline-none hover:bg-(--multica-hover) focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-(--multica-hover)";

function Prop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-2">
      <span className="w-[60px] shrink-0 text-[13px] text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

export function IssueSide({ w, issue }: { w: Workspace; issue: Issue }) {
  const project = w.projects.find((p) => p.id === issue.projectId);
  const labels = w.labels.filter((l) => issue.labelIds.includes(l.id));
  const creator = actorName(w, issue.creator);
  const created = new Date(issue.createdAt);
  const runner = issue.assignee?.kind === "agent" ? w.agents.find((g) => g.id === issue.assignee!.id) : null;
  return (
    <aside aria-label="属性" className="hidden w-[320px] shrink-0 flex-col border-l lg:flex">
      <div className="flex h-12 shrink-0 items-center gap-1 pr-3 pl-6 text-[13px] font-medium">
        属性 <ChevronDown className="size-3.5 text-muted-foreground" />
        <SlidersHorizontal className="ml-auto size-4 text-muted-foreground" aria-hidden />
      </div>
      <div className="mz-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-6">
      <div>
        <Prop label="状态">
          <StatusPicker issue={issue}>
            <button type="button" className={value} aria-label="状态"><StatusIcon status={issue.status} />{STATUS_LABEL[issue.status]}</button>
          </StatusPicker>
        </Prop>
        <Prop label="负责人">
          <AssigneePicker issue={issue}>
            <button type="button" className={value} aria-label="负责人"><ActorAvatar w={w} actor={issue.assignee} size={18} /><span className={issue.assignee ? "" : "text-muted-foreground"}>{actorName(w, issue.assignee)}</span></button>
          </AssigneePicker>
        </Prop>
        <Prop label="项目">
          <ProjectPicker issue={issue}>
            <button type="button" className={value} aria-label="项目">{project ? <><span className="text-xs">{project.icon}</span>{project.name}</> : <span className="text-muted-foreground">无项目</span>}</button>
          </ProjectPicker>
        </Prop>
        <Prop label="工作流">
          <span className={`${value} hover:bg-transparent`}><Workflow className="size-3.5 text-muted-foreground" />默认</span>
        </Prop>
        <Prop label="优先级">
          <PriorityPicker issue={issue}>
            <button type="button" className={value} aria-label="优先级"><PriorityIcon priority={issue.priority} />{PRIORITY_LABEL[issue.priority]}</button>
          </PriorityPicker>
        </Prop>
        <Prop label="标签">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 px-1">
            {labels.map((l) => (
              <span key={l.id} className="inline-flex h-5 items-center gap-1 rounded-full pr-1 pl-2 text-xs font-medium text-white" style={{ background: l.color }}>
                {l.name}
                <button type="button" aria-label={`移除标签 ${l.name}`} onClick={() => dispatch({ type: "update", id: issue.id, patch: { labelIds: issue.labelIds.filter((x) => x !== l.id) } })} className="rounded-full p-0.5 hover:bg-white/20">
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <LabelPicker issue={issue}>
              <button type="button" aria-label="添加标签" className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-(--multica-hover)">
                <Plus className="size-3.5" />{labels.length ? "" : "添加标签"}
              </button>
            </LabelPicker>
          </div>
        </Prop>
        <button type="button" className="mt-1 flex h-8 items-center gap-2 rounded-md px-1 text-[13px] text-muted-foreground hover:text-foreground">
          <Plus className="size-3.5" />添加属性
        </button>
      </div>
      <div className="my-4 border-t" />
      <div className="flex h-8 items-center gap-1 text-[13px] font-medium">执行日志 <ChevronDown className="size-3.5 text-muted-foreground" /></div>
      <p className="mt-1 text-xs text-muted-foreground">最近</p>
      {runner ? (
        <div className="mt-2 flex h-8 items-center gap-2 text-[13px]">
          <AgentFace hue={runner.hue} size={18} />
          <span className="flex-1">{runner.name} 的首次运行</span>
          <span className="text-xs text-(--success)">已完成</span>
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-muted-foreground">指派给智能体后, 运行记录会出现在这里</p>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        {creator} 创建于 {created.getMonth() + 1}月{created.getDate()}日
      </p>
      </div>
    </aside>
  );
}
