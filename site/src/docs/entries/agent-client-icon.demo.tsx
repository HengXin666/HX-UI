import * as React from "react";
import { MessageSquarePlus, Search } from "lucide-react";
import { AGENT_CLIENTS, AgentClientIcon, AgentModelPicker, type AgentClientId, type AgentClientLike, type AgentClientOption, type AgentModelSelection } from "@/agent";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider } from "@/components/ui/sidebar";
import type { DemoProps } from "../types";

type Tone = "mono" | "brand";

/** 用户自己配的 ACP 实例, 命令认不出品牌 */
const CUSTOM: AgentClientLike = { id: "acp-local", name: "自建 ACP", cmd: "./bin/review-agent", args: ["--stdio"] };

const IDS = Object.keys(AGENT_CLIENTS) as AgentClientId[];

function BrandStrip({ tone, caption }: { tone: Tone; caption: string }) {
  return (
    <figure className="rounded-xl border bg-background p-3">
      <figcaption className="mb-2 text-xs text-muted-foreground">{caption}</figcaption>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
        {[...IDS.map((id) => ({ key: id, client: id as AgentClientId | AgentClientLike, name: AGENT_CLIENTS[id].name })), { key: "custom", client: CUSTOM, name: "自建 ACP" }].map((b) => (
          <li key={b.key} className="flex min-w-0 flex-col items-center gap-1.5">
            <AgentClientIcon client={b.client} tone={tone} className="size-6" />
            <span className="text-center text-[11px] leading-tight text-muted-foreground">{b.name}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

const SESSIONS = [
  { client: "claude", title: "重构 useUser 的加载状态", at: "2 分钟" },
  { client: { name: "Codex", cmd: "npx", args: ["-y", "@agentclientprotocol/codex-acp"] }, title: "给订单导出加 CSV 分页", at: "18 分钟" },
  { client: { cmd: "gemini", args: ["--experimental-acp"] }, title: "梳理支付回调的重试逻辑", at: "1 小时" },
  { client: { cmd: "npx", args: ["@openma/deepseek-harness-acp"] }, title: "解释 SQL 慢查询的执行计划", at: "昨天" },
  { client: CUSTOM, title: "按团队规范审查 PR #212", at: "昨天" },
] satisfies { client: AgentClientId | AgentClientLike; title: string; at: string }[];

const models = (id: string, ...names: string[]) => names.map((n) => ({ id: `${id}-${n}`, name: n }));

function pickerClients(tone: Tone): AgentClientOption[] {
  const icon = (c: AgentClientId) => <AgentClientIcon client={c} tone={tone} />;
  return [
    { id: "claude", name: "Claude Code", icon: icon("claude"), description: "终端里的编码 Agent", models: models("claude", "claude-opus-4-5", "claude-sonnet-4-5") },
    { id: "codex", name: "Codex", icon: icon("codex"), description: "本地 CLI", models: models("codex", "gpt-5-codex", "gpt-5-codex-mini") },
    { id: "gemini", name: "Gemini CLI", icon: icon("gemini"), models: models("gemini", "gemini-2.5-pro", "gemini-2.5-flash") },
    { id: "qwen", name: "Qwen Code", icon: icon("qwen"), unavailable: "未安装", models: models("qwen", "qwen3-coder-plus") },
  ];
}

/** 品牌一览 (两种 tone; 亮暗跟随文档站主题) + 在模型菜单, 会话列表, 会话标题里的用法 */
export default function AgentClientIconDemo({ values }: DemoProps) {
  const tone = values.tone as Tone;
  const clients = React.useMemo(() => pickerClients(tone), [tone]);
  const [model, setModel] = React.useState<AgentModelSelection>({ client: "claude", model: "claude-claude-sonnet-4-5" });
  const [active, setActive] = React.useState(0);
  const current = SESSIONS[active];
  return (
    <div className="grid w-full max-w-3xl gap-4 p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <BrandStrip tone="brand" caption="品牌色" />
        <BrandStrip tone="mono" caption="跟随文字色" />
      </div>
      <div className="grid gap-4 md:grid-cols-[15rem_1fr]">
        <SidebarProvider className="min-h-0 w-auto">
          <div className="w-full rounded-xl border bg-sidebar p-2 text-sidebar-foreground">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>
                  <MessageSquarePlus />
                  <span>新会话</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton>
                  <Search />
                  <span>搜索会话</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <li aria-hidden className="mx-2 my-1 border-t" />
              {SESSIONS.map((s, i) => (
                <SidebarMenuItem key={s.title}>
                  <SidebarMenuButton isActive={i === active} onClick={() => setActive(i)}>
                    <AgentClientIcon client={s.client} tone={tone} aria-hidden />
                    <span className="truncate">{s.title}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">{s.at}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </div>
        </SidebarProvider>
        <div className="flex min-w-0 flex-col rounded-xl border bg-background">
          <header className="flex items-center gap-2 border-b px-4 py-3">
            <AgentClientIcon client={current.client} tone={tone} className="size-4" />
            <h3 className="truncate text-sm font-medium">{current.title}</h3>
          </header>
          <div className="flex flex-1 flex-col justify-end gap-3 p-4">
            <p className="text-sm text-muted-foreground">换个客户端或模型继续这个会话</p>
            <div className="flex justify-end">
              <AgentModelPicker clients={clients} value={model} onValueChange={setModel} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
