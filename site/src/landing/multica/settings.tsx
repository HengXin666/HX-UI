// The settings section: nav panel and one tab at a time, generic tabs rendered from settings-data
import * as React from "react";
import { ChevronRight, Monitor, Moon, Search, Sun } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { MemberFace, StatusIcon } from "./icons";
import { STATUS_LABEL } from "./meta";
import { NavRow, PanelFrame, PanelSection } from "./panel-kit";
import { PageHeader } from "./page-kit";
import { NotFound } from "./pages-work";
import { href } from "./route";
import { dispatch, useWorkspace } from "./store";
import { TABS, type Control } from "./settings-data";
import { STATUSES } from "./types";

export function SettingsPanel({ tab }: { tab: string }) {
  const [q, setQ] = React.useState("");
  const groups = [...new Set(TABS.map((t) => t.group))];
  const shown = TABS.filter((t) => t.label.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <PanelFrame title="设置">
      <label className="mx-1 mb-2 flex h-8 items-center gap-2 rounded-lg border border-input px-2 text-muted-foreground">
        <Search className="size-3.5" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索设置" aria-label="搜索设置" className="w-full bg-transparent text-[13px] text-foreground outline-none" />
      </label>
      {groups.map((g, n) => {
        const items = shown.filter((t) => t.group === g);
        if (!items.length) return null;
        return (
          <PanelSection key={g} title={g} first={n === 0} collapsible={false}>
            {items.map((t) => <NavRow key={t.id} href={href(`/settings/${t.id}`)} icon={<t.icon />} active={tab === t.id}>{t.label}</NavRow>)}
          </PanelSection>
        );
      })}
    </PanelFrame>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      <div className="divide-y divide-(--mz-surface-border) rounded-xl border border-(--mz-surface-border) bg-card">{children}</div>
    </section>
  );
}

