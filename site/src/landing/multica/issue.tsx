// The issue page: breadcrumb header, editable title and description, subtasks, activity and comments
import * as React from "react";
import { ArrowUp, ChevronDown, ChevronRight, Ellipsis, Link2, PanelRight, Paperclip, Pin, Plus, SmilePlus, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import { IssueSide } from "./issue-side";
import { actorName, ago } from "./meta";
import { EmptyState, HeaderButton, PageHeader } from "./page-kit";
import { go, href } from "./route";
import { useShell } from "./shell";
import { dispatch, useWorkspace } from "./store";
import type { Issue, Workspace } from "./types";

function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/).map((s, i) => (s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s))}</>;
}

function Title({ issue }: { issue: Issue }) {
  const [v, setV] = React.useState(issue.title);
  React.useEffect(() => setV(issue.title), [issue.title]);
  return (
    <textarea
      aria-label="任务标题"
      rows={1}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v.trim() && v !== issue.title && dispatch({ type: "update", id: issue.id, patch: { title: v.trim() } })}
      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
      className="field-sizing-content w-full resize-none bg-transparent text-2xl leading-8 font-semibold tracking-[-0.02em] outline-none"
    />
  );
}

function Description({ issue }: { issue: Issue }) {
  const [edit, setEdit] = React.useState(false);
  const [v, setV] = React.useState(issue.description);
  if (edit)
    return (
      <textarea
        autoFocus
        aria-label="描述"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => {
          setEdit(false);
          if (v !== issue.description) dispatch({ type: "update", id: issue.id, patch: { description: v } });
        }}
        className="field-sizing-content mt-3 min-h-16 w-full resize-none rounded-md bg-transparent text-[15px] leading-6 outline-none"
      />
    );
  return (
    <button type="button" onClick={() => (setV(issue.description), setEdit(true))} className="mt-3 block w-full text-left text-[15px] leading-6">
      {issue.description ? <Rich text={issue.description} /> : <span className="text-muted-foreground">添加描述...</span>}
    </button>
  );
}

