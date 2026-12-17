// The 聊天, 自动化 and 知识库 sections
import * as React from "react";
import { ArrowUp, Bug, Clock, FileText, Folder, GitPullRequest, Lock, MessageSquare, Newspaper, Plus, SlidersHorizontal, Zap } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { ActorAvatar, AgentFace } from "./icons";
import { actorName, ago } from "./meta";
import { NavRow, PanelFrame, PanelIconButton, PanelSection } from "./panel-kit";
import { DataTable, EmptyState, HeaderButton, PageHeader } from "./page-kit";
import { NotFound } from "./pages-work";
import { go, href, type Loc } from "./route";
import { dispatch, newId, useWorkspace } from "./store";
import type { Autopilot } from "./types";

export function ChatPanel({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const open = loc.parts[1];
  return (
    <PanelFrame title="聊天" actions={<PanelIconButton label="新对话" href={href("/chat")}><Plus /></PanelIconButton>}>
      <div className="flex flex-col gap-px">
        {w.chats.map((c) => {
          const g = w.agents.find((x) => x.id === c.agentId)!;
          const last = c.messages[c.messages.length - 1];
          return (
            <a key={c.id} href={href(`/chat/${c.id}`)} aria-current={open === c.id ? "page" : undefined} className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-(--multica-hover) aria-[current=page]:bg-(--multica-selected)">
              <AgentFace hue={g.hue} size={28} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2"><span className="flex-1 truncate text-[13px] font-medium">{c.title}</span><span className="text-[11px] text-muted-foreground">{ago(last.at, false)}</span></span>
                <span className="block truncate text-xs text-muted-foreground">{g.name} · {last.text}</span>
              </span>
            </a>
          );
        })}
      </div>
    </PanelFrame>
  );
}

function Composer({ placeholder, onSend }: { placeholder: string; onSend: (text: string) => void }) {
  const [text, setText] = React.useState("");
  const send = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-4">
      <div className="rounded-xl border border-(--multica-edge) bg-card focus-within:border-ring">
        <textarea aria-label="消息" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())} placeholder={placeholder} className="field-sizing-content max-h-40 min-h-12 w-full resize-none bg-transparent px-3 pt-3 text-sm outline-none placeholder:text-muted-foreground" />
        <div className="flex justify-end px-2 pb-2">
          <button type="button" aria-label="发送" onClick={send} disabled={!text.trim()} className="inline-flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"><ArrowUp className="size-4" /></button>
        </div>
      </div>
    </div>
  );
}

