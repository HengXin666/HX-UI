// Side panel of the 工作 section: pinned items, inbox, saved views and projects
import * as React from "react";
import { AlarmClock, Archive, Bell, Bot, CircleUser, ClipboardCheck, Folder, Layers, Plus } from "lucide-react";
import { StatusIcon } from "./icons";
import { ago } from "./meta";
import { MoreRow, NavRow, PanelFrame, PanelIconButton, PanelSection } from "./panel-kit";
import { href, type Loc } from "./route";
import { dispatch, useWorkspace } from "./store";
import { useShell } from "./shell";
import type { SavedView } from "./types";
import { cn } from "@/lib/utils";

const VIEW_ICON: Record<SavedView["icon"], React.ReactNode> = {
  check: <ClipboardCheck />,
  user: <CircleUser />,
  bot: <Bot />,
  bell: <Bell />,
  layers: <Layers />,
};

export function viewHref(v: SavedView) {
  if (v.id === "all") return href("/issues");
  if (v.id === "mine") return href("/my-issues");
  return href("/issues", `view=${v.id}&${v.query}`);
}

function useMore(limit: number, total: number) {
  const [open, setOpen] = React.useState(false);
  return { take: open ? total : limit, more: <MoreRow count={total - limit} open={open} onToggle={() => setOpen(!open)} /> };
}

export function WorkPanel({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const shell = useShell();
  const [page, sub] = loc.parts;
  const viewId = page === "issues" && !sub ? (loc.query.get("view") ?? "all") : page === "my-issues" ? "mine" : null;

  const pinned = w.pinned
    .map((key) => {
      if (key.startsWith("project:")) {
        const p = w.projects.find((x) => `project:${x.id}` === key);
        return p && { key, label: p.name, icon: <Folder />, to: href(`/projects/${p.id}`), active: page === "projects" && sub === p.id };
      }
      const i = w.issues.find((x) => x.id === key);
      return i && { key, label: i.title, icon: <StatusIcon status={i.status} />, to: href(`/issues/${i.id}`), active: page === "issues" && sub === i.id };
    })
    .filter((x) => !!x);
  const pin = useMore(5, pinned.length);

  const inbox = w.inbox.filter((n) => !n.archived);
  const box = useMore(5, inbox.length);
  const openId = page === "inbox" ? loc.query.get("n") : null;

  return (
    <PanelFrame title="工作">
      <PanelSection title="固定" first>
        {pinned.slice(0, pin.take).map((p) => (
          <NavRow key={p.key} href={p.to} icon={p.icon} active={p.active}>
            {p.label}
          </NavRow>
        ))}
        {pin.more}
      </PanelSection>

      <PanelSection
        collapsible={false}
        title={
          <a href={href("/inbox")} aria-current={page === "inbox" ? "page" : undefined} className={cn("-ml-1.5 inline-flex h-6 items-center rounded-md px-1.5 text-foreground/80 hover:bg-(--mz-hover)", "bg-muted/80 aria-[current=page]:bg-(--mz-selected) aria-[current=page]:text-foreground")}>
            收件箱
            {inbox.some((n) => !n.read) && <span className="sr-only">有未读</span>}
          </a>
        }
        actions={
          <div className="mr-auto -ml-1 flex flex-1 items-center gap-0.5">
            <PanelIconButton label="稍后提醒" href={href("/inbox", "tab=snoozed")}><AlarmClock /></PanelIconButton>
            <PanelIconButton label="全部归档" onClick={() => dispatch({ type: "inboxAll", archived: true })}><Archive /></PanelIconButton>
          </div>
        }
      >
        {inbox.length === 0 && <p className="px-3 py-2 text-xs text-muted-foreground">收件箱已清空</p>}
        {inbox.slice(0, box.take).map((n) => {
          const i = w.issues.find((x) => x.id === n.issueId);
          if (!i) return null;
          return (
            <NavRow
              key={n.id}
              href={href("/inbox", `n=${n.id}`)}
              active={openId === n.id}
              icon={<StatusIcon status={i.status} />}
              meta={ago(n.at, false)}
              onClick={() => dispatch({ type: "inbox", id: n.id, read: true })}
            >
              <span className={n.read ? "" : "font-medium text-foreground"}>{i.title}</span>
            </NavRow>
          );
        })}
        {box.more}
      </PanelSection>

      <PanelSection title="视图" actions={<PanelIconButton label="新建视图" onClick={() => shell.openPalette()}><Plus /></PanelIconButton>}>
        {w.views.map((v) => (
          <NavRow key={v.id} href={viewHref(v)} icon={VIEW_ICON[v.icon]} active={viewId === v.id}>
            {v.name}
          </NavRow>
        ))}
        <a href={href("/views")} className="flex h-8 items-center rounded-lg pl-[38px] text-xs text-foreground/70 hover:bg-(--mz-hover)">全部视图</a>
      </PanelSection>

      <PanelSection title="项目" actions={<PanelIconButton label="新建项目" href={href("/projects")}><Plus /></PanelIconButton>}>
        {w.projects.map((p) => (
          <NavRow key={p.id} href={href(`/projects/${p.id}`)} icon={<span className="text-[13px] leading-none">{p.icon}</span>} active={page === "projects" && sub === p.id}>
            {p.name}
          </NavRow>
        ))}
        <NavRow href={href("/projects")} icon={<Folder />} active={page === "projects" && !sub} muted>
          全部项目
        </NavRow>
      </PanelSection>
    </PanelFrame>
  );
}
