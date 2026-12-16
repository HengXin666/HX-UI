// Screens of the 工作 section besides the issue board: inbox, projects, one project, saved views
import * as React from "react";
import { Archive, ArrowUpDown, CheckCheck, FolderOpen, Inbox, Layers, Plus, Search } from "lucide-react";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import { IssueBody } from "./issue";
import { IssuesScreen } from "./issues";
import { PRIORITY_LABEL, STATUS_LABEL, ago } from "./meta";
import { EmptyState, HeaderButton, PageHeader } from "./page-kit";
import { go, href, type Loc } from "./route";
import { dispatch, useWorkspace } from "./store";
import { viewHref } from "./work-panel";
import type { StatusId } from "./types";

export function InboxScreen({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const id = loc.query.get("n");
  const items = w.inbox.filter((n) => !n.archived);
  const note = w.inbox.find((n) => n.id === id);
  const issue = note && w.issues.find((i) => i.id === note.issueId);
  if (issue && note)
    return (
      <IssueBody
        issue={issue}
        header={
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="font-semibold">收件箱</span>
            <span className="truncate text-muted-foreground">{issue.id} {issue.title}</span>
            <button type="button" onClick={() => (dispatch({ type: "inbox", id: note.id, archived: true }), go("/inbox"))} className="ml-2 inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-(--mz-hover) hover:text-foreground">
              <Archive className="size-3.5" />归档
            </button>
          </div>
        }
      />
    );
  return (
    <>
      <PageHeader actions={items.some((n) => !n.read) && <HeaderButton label="全部标为已读" onClick={() => dispatch({ type: "inboxAll", read: true })}><CheckCheck /></HeaderButton>}>
        <span className="px-1 text-sm font-semibold">收件箱</span>
      </PageHeader>
      {items.length === 0 ? (
        <EmptyState icon={<Inbox />} title="收件箱已清空" hint="有人提到你, 或你订阅的任务有更新时, 会出现在这里" />
      ) : (
        <>
          <div className="mz-scroll max-h-[45%] overflow-y-auto border-b p-2 md:hidden">
            {items.map((n) => {
              const i = w.issues.find((x) => x.id === n.issueId);
              return i ? (
                <a key={n.id} href={href("/inbox", `n=${n.id}`)} onClick={() => dispatch({ type: "inbox", id: n.id, read: true })} className="flex h-9 items-center gap-2 rounded-lg px-2 text-[13px] hover:bg-(--mz-hover)">
                  <StatusIcon status={i.status} />
                  <span className={`min-w-0 flex-1 truncate ${n.read ? "" : "font-medium"}`}>{i.title}</span>
                  <span className="text-xs text-muted-foreground">{ago(n.at, false)}</span>
                </a>
              ) : null;
            })}
          </div>
          <EmptyState icon={<Inbox strokeWidth={1.5} />} title="选择一条通知查看详情" />
        </>
      )}
    </>
  );
}

export function ProjectsScreen() {
  const w = useWorkspace();
  const [q, setQ] = React.useState("");
  const rows = w.projects.filter((p) => p.name.includes(q.trim()));
  return (
    <>
      <PageHeader actions={<HeaderButton label="新建项目"><Plus /></HeaderButton>}>
        <span className="inline-flex items-center gap-2 px-2 text-sm font-medium"><FolderOpen className="size-4" />全部项目</span>
        <label className="ml-2 hidden h-8 items-center gap-1.5 rounded-lg px-2 text-muted-foreground focus-within:bg-(--mz-hover) sm:flex">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索项目" aria-label="搜索项目" className="w-28 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground" />
        </label>
      </PageHeader>
      <div className="mz-scroll min-h-0 flex-1 overflow-auto px-2 md:px-4">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead>
            <tr className="h-9 text-left text-xs text-muted-foreground">
              <th className="pl-3 font-normal">名称</th>
              <th className="font-normal">状态</th>
              <th className="font-normal">优先级</th>
              <th className="font-normal">进度</th>
              <th className="font-normal">负责人</th>
              <th className="font-normal">截止日期</th>
              <th className="font-normal"><span className="inline-flex items-center gap-1">最近活动<ArrowUpDown className="size-3" /></span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const all = w.issues.filter((i) => i.projectId === p.id);
              const done = all.filter((i) => i.status === "done").length;
              return (
                <tr key={p.id} className="h-9 cursor-pointer hover:bg-(--mz-hover)" onClick={() => go(`/projects/${p.id}`)}>
                  <td className="rounded-l-lg pl-3"><a href={href(`/projects/${p.id}`)} className="inline-flex items-center gap-2 font-medium" onClick={(e) => e.stopPropagation()}><span className="text-xs">{p.icon}</span>{p.name}</a></td>
                  <td><ProjectStatus status={p.status} /></td>
                  <td><span className="inline-flex items-center gap-1.5"><PriorityIcon priority={p.priority} />{PRIORITY_LABEL[p.priority]}</span></td>
                  <td className="text-muted-foreground tabular-nums">{done}/{all.length}</td>
                  <td>{p.lead ? <span className="inline-flex items-center gap-1.5"><ActorAvatar w={w} actor={p.lead} size={18} />{w.agents.find((g) => g.id === p.lead!.id)?.name}</span> : <span className="text-muted-foreground">—</span>}</td>
                  <td className="text-muted-foreground">{p.due ?? "—"}</td>
                  <td className="rounded-r-lg text-muted-foreground">今天</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

const PROJECT_STATUS: Partial<Record<StatusId, [string, string]>> = {
  todo: ["计划中", "bg-muted text-muted-foreground"],
  in_progress: ["进行中", "bg-(--mz-warning)/15 text-[oklch(0.55_0.13_70)] dark:text-(--mz-warning)"],
  done: ["已完成", "bg-(--mz-info)/12 text-(--mz-info)"],
};

function ProjectStatus({ status }: { status: StatusId }) {
  const [label, tone] = PROJECT_STATUS[status] ?? [STATUS_LABEL[status], "bg-muted text-muted-foreground"];
  return <span className={`inline-flex h-5 items-center rounded-md px-1.5 text-xs font-medium ${tone}`}>{label}</span>;
}

export function ProjectScreen({ loc, id }: { loc: Loc; id: string }) {
  const w = useWorkspace();
  const p = w.projects.find((x) => x.id === id);
  if (!p) return <NotFound />;
  return (
    <IssuesScreen
      loc={loc}
      projectId={p.id}
      title={
        <nav className="flex min-w-0 items-center gap-1.5 px-1 text-sm">
          <a href={href("/projects")} className="text-muted-foreground hover:text-foreground">项目</a>
          <span className="text-muted-foreground">/</span>
          <span className="inline-flex items-center gap-1.5 truncate font-medium"><span className="text-xs">{p.icon}</span>{p.name}</span>
        </nav>
      }
    />
  );
}

export function ViewsScreen() {
  const w = useWorkspace();
  return (
    <>
      <PageHeader><span className="inline-flex items-center gap-2 px-2 text-sm font-medium"><Layers className="size-4" />全部视图</span></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto p-2 md:p-4">
        {w.views.map((v) => (
          <a key={v.id} href={viewHref(v)} className="flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] hover:bg-(--mz-hover)">
            <Layers className="size-4 text-muted-foreground" />
            <span className="font-medium">{v.name}</span>
            <span className="truncate text-muted-foreground">{v.query ? v.query.replaceAll("&", " · ") : "全部任务"}</span>
          </a>
        ))}
      </div>
    </>
  );
}

export function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="text-xl font-semibold">页面未找到</h1>
      <p className="text-[13px] text-muted-foreground">你要查找的页面不存在或已被移动。</p>
      <a href={href("/issues")} className="mt-2 rounded-md bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground">返回 Multica</a>
    </div>
  );
}
