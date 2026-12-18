// The settings section: nav panel and one tab at a time, generic tabs rendered from settings-data
import * as React from "react";
import { ChevronRight, Monitor, Moon, Search, Sun } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { MemberFace, StatusIcon } from "./icons";
import { STATUS_LABEL } from "./meta";
import { NavRow, PanelFrame, PanelSection } from "./panel-kit";
import { PageHeader } from "./page-kit";
import { NotFound } from "./pages-work";
import { CJK, DEFAULT_PREFS, LATIN, setPrefs, usePrefs, type Prefs } from "./prefs";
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
      <div className="divide-y divide-(--multica-edge) rounded-xl border border-(--multica-edge) bg-card">{children}</div>
    </section>
  );
}

function Line({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-stretch gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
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
        <SelectContent position="popper" align="end">{c.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    );
  if (c.kind === "input") return <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={c.placeholder} className="h-8 w-full rounded-lg border sm:w-56 border-input bg-transparent px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />;
  if (c.kind === "text") return <kbd className="rounded-md border border-(--multica-edge) bg-muted px-2 py-0.5 font-sans text-xs text-muted-foreground">{c.value}</kbd>;
  return <button type="button" className={cn("h-7 rounded-lg border border-input px-2.5 text-[13px] font-medium hover:bg-(--multica-hover)", c.danger && "border-transparent bg-destructive/10 text-destructive hover:bg-destructive/15")}>{c.label}</button>;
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
        <Line label="姓名"><input aria-label="姓名" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && dispatch({ type: "member", id: me.id, patch: { name: name.trim() } })} className="h-8 w-full rounded-lg border sm:w-56 border-input bg-transparent px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40" /></Line>
        <Line label="关于你" hint="每次运行时都会提供给你的智能体">
          <div className="w-full sm:w-56">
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

function Segment<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string, React.ComponentType<{ className?: string }>])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center rounded-lg bg-muted p-0.5">
      {options.map(([id, text, Icon]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs text-muted-foreground aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-(--shadow-soft)">
          <Icon className="size-3.5" />{text}
        </button>
      ))}
    </div>
  );
}

function Appearance() {
  const { mode, setMode } = useTheme();
  const p = usePrefs();
  const [theme, setTheme] = React.useState("默认");
  return (
    <>
      <Card title="颜色">
        <Line label="模式"><Segment label="模式" value={mode} onChange={setMode} options={[["light", "浅色", Sun], ["dark", "深色", Moon], ["system", "跟随系统", Monitor]] as const} /></Line>
        <Line label="主题" hint="全局的颜色, 边框, 阴影和圆角">
          <Select value={theme} onValueChange={setTheme}>
            <SelectTrigger size="sm" className="w-36 text-[13px]" aria-label="主题"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" align="end">{["默认", "高对比"].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
          </Select>
        </Line>
      </Card>
      <Card title="界面文字">
        <Line label="西文字体">
          <Select value={p.latin} onValueChange={(v) => setPrefs({ latin: v as Prefs["latin"] })}>
            <SelectTrigger size="sm" className="w-36 text-[13px]" aria-label="西文字体"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" align="end">{Object.entries(LATIN).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
          </Select>
        </Line>
        <Line label="中文字体" hint="汉字字形, 日文, 韩文跟着这里走">
          <Select value={p.cjk} onValueChange={(v) => setPrefs({ cjk: v as Prefs["cjk"] })}>
            <SelectTrigger size="sm" className="w-36 text-[13px]" aria-label="中文字体"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" align="end">{Object.entries(CJK).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
          </Select>
        </Line>
        <Line label="字号" hint="以 14px 为基准放大或缩小整个界面">
          <div className="flex w-56 items-center gap-2 text-xs text-muted-foreground">
            <span>A</span>
            <Slider aria-label="字号" min={12} max={16} step={1} value={[p.size]} onValueChange={([v]) => setPrefs({ size: v })} className="flex-1" />
            <span className="text-sm">A</span>
            <span className="w-14 text-right tabular-nums">{p.size} px{p.size === DEFAULT_PREFS.size ? " · 默认" : ""}</span>
          </div>
        </Line>
      </Card>
    </>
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
      <PageHeader actions={t.id === "appearance" && <button type="button" onClick={() => setPrefs(DEFAULT_PREFS)} className="h-7 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-(--multica-hover) hover:text-foreground">恢复默认</button>}>
        <span className="inline-flex items-center gap-2 px-2 text-sm font-medium"><t.icon className="size-4" />{t.label}</span>
        {t.group === "个人" && <span className="ml-1 hidden rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground sm:inline">{t.id === "appearance" ? "仅本设备" : "账号 · 所有设备同步"}</span>}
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