function Checklist({ issue }: { issue: Issue }) {
  if (!issue.checklist.length) return null;
  const toggle = (n: number) => dispatch({ type: "update", id: issue.id, patch: { checklist: issue.checklist.map((c, i) => (i === n ? { ...c, done: !c.done } : c)) } });
  return (
    <ul className="mt-3 space-y-1.5">
      {issue.checklist.map((c, n) => (
        <li key={n}>
          <label className="flex items-center gap-2 text-[15px]">
            <input type="checkbox" checked={c.done} onChange={() => toggle(n)} className="size-4 accent-(--mz-brand)" />
            <span className={c.done ? "text-muted-foreground" : ""}>{c.text}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function Subtasks({ w, issue }: { w: Workspace; issue: Issue }) {
  const shell = useShell();
  const [open, setOpen] = React.useState(true);
  const subs = w.issues.filter((i) => i.parentId === issue.id);
  const done = subs.filter((i) => i.status === "done").length;
  return (
    <section className="mt-10" aria-label="子任务">
      <div className="flex h-8 items-center gap-2">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1 text-[15px] font-medium">
          <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", !open && "-rotate-90")} />子任务
        </button>
        {subs.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
            <StatusIcon status="todo" className="size-3" />{done}/{subs.length}
          </span>
        )}
        <button type="button" aria-label="添加子任务" onClick={() => shell.openCreate({ parentId: issue.id, projectId: issue.projectId })} className="ml-auto inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-(--mz-hover) hover:text-foreground">
          <Plus className="size-4" />
        </button>
      </div>
      {open && subs.length > 0 && (
        <div className="mt-2 overflow-hidden rounded-xl border border-(--mz-surface-border)">
          {subs.map((s) => (
            <a key={s.id} href={href(`/issues/${s.id}`)} className="flex h-9 items-center gap-3 border-b border-(--mz-surface-border) px-3 text-sm last:border-b-0 hover:bg-(--mz-hover)">
              <PriorityIcon priority={s.priority} />
              <StatusIcon status={s.status} />
              <span className="text-xs text-muted-foreground tabular-nums">{s.id}</span>
              <span className="min-w-0 flex-1 truncate">{s.title}</span>
              <ActorAvatar w={w} actor={s.assignee} size={18} />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

type Tab = "all" | "comments" | "events";

function ActivityFeed({ w, issue }: { w: Workspace; issue: Issue }) {
  const [tab, setTab] = React.useState<Tab>("all");
  const [subscribed, setSubscribed] = React.useState(true);
  const [text, setText] = React.useState("");
  const all = w.activity.filter((a) => a.issueId === issue.id);
  const comments = all.filter((a) => a.kind === "comment");
  const shown = tab === "all" ? all : tab === "comments" ? comments : all.filter((a) => a.kind !== "comment");
  const send = () => {
    if (!text.trim()) return;
    dispatch({ type: "comment", id: issue.id, text: text.trim() });
    setText("");
  };
  const tabs: [Tab, string, number?][] = [["all", "全部"], ["comments", "仅评论", comments.length], ["events", "动态", all.length - comments.length]];
  return (
    <section className="mt-8 border-t pt-8" aria-label="动态">
      <div className="flex items-center gap-3">
        <h2 className="text-[15px] font-semibold">动态</h2>
        <div className="flex items-center rounded-lg bg-muted p-0.5" role="tablist">
          {tabs.map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("h-6 rounded-md px-2 text-xs text-muted-foreground", tab === id && "bg-background text-foreground shadow-(--mz-surface-shadow)")}>
              {label}{n !== undefined && <span className="ml-1 tabular-nums">{n}</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setSubscribed(!subscribed)} className="ml-auto text-[13px] text-muted-foreground hover:text-foreground">{subscribed ? "取消订阅" : "订阅"}</button>
      </div>
      <ul className="mt-4 space-y-2">
        {shown.map((a) =>
          a.kind === "comment" ? (
            <li key={a.id} className="rounded-xl border border-(--mz-surface-border) bg-card p-4">
              <div className="flex items-center gap-2 text-sm">
                <ActorAvatar w={w} actor={a.actor} size={20} />
                <span className="font-medium">{actorName(w, a.actor)}</span>
                <span className="text-[13px] text-muted-foreground">{ago(a.at)}</span>
              </div>
              <p className="mt-2 pl-7 text-[15px] leading-6">{a.text}</p>
            </li>
          ) : (
            <li key={a.id} className="flex items-center gap-2 px-3 text-[13px]">
              <ActorAvatar w={w} actor={a.actor} size={16} />
              <span className="font-medium">{actorName(w, a.actor)}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.text}</span>
              <span className="text-xs text-muted-foreground">{ago(a.at)}</span>
            </li>
          ),
        )}
      </ul>
      <div className="mt-3 rounded-xl border border-(--mz-surface-border) bg-card focus-within:border-ring">
        <textarea
          aria-label="留下评论"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && send()}
          placeholder="留下评论..."
          className="field-sizing-content min-h-12 w-full resize-none bg-transparent px-3 pt-3 text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-end gap-1 px-2 pb-2">
          <button type="button" aria-label="附件" className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-(--mz-hover)"><Paperclip className="size-4" /></button>
          <button type="button" aria-label="发送评论" onClick={send} disabled={!text.trim()} className="inline-flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground enabled:bg-primary enabled:text-primary-foreground disabled:opacity-60">
            <ArrowUp className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function IssueBody({ issue, header }: { issue: Issue; header?: React.ReactNode }) {
  const w = useWorkspace();
  const [side, setSide] = React.useState(true);
  const [eyes, setEyes] = React.useState(1);
  const project = w.projects.find((p) => p.id === issue.projectId);
  const pinned = w.pinned.includes(issue.id);
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader
          actions={
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <HeaderButton label="更多操作" tip={false}><Ellipsis /></HeaderButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onSelect={() => dispatch({ type: "pin", key: issue.id })}><Pin />{pinned ? "取消固定" : "固定到侧栏"}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(window.location.href)}><Link2 />复制链接</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => (dispatch({ type: "delete", id: issue.id }), go("/issues"))}><Trash2 />删除任务</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <HeaderButton label={side ? "隐藏属性" : "显示属性"} aria-pressed={side} onClick={() => setSide(!side)} className="hidden lg:inline-flex"><PanelRight /></HeaderButton>
            </>
          }
        >
          {header ?? (
            <nav aria-label="位置" className="flex min-w-0 items-center gap-1.5 text-sm">
              {project && (
                <>
                  <a href={href(`/projects/${project.id}`)} className="hidden shrink-0 items-center gap-1 text-muted-foreground hover:text-foreground sm:inline-flex"><span className="text-xs">{project.icon}</span>{project.name}</a>
                  <ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" />
                </>
              )}
              <span className="truncate font-medium">{issue.id} {issue.title}</span>
            </nav>
          )}
        </PageHeader>
        <div className="mz-scroll min-h-0 flex-1 overflow-y-auto">
          <article className="mx-auto max-w-[692px] px-6 pt-8 pb-16">
            <Title issue={issue} />
            <Description key={issue.id} issue={issue} />
            <Checklist issue={issue} />
            <div className="mt-4 flex items-center gap-1">
              <button type="button" aria-pressed={eyes > 1} onClick={() => setEyes(eyes > 1 ? 1 : 2)} className="inline-flex h-6 items-center gap-1 rounded-md border border-(--mz-info)/40 bg-(--mz-info)/10 px-2 text-xs text-(--mz-info)">👀 {eyes}</button>
              <button type="button" aria-label="添加表情" className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-(--mz-hover)"><SmilePlus className="size-3.5" /></button>
              <button type="button" aria-label="添加附件" className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-(--mz-hover)"><Paperclip className="size-3.5" /></button>
            </div>
            <Subtasks w={w} issue={issue} />
            <ActivityFeed w={w} issue={issue} />
          </article>
        </div>
      </div>
      {side && <IssueSide w={w} issue={issue} />}
    </div>
  );
}

export function IssueScreen({ id }: { id: string }) {
  const w = useWorkspace();
  const issue = w.issues.find((i) => i.id === id);
  if (!issue)
    return (
      <>
        <PageHeader />
        <EmptyState icon={<StatusIcon status="cancelled" />} title={`没有找到任务 ${id}`} action={<a href={href("/issues")} className="text-[13px] text-(--mz-brand) hover:underline">返回全部任务</a>} />
      </>
    );
  return <IssueBody issue={issue} />;
}