export function ChatScreen({ id }: { id?: string }) {
  const w = useWorkspace();
  const chat = id ? w.chats.find((c) => c.id === id) : null;
  const [agentId, setAgentId] = React.useState("fixture");
  if (id && !chat) return <NotFound />;
  if (!chat) {
    const g = w.agents.find((x) => x.id === agentId)!;
    return (
      <>
        <PageHeader><span className="px-2 text-sm font-semibold">新对话</span></PageHeader>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4">
          <MessageSquare className="size-10 text-(--multica-faint)" strokeWidth={1.5} />
          <p className="text-sm text-muted-foreground">选择一个对话, 或开始新的对话</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {w.agents.map((a) => (
              <button key={a.id} type="button" aria-pressed={a.id === agentId} onClick={() => setAgentId(a.id)} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-(--multica-edge) px-2.5 text-xs aria-pressed:border-foreground/30 aria-pressed:bg-(--multica-selected)">
                <AgentFace hue={a.hue} size={16} />{a.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{g.name} 离线——你的消息会在它上线后发送</p>
        </div>
        <Composer placeholder={`给 ${g.name} 发消息...`} onSend={(text) => { const chatId = newId("c"); dispatch({ type: "newChat", agentId, text, chatId }); go(`/chat/${chatId}`); }} />
      </>
    );
  }
  const g = w.agents.find((x) => x.id === chat.agentId)!;
  return (
    <>
      <PageHeader><span className="flex items-center gap-2 px-2 text-sm font-semibold"><AgentFace hue={g.hue} size={18} />{chat.title}</span></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto">
        <ul className="mx-auto max-w-[720px] space-y-5 px-4 py-6">
          {chat.messages.map((m, n) => (
            <li key={n} className="flex gap-3">
              <ActorAvatar w={w} actor={m.from} size={24} />
              <div className="min-w-0">
                <p className="text-[13px]"><span className="font-medium">{actorName(w, m.from)}</span> <span className="text-xs text-muted-foreground">{ago(m.at)}</span></p>
                <p className="mt-1 text-sm leading-6">{m.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Composer placeholder={`给 ${g.name} 发消息...`} onSend={(text) => dispatch({ type: "chat", id: chat.id, text })} />
    </>
  );
}

const TEMPLATES: [string, typeof Newspaper][] = [["每日新闻摘要", Newspaper], ["PR review 提醒", GitPullRequest], ["Bug 分诊", Bug]];

export function AutomationPanel({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const open = loc.parts[1];
  return (
    <PanelFrame title="自动化" actions={<PanelIconButton label="新建自动化" href={href("/autopilots")}><Plus /></PanelIconButton>}>
      <div className="flex flex-col gap-px">
        <NavRow href={href("/autopilots")} icon={<Zap />} meta={w.autopilots.length} active={!open && loc.query.get("tab") !== "wake"}>全部自动化</NavRow>
        <NavRow href={href("/autopilots", "tab=wake")} icon={<Clock />} meta={2} active={loc.query.get("tab") === "wake"}>任务唤醒</NavRow>
      </div>
      <PanelSection title="自动化">
        {w.autopilots.map((p) => (
          <a key={p.id} href={href(`/autopilots/${p.id}`)} aria-current={open === p.id ? "page" : undefined} className="flex items-start gap-2.5 rounded-lg px-3 py-1.5 hover:bg-(--multica-hover) aria-[current=page]:bg-(--multica-selected)">
            <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0"><span className="block truncate text-[13px]">{p.name}</span><span className={`block text-[11px] ${p.lastOk === false ? "text-destructive" : "text-muted-foreground"}`}>{p.lastOk === false ? "失败" : "时间表"}</span></span>
          </a>
        ))}
      </PanelSection>
      <PanelSection title="从模板开始">
        {TEMPLATES.map(([t, Icon]) => <NavRow key={t} href={href("/autopilots")} icon={<Icon />}>{t}</NavRow>)}
      </PanelSection>
    </PanelFrame>
  );
}

export function AutopilotsScreen() {
  const w = useWorkspace();
  return (
    <>
      <PageHeader actions={<><HeaderButton label="显示设置"><SlidersHorizontal /></HeaderButton><HeaderButton label="新建自动化"><Plus /></HeaderButton></>}>
        <span className="inline-flex items-center gap-2 px-2 text-sm font-medium"><Zap className="size-4" />全部自动化</span>
      </PageHeader>
      <DataTable<Autopilot>
        rows={w.autopilots}
        rowKey={(p) => p.id}
        rowHref={(p) => href(`/autopilots/${p.id}`)}
        columns={[
          { label: "名称", width: "minmax(220px,2fr)", cell: (p) => <span className="font-medium">{p.name}</span> },
          { label: "执行者", width: "110px", cell: (p) => <><ActorAvatar w={w} actor={{ kind: "agent", id: p.agentId }} size={18} />{w.agents.find((g) => g.id === p.agentId)?.name}</> },
          { label: "触发器", width: "100px", cell: (p) => <span className="text-muted-foreground"><Clock className="mr-1 inline size-3.5" />{p.trigger}</span> },
          { label: "上次运行", width: "120px", cell: (p) => <span className="inline-flex items-center gap-1.5 text-muted-foreground">{p.lastOk !== null && <span className={`size-1.5 rounded-full ${p.lastOk ? "bg-(--success)" : "bg-destructive"}`} />}{p.lastRun}</span> },
          { label: "下次运行", width: "130px", cell: (p) => <span className="text-muted-foreground">{p.enabled ? p.nextRun : "已暂停"}</span> },
        ]}
      />
    </>
  );
}

export function AutopilotScreen({ id }: { id: string }) {
  const w = useWorkspace();
  const p = w.autopilots.find((x) => x.id === id);
  if (!p) return <NotFound />;
  const g = w.agents.find((x) => x.id === p.agentId)!;
  return (
    <>
      <PageHeader><nav className="flex items-center gap-1.5 px-1 text-sm"><a href={href("/autopilots")} className="text-muted-foreground hover:text-foreground">自动化</a><span className="text-muted-foreground">/</span><span className="font-medium">{p.name}</span></nav></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-6 py-8">
          <div className="flex items-center gap-3">
            <h1 className="flex-1 text-xl font-semibold">{p.name}</h1>
            <label className="flex items-center gap-2 text-[13px] text-muted-foreground"><Switch checked={p.enabled} onCheckedChange={(v) => dispatch({ type: "autopilot", id: p.id, enabled: v })} aria-label="启用" />{p.enabled ? "已启用" : "已暂停"}</label>
          </div>
          <dl className="mt-6 grid grid-cols-[88px_1fr] gap-y-3 text-[13px]">
            <dt className="text-muted-foreground">执行者</dt><dd className="flex items-center gap-2"><AgentFace hue={g.hue} size={18} />{g.name}</dd>
            <dt className="text-muted-foreground">触发器</dt><dd>{p.trigger}</dd>
            <dt className="text-muted-foreground">上次运行</dt><dd className={p.lastOk === false ? "text-destructive" : ""}>{p.lastRun}{p.lastOk === false && " · 失败"}</dd>
            <dt className="text-muted-foreground">下次运行</dt><dd>{p.enabled ? p.nextRun : "已暂停"}</dd>
          </dl>
          <h2 className="mt-8 text-sm font-semibold">指令</h2>
          <p className="mt-2 rounded-xl border border-(--multica-edge) bg-card p-4 text-sm leading-6">{p.prompt}</p>
        </div>
      </div>
    </>
  );
}

export function DocsPanel({ loc }: { loc: Loc }) {
  const w = useWorkspace();
  const open = loc.parts[1];
  return (
    <PanelFrame title="知识库" actions={<PanelIconButton label="显示设置"><SlidersHorizontal /></PanelIconButton>}>
      <PanelSection title="工作区" first actions={<PanelIconButton label="新建文档"><Plus /></PanelIconButton>}>
        {w.docs.map((d) => <NavRow key={d.id} href={href(`/docs/${d.id}`)} icon={d.folder ? <Folder /> : <FileText />} active={open === d.id}>{d.title}</NavRow>)}
      </PanelSection>
      <PanelSection title={<span className="inline-flex items-center gap-1"><Lock className="size-3" />仅自己</span>} actions={<PanelIconButton label="新建私人文档"><Plus /></PanelIconButton>}>
        <p className="px-3 text-xs text-muted-foreground">仅自己可见的私密文档</p>
      </PanelSection>
    </PanelFrame>
  );
}

export function DocsScreen({ id }: { id?: string }) {
  const w = useWorkspace();
  const doc = id ? w.docs.find((d) => d.id === id) : null;
  if (id && !doc) return <NotFound />;
  return (
    <>
      <PageHeader><span className="px-2 text-sm font-medium">{doc ? doc.title : "知识库"}</span></PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-6 py-8">
          {doc ? (
            doc.folder ? <EmptyState icon={<Folder />} title="这个文件夹还是空的" /> : (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">{doc.title}</h1>
                <p className="mt-4 text-[15px] leading-7">{doc.body}</p>
              </>
            )
          ) : (
            w.docs.map((d) => (
              <a key={d.id} href={href(`/docs/${d.id}`)} className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-(--multica-hover)">
                {d.folder ? <Folder className="size-4 text-muted-foreground" /> : <FileText className="size-4 text-muted-foreground" />}{d.title}
              </a>
            ))
          )}
        </div>
      </div>
    </>
  );
}
