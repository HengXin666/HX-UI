// The 团队 section: agents, squads, members, skills, runtimes and usage
import * as React from "react";
import { BarChart3, Bot, BookOpen, Cpu, Plus, Search, Server, User, UserPlus, Users } from "lucide-react";
import { ActorAvatar, AgentFace, MemberFace, StatusIcon } from "./icons";
import { NavRow, PanelFrame, PanelIconButton, PanelSection } from "./panel-kit";
import { DataTable, EmptyState, HeaderButton, PageHeader } from "./page-kit";
import { NotFound } from "./pages-work";
import { href, type Loc } from "./route";
import { dispatch, useWorkspace } from "./store";
import type { Agent } from "./types";

export function TeamPanel({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const [page] = loc.parts;
  const mine = loc.query.get("scope") === "mine";
  return (
    <PanelFrame title="团队" actions={<><PanelIconButton label="邀请成员" href={href("/members")}><UserPlus /></PanelIconButton><PanelIconButton label="新建智能体" href={href("/agents/new")}><Plus /></PanelIconButton></>}>
      <PanelSection title="智能体" first>
        <NavRow href={href("/agents")} icon={<Bot />} meta={w.agents.length} active={page === "agents" && !mine}>全部智能体</NavRow>
        <NavRow href={href("/agents", "scope=mine")} icon={<User />} meta={w.agents.filter((g) => g.owner === w.me).length} active={page === "agents" && mine}>我的智能体</NavRow>
      </PanelSection>
      <PanelSection title="小队与成员">
        <NavRow href={href("/squads")} icon={<Users />} meta={w.squads.length} active={page === "squads"}>小队</NavRow>
        <NavRow href={href("/members")} icon={<span className="flex -space-x-1">{w.members.slice(0, 3).map((m) => <MemberFace key={m.id} initials={m.initials} size={12} />)}</span>} active={page === "members"}>{w.members.length} 位成员</NavRow>
      </PanelSection>
      <PanelSection title="资源">
        <NavRow href={href("/skills")} icon={<BookOpen />} meta={w.skills.length} active={page === "skills"}>Skills</NavRow>
        <NavRow href={href("/runtimes")} icon={<Server />} meta={<span className="text-(--warning)">{w.runtimes.filter((r) => r.online).length} 个在线</span>} active={page === "runtimes"}>运行时</NavRow>
        <NavRow href={href("/usage")} icon={<BarChart3 />} active={page === "usage"}>统计</NavRow>
      </PanelSection>
    </PanelFrame>
  );
}

function Offline() {
  return <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="size-1.5 rounded-full bg-(--multica-faint)" />离线</span>;
}

function Title({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-2 px-2 text-sm font-medium [&_svg]:size-4">{icon}{children}</span>;
}

export function AgentsScreen({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const mine = loc.query.get("scope") === "mine";
  const [q, setQ] = React.useState("");
  const rows = w.agents.filter((g) => (!mine || g.owner === w.me) && g.name.includes(q.trim()));
  return (
    <>
      <PageHeader actions={<a href={href("/agents/new")} aria-label="新建智能体" className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-(--multica-hover)"><Plus className="size-[18px]" /></a>}>
        <Title icon={<Bot />}>{mine ? "我的智能体" : "全部智能体"}</Title>
        <label className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-muted-foreground focus-within:bg-(--multica-hover)">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索" aria-label="搜索智能体" className="w-24 bg-transparent text-[13px] text-foreground outline-none" />
        </label>
      </PageHeader>
      <DataTable<Agent>
        rows={rows}
        rowKey={(g) => g.id}
        rowHref={(g) => href(`/agents/${g.id}`)}
        columns={[
          { label: "智能体", width: "minmax(260px,2.4fr)", cell: (g) => <><AgentFace hue={g.hue} size={18} /><span className="font-medium">{g.name}</span><span className="truncate text-muted-foreground">{g.description}</span></> },
          { label: "状态", width: "80px", cell: () => <Offline /> },
          { label: "运行时", width: "minmax(120px,1fr)", cell: (g) => <span className="truncate text-muted-foreground"><Cpu className="mr-1 inline size-3.5" />{g.runtime}</span> },
          { label: "模型", width: "70px", cell: (g) => <span className="text-muted-foreground">{g.model}</span> },
          { label: "最近活跃", width: "80px", cell: (g) => <span className="text-muted-foreground">{g.lastActive}</span> },
          { label: "运行次数", width: "70px", cell: (g) => <span className="tabular-nums">{g.runs}</span> },
        ]}
      />
    </>
  );
}

export function AgentScreen({ id }: { id: string }) {
  const w = useWorkspace();
  const g = w.agents.find((x) => x.id === id);
  const [draft, setDraft] = React.useState({ description: g?.description ?? "", instructions: g?.instructions ?? "" });
  if (id === "new")
    return (
      <>
        <PageHeader><Title icon={<Bot />}>新建智能体</Title></PageHeader>
        <EmptyState icon={<Bot />} title="选择一个运行时来创建智能体" hint="当前没有在线的运行时。连接一台机器或云服务后即可创建。" action={<a href={href("/runtimes")} className="text-[13px] text-(--mz-brand) hover:underline">查看运行时</a>} />
      </>
    );
  if (!g) return <NotFound />;
  const issues = w.issues.filter((i) => i.assignee?.kind === "agent" && i.assignee.id === g.id);
  const save = () => dispatch({ type: "agent", id: g.id, patch: draft });
  return (
    <>
      <PageHeader><nav className="flex items-center gap-1.5 px-1 text-sm"><a href={href("/agents")} className="text-muted-foreground hover:text-foreground">智能体</a><span className="text-muted-foreground">/</span><span className="font-medium">{g.name}</span></nav></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-6 py-8">
          <div className="flex items-center gap-3">
            <AgentFace hue={g.hue} size={44} />
            <div>
              <h1 className="text-xl font-semibold">{g.name}</h1>
              <p className="text-[13px] text-muted-foreground"><Offline /> · {g.runtime}</p>
            </div>
          </div>
          <label className="mt-8 block text-xs text-muted-foreground" htmlFor="mz-agent-desc">简介</label>
          <input id="mz-agent-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} onBlur={save} className="mt-1.5 h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
          <label className="mt-5 block text-xs text-muted-foreground" htmlFor="mz-agent-inst">指令</label>
          <textarea id="mz-agent-inst" value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} onBlur={save} rows={4} className="mt-1.5 w-full resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
          <h2 className="mt-8 text-sm font-semibold">负责的任务 <span className="font-normal text-muted-foreground">{issues.length}</span></h2>
          <div className="mt-2 overflow-hidden rounded-xl border border-(--multica-edge)">
            {issues.length === 0 && <p className="p-4 text-[13px] text-muted-foreground">还没有任务</p>}
            {issues.map((i) => (
              <a key={i.id} href={href(`/issues/${i.id}`)} className="flex h-9 items-center gap-3 border-b border-(--multica-edge) px-3 text-[13px] last:border-b-0 hover:bg-(--multica-hover)">
                <StatusIcon status={i.status} /><span className="text-xs text-muted-foreground">{i.id}</span><span className="truncate">{i.title}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export function SquadsScreen() {
  const w = useWorkspace();
  return (
    <>
      <PageHeader actions={<HeaderButton label="新建小队"><Plus /></HeaderButton>}><Title icon={<Users />}>我的小队</Title></PageHeader>
      <DataTable
        rows={w.squads}
        rowKey={(s) => s.id}
        rowHref={() => href("/squads")}
        columns={[
          { label: "小队", width: "minmax(300px,3fr)", cell: (s) => <><Users className="size-4 text-muted-foreground" /><span className="font-medium">{s.name}</span><span className="truncate text-muted-foreground">{s.description}</span></> },
          { label: "队长", width: "100px", cell: (s) => <><ActorAvatar w={w} actor={{ kind: "agent", id: s.leadAgentId }} size={18} />{w.agents.find((g) => g.id === s.leadAgentId)?.name}</> },
          { label: "成员", width: "100px", cell: (s) => <span className="flex -space-x-1.5">{s.agentIds.map((a) => <ActorAvatar key={a} w={w} actor={{ kind: "agent", id: a }} size={18} />)}</span> },
          { label: "创建者", width: "100px", cell: (s) => <><ActorAvatar w={w} actor={{ kind: "member", id: s.creatorId }} size={18} />{w.members.find((m) => m.id === s.creatorId)?.name}</> },
        ]}
      />
    </>
  );
}

export function SkillsScreen() {
  const w = useWorkspace();
  return (
    <>
      <PageHeader actions={<HeaderButton label="添加 skill"><Plus /></HeaderButton>}><Title icon={<BookOpen />}>全部 skill</Title></PageHeader>
      <DataTable
        rows={w.skills}
        rowKey={(s) => s.id}
        rowHref={() => href("/skills")}
        columns={[
          { label: "名称", width: "minmax(300px,3fr)", cell: (s) => <><BookOpen className="size-4 text-muted-foreground" /><span className="font-medium">{s.name}</span><span className="truncate text-muted-foreground">{s.description}</span></> },
          { label: "被谁使用", width: "100px", cell: () => <span className="text-muted-foreground">— 未使用</span> },
          { label: "添加者", width: "100px", cell: (s) => <><ActorAvatar w={w} actor={{ kind: "member", id: s.addedBy }} size={18} />{w.members.find((m) => m.id === s.addedBy)?.name}</> },
          { label: "更新时间", width: "100px", cell: (s) => <span className="text-muted-foreground">{s.updated}</span> },
        ]}
      />
    </>
  );
}

const CLOUD: [string, string, string][] = [["Qoder 云端智能体", "Qoder 提供", "未连接"], ["Cursor 云端智能体", "Cursor 提供", "即将推出"], ["Claude 托管智能体", "Anthropic 提供", "即将推出"]];
const RT_COLS = "minmax(240px,1fr) 60px 90px 60px 150px";

export function RuntimesScreen() {
  const w = useWorkspace();
  const head = (label: string, n: number) => <div className="mt-1 flex h-9 items-center gap-2 rounded-lg bg-muted px-3 text-[13px] font-semibold">{label} <span className="font-normal text-muted-foreground">{n}</span></div>;
  return (
    <>
      <PageHeader actions={<HeaderButton label="连接运行时"><Plus /></HeaderButton>}><Title icon={<Server />}>全部运行时</Title></PageHeader>
      <div className="mz-scroll flex-1 overflow-auto px-2 py-2 md:px-4">
        <div className="min-w-[640px]">
          <div className="grid h-8 items-center gap-3 px-3 text-xs text-muted-foreground" style={{ gridTemplateColumns: RT_COLS }}><span>名称</span><span>CLI</span><span>智能体</span><span>负载</span><span>状态</span></div>
          {head("机器", w.runtimes.length)}
          {w.runtimes.map((r) => (
            <div key={r.id} className="grid h-9 items-center gap-3 rounded-lg px-3 text-[13px] hover:bg-(--multica-hover)" style={{ gridTemplateColumns: RT_COLS }}>
              <span className="flex min-w-0 items-center gap-2"><Server className="size-4 shrink-0 text-muted-foreground" /><span className="font-medium">{r.name}</span><span className="truncate text-muted-foreground">{r.detail}</span></span>
              <span className="text-muted-foreground">—</span>
              <span className="tabular-nums">{r.agents}</span>
              <span className="text-muted-foreground">—</span>
              <span className="text-muted-foreground"><Offline /> · 23 小时前</span>
            </div>
          ))}
          {head("云服务", 0)}
          {CLOUD.map(([name, by, state]) => (
            <div key={name} className="grid h-9 items-center gap-3 rounded-lg px-3 text-[13px] hover:bg-(--multica-hover)" style={{ gridTemplateColumns: RT_COLS }}>
              <span className="flex min-w-0 items-center gap-2"><Cpu className="size-4 shrink-0 text-muted-foreground" /><span className="font-medium">{name}</span><span className="truncate text-muted-foreground">{by}</span></span>
              <span className="text-muted-foreground">—</span><span className="text-muted-foreground">—</span><span className="text-muted-foreground">—</span>
              <span><span className={`rounded-md px-1.5 py-0.5 text-xs ${state === "未连接" ? "bg-(--warning)/15 text-(--mz-warning-text) dark:text-(--warning)" : "bg-muted text-muted-foreground"}`}>{state}</span></span>
            </div>
          ))}
          <div className="mt-6 flex items-center gap-4 rounded-xl border border-(--multica-edge) bg-card p-4">
            <div className="flex-1">
              <p className="text-sm font-semibold">运行时已准备好, 和智能体开始吧</p>
              <p className="mt-1 text-[13px] text-muted-foreground">让智能体帮你安排任务和协调其他智能体。</p>
            </div>
            <a href={href("/chat")} className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-foreground">开始对话</a>
          </div>
        </div>
      </div>
    </>
  );
}

export function MembersScreen() {
  const w = useWorkspace();
  return (
    <>
      <PageHeader actions={<HeaderButton label="邀请成员"><UserPlus /></HeaderButton>}><Title icon={<Users />}>成员</Title></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto px-2 py-2 md:px-4">
        {w.members.map((m) => (
          <div key={m.id} className="flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] hover:bg-(--multica-hover)">
            <MemberFace initials={m.initials} size={24} /><span className="font-medium">{m.name}</span><span className="text-muted-foreground">{m.email}</span>
            <span className="ml-auto rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{m.role}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function UsageScreen() {
  const w = useWorkspace();
  const max = Math.max(...w.agents.map((g) => g.runs));
  return (
    <>
      <PageHeader><Title icon={<BarChart3 />}>统计</Title></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto p-4 md:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {[["运行次数", w.agents.reduce((n, g) => n + g.runs, 0)], ["进行中的任务", w.issues.filter((i) => i.status === "in_progress").length], ["本周完成", w.issues.filter((i) => i.status === "done").length]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-(--multica-edge) bg-card p-4">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{v}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-8 text-sm font-semibold">按智能体</h2>
        <div className="mt-3 space-y-2">
          {w.agents.map((g) => (
            <div key={g.id} className="flex items-center gap-3 text-[13px]">
              <span className="flex w-24 items-center gap-2"><AgentFace hue={g.hue} size={16} />{g.name}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-(--mz-brand)" style={{ width: `${(g.runs / max) * 100}%` }} /></span>
              <span className="w-6 text-right tabular-nums">{g.runs}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