function Line({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function ControlView({ c }: { c: Control }) {
  const [on, setOn] = React.useState(c.kind === "switch" && c.on);
  const [value, setValue] = React.useState(c.kind === "select" || c.kind === "input" ? c.value : "");
  if (c.kind === "switch") return <Switch checked={on} onCheckedChange={setOn} />;
  if (c.kind === "select")
    return (
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger size="sm" className="w-44 text-[13px]"><SelectValue /></SelectTrigger>
        <SelectContent>{c.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    );
  if (c.kind === "input") return <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={c.placeholder} className="h-8 w-56 rounded-lg border border-input bg-transparent px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />;
  if (c.kind === "text") return <kbd className="rounded-md border border-(--mz-surface-border) bg-muted px-2 py-0.5 font-sans text-xs text-muted-foreground">{c.value}</kbd>;
  return <button type="button" className={cn("h-7 rounded-lg border border-input px-2.5 text-[13px] font-medium hover:bg-(--mz-hover)", c.danger && "border-transparent bg-destructive/10 text-destructive hover:bg-destructive/15")}>{c.label}</button>;
}

function Profile() {
  const w = useWorkspace();
  const me = w.members.find((m) => m.id === w.me)!;
  const [name, setName] = React.useState(me.name);
  const [about, setAbout] = React.useState("");
  return (
    <>
      <Card title="个人信息">
        <Line label="头像" hint="点击上传头像"><MemberFace initials={me.initials} size={40} /></Line>
        <Line label="姓名"><input aria-label="姓名" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && dispatch({ type: "member", id: me.id, patch: { name: name.trim() } })} className="h-8 w-56 rounded-lg border border-input bg-transparent px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40" /></Line>
        <Line label="关于你" hint="每次运行时都会提供给你的智能体">
          <div className="w-56">
            <textarea aria-label="关于你" value={about} maxLength={2000} onChange={(e) => setAbout(e.target.value)} placeholder="例如: 后端工程师 (Go + Postgres), 喜欢简短的 PR" className="h-16 w-full resize-none rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
            <p className="text-right text-[11px] text-muted-foreground tabular-nums">{about.length}/2000</p>
          </div>
        </Line>
      </Card>
      <Card title="Git 身份">
        <Line label="GitHub" hint="关联后智能体提交代码时使用你的用户名和隐私邮箱"><ControlView c={{ kind: "button", label: "关联 GitHub" }} /></Line>
        <Line label="手动配置提交署名" hint="使用 GitLab, 自建 Git 或不想授权 GitHub 时填写"><button type="button" className="inline-flex items-center gap-1 text-[13px] font-medium">填写<ChevronRight className="size-3.5" /></button></Line>
      </Card>
      <Card title="危险操作">
        <Line label="删除账号" hint="永久删除你的账号和个人数据"><ControlView c={{ kind: "button", label: "删除账号", danger: true }} /></Line>
      </Card>
    </>
  );
}

function Appearance() {
  const { mode, setMode } = useTheme();
  const opts = [["light", "浅色", Sun], ["dark", "深色", Moon], ["system", "跟随系统", Monitor]] as const;
  return (
    <Card title="主题">
      <div className="grid gap-3 p-4 sm:grid-cols-3" role="radiogroup" aria-label="主题">
        {opts.map(([id, label, Icon]) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id)} className="rounded-xl border border-(--mz-surface-border) p-2 text-left transition-colors aria-checked:border-(--mz-brand) aria-checked:ring-2 aria-checked:ring-(--mz-brand)/25">
            <span className={cn("block h-20 rounded-lg border border-(--mz-surface-border)", id === "light" && "bg-[oklch(0.988_0_0)]", id === "dark" && "bg-[oklch(0.175_0.005_285.8)]", id === "system" && "bg-[linear-gradient(90deg,oklch(0.988_0_0)_50%,oklch(0.175_0.005_285.8)_50%)]")} />
            <span className="mt-2 flex items-center gap-1.5 text-[13px] font-medium"><Icon className="size-3.5" />{label}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function Members() {
  const w = useWorkspace();
  return (
    <Card title={`成员 ${w.members.length}`}>
      {w.members.map((m) => (
        <Line key={m.id} label={m.name} hint={m.email}><span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{m.role}</span></Line>
      ))}
    </Card>
  );
}

function Workflows() {
  return (
    <Card title="默认工作流">
      {STATUSES.map((s) => (
        <div key={s} className="flex items-center gap-2.5 px-4 py-2.5 text-[13px]"><StatusIcon status={s} />{STATUS_LABEL[s]}</div>
      ))}
    </Card>
  );
}

function Labels() {
  const w = useWorkspace();
  return (
    <Card title="标签">
      {w.labels.map((l) => (
        <div key={l.id} className="flex items-center gap-2.5 px-4 py-2.5 text-[13px]">
          <span className="size-2.5 rounded-full" style={{ background: l.color }} />{l.name}
          <span className="ml-auto text-xs text-muted-foreground">{w.issues.filter((i) => i.labelIds.includes(l.id)).length} 个任务</span>
        </div>
      ))}
    </Card>
  );
}

const SPECIAL: Record<string, () => React.ReactElement> = { profile: Profile, appearance: Appearance, members: Members, workflows: Workflows, labels: Labels };

export function SettingsScreen({ tab }: { tab: string }) {
  const t = TABS.find((x) => x.id === tab);
  if (!t) return <NotFound />;
  const Special = SPECIAL[t.id];
  return (
    <>
      <PageHeader>
        <span className="inline-flex items-center gap-2 px-2 text-sm font-medium"><t.icon className="size-4" />{t.label}</span>
        {t.group === "个人" && <span className="ml-1 hidden rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground sm:inline">账号 · 所有设备同步</span>}
      </PageHeader>
      <div className="mz-scroll flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[680px] px-6 py-8">
          {Special ? <Special /> : t.sections.map((s) => (
            <Card key={s.title} title={s.title}>
              {s.rows.map((r) => <Line key={r.label} label={r.label} hint={r.hint}><ControlView c={r.control} /></Line>)}
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
