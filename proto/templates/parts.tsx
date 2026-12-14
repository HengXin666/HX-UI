import * as React from "react";
import { Bell, BookOpen, Bot, ChevronsUpDown, LayoutDashboard, MessageSquare, Plus, Search, Settings, Ticket, Workflow } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function Logo({ suffix, className }: { suffix?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[var(--s-2)] text-[15px] font-semibold tracking-[-0.02em]", className)}>
      <span aria-hidden className="grid size-6 place-items-center rounded-[7px] bg-foreground text-background">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor"><path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4Z" /></svg>
      </span>
      北辰
      {suffix && <span className="font-normal text-muted-foreground">{suffix}</span>}
    </span>
  );
}

/* Brand marks: HX-UI ships no third-party logos */
export const GithubMark = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="size-4"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" /></svg>
);
export const GoogleMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden className="size-4"><path fill="#4285F4" d="M15.68 8.18c0-.57-.05-1.11-.15-1.64H8v3.1h4.3a3.7 3.7 0 0 1-1.6 2.42v2h2.6c1.52-1.4 2.38-3.45 2.38-5.88Z" /><path fill="#34A853" d="M8 16c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.14-2.52H.9v2.06A8 8 0 0 0 8 16Z" /><path fill="#FBBC05" d="M3.56 9.54a4.8 4.8 0 0 1 0-3.08V4.4H.9a8 8 0 0 0 0 7.2l2.66-2.06Z" /><path fill="#EA4335" d="M8 3.18c1.22 0 2.3.42 3.16 1.24l2.3-2.3A8 8 0 0 0 .9 4.4l2.66 2.06A4.77 4.77 0 0 1 8 3.18Z" /></svg>
);
export const WechatMark = () => (
  <svg viewBox="0 0 16 16" fill="#07C160" aria-hidden className="size-4"><path d="M6 2C2.96 2 .5 4.05.5 6.58c0 1.43.78 2.7 2 3.54l-.5 1.53 1.82-.94c.67.2 1.4.32 2.18.32h.27a3.97 3.97 0 0 1-.14-1.03c0-2.4 2.34-4.34 5.22-4.34h.26C11.04 3.6 8.74 2 6 2Zm-2 2.4a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Zm4 0a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Zm3.35 2.35c-2.47 0-4.47 1.63-4.47 3.64s2 3.64 4.47 3.64c.56 0 1.1-.08 1.6-.24l1.44.76-.38-1.25c.98-.67 1.6-1.71 1.6-2.9 0-2.02-2-3.65-4.26-3.65Zm-1.6 1.9a.58.58 0 1 1 0 1.17.58.58 0 0 1 0-1.17Zm3.06 0a.58.58 0 1 1 0 1.17.58.58 0 0 1 0-1.17Z" /></svg>
);

const NAV = [
  { id: "console", label: "概览", icon: LayoutDashboard },
  { id: "list", label: "工单", icon: Ticket, badge: "12" },
  { id: "chat", label: "助手", icon: MessageSquare },
  { id: "kb", label: "知识库", icon: BookOpen },
  { id: "flows", label: "自动化", icon: Workflow },
  { id: "agents", label: "代理", icon: Bot },
];
const TEAMS = [
  { label: "客户成功", color: "var(--chart-2)" },
  { label: "售前咨询", color: "var(--chart-3)" },
  { label: "技术支持", color: "var(--chart-4)" },
];

function AppSidebar({ active }: { active: string }) {
  return (
    <Sidebar>
      <SidebarHeader className="h-[var(--top-h)] justify-center px-[var(--s-3)] py-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-10! gap-[var(--s-2)] px-[var(--s-2)]">
              <span className="grid size-6 shrink-0 place-items-center rounded-[7px] bg-foreground text-[11px] font-semibold text-background">北</span>
              <span className="min-w-0 flex-1 truncate font-medium">北辰科技</span>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-0 px-[var(--s-1)]">
        <SidebarGroup>
          <SidebarMenu>
            {NAV.map((n) => (
              <SidebarMenuItem key={n.id}>
                <SidebarMenuButton asChild isActive={active === n.id}>
                  <a href={`#/${["console", "list", "chat"].includes(n.id) ? n.id : active}`}><n.icon />{n.label}</a>
                </SidebarMenuButton>
                {n.badge && <SidebarMenuBadge>{n.badge}</SidebarMenuBadge>}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>团队</SidebarGroupLabel>
          <SidebarMenu>
            {TEAMS.map((t) => (
              <SidebarMenuItem key={t.label}>
                <SidebarMenuButton><span aria-hidden className="mx-[5px] size-1.5 rounded-full" style={{ background: t.color }} />{t.label}</SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-[var(--s-3)] p-[var(--s-3)]">
        <div className="grid gap-[var(--s-2)] rounded-[12px] border bg-background/40 p-[var(--s-3)]">
          <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">本月额度</span><span className="tpl-num">68%</span></div>
          <Progress value={68} size="sm" aria-label="本月额度" />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={active === "settings"}>
              <a href="#/settings"><Settings />设置</a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-10! gap-[var(--s-2)] px-[var(--s-2)]">
              <Avatar className="size-6"><AvatarFallback className="text-[11px]">林</AvatarFallback></Avatar>
              <span className="min-w-0 flex-1 truncate">林知夏</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ active, crumbs, actions, children }: { active: string; crumbs: string[]; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <SidebarProvider contained className="h-[calc(100dvh-var(--bar-h))]">
      <AppSidebar active={active} />
      <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
        <header className="flex h-[var(--top-h)] shrink-0 items-center gap-[var(--s-3)] border-b px-[var(--gutter)] sm:px-[var(--s-8)]">
          <SidebarTrigger className="-ml-[var(--s-1)] size-8" />
          <Separator orientation="vertical" className="h-4!" />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              {crumbs.map((c, i) => (
                <React.Fragment key={c}>
                  {i > 0 && <BreadcrumbSeparator className="hidden sm:block" />}
                  <BreadcrumbItem className={cn(i < crumbs.length - 1 && "hidden sm:inline-flex")}>
                    {i === crumbs.length - 1 ? <BreadcrumbPage className="truncate">{c}</BreadcrumbPage> : <span>{c}</span>}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex items-center gap-[var(--s-2)]">
            <Input size="sm" leading={<Search />} trailing={<Kbd>⌘K</Kbd>} placeholder="搜索" aria-label="搜索" className="hidden w-[240px] lg:block" />
            <Button variant="ghost" size="icon-sm" aria-label="通知"><Bell /></Button>
            {actions}
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

/* Page heading inside the app shell: title, description, actions on the right */
export function PageHead({ title, desc, actions }: { title: string; desc?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[var(--s-4)] lg:flex-row lg:items-end lg:justify-between">
      <div className="grid gap-[var(--s-1)]">
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">{title}</h1>
        {desc && <p className="text-sm text-muted-foreground">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-[var(--s-2)]">{actions}</div>}
    </div>
  );
}

export function useMedia(q: string) {
  const [m, setM] = React.useState(() => window.matchMedia(q).matches);
  React.useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

export const appBody = "mx-auto w-full max-w-[var(--w-page)] px-[var(--gutter)] py-[var(--s-8)] sm:px-[var(--s-8)]";
export { Plus };
