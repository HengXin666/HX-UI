// App frame of the landing page: icon rail, page frame, side panel slot and the bottom bar
import * as React from "react";
import { ClipboardCheck, CircleHelp, FileText, History, ListTodo, MessageSquare, Monitor, Moon, Search, Settings, SquarePen, Sun, Users, X, Zap } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { MemberFace, SparkMark } from "./icons";
import { href } from "./route";
import { useWorkspace } from "./store";

export type Section = "work" | "docs" | "team" | "chat" | "automation" | "settings";

export interface ShellApi {
  panel: boolean;
  setPanel: (open: boolean) => void;
  openCreate: (defaults?: CreateDefaults) => void;
  openPalette: () => void;
}

export interface CreateDefaults {
  status?: import("./types").StatusId;
  projectId?: string | null;
  parentId?: string | null;
}

export const ShellCtx = React.createContext<ShellApi | null>(null);
export const useShell = () => React.useContext(ShellCtx)!;

const NAV: { id: Section; label: string; path: string; Icon: typeof ListTodo }[] = [
  { id: "work", label: "工作", path: "/issues", Icon: ClipboardCheck },
  { id: "docs", label: "知识库", path: "/docs", Icon: FileText },
  { id: "team", label: "团队", path: "/agents", Icon: Users },
  { id: "chat", label: "聊天", path: "/chat", Icon: MessageSquare },
  { id: "automation", label: "自动化", path: "/autopilots", Icon: Zap },
];

function Tip({ label, children, side = "right" }: { label: string; children: React.ReactElement; side?: "right" | "top" | "bottom" }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} sideOffset={6} className="rounded-md bg-(--mz-tooltip) px-2 py-1 text-xs text-white [&>span]:hidden">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

const railBtn =
  "relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground";

export function ThemeMenuItems() {
  const { mode, setMode } = useTheme();
  return (
    <DropdownMenuRadioGroup value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
      <DropdownMenuRadioItem value="light"><Sun />浅色</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="dark"><Moon />深色</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="system"><Monitor />跟随系统</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  );
}

export function Rail({ section, onNavigate }: { section: Section; onNavigate?: () => void }) {
  const w = useWorkspace();
  const shell = useShell();
  const me = w.members.find((x) => x.id === w.me)!;
  return (
    <nav aria-label="应用导航" className="mz-noscroll flex h-full w-14 shrink-0 flex-col items-center overflow-y-auto overflow-x-hidden pt-[15px] pb-2.5">
      <Tip label={w.name}>
        <a href={href("/issues")} onClick={onNavigate} aria-label="切换工作区" className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-lg border border-(--mz-surface-border) bg-(--mz-raised) text-sm font-semibold shadow-(--mz-surface-shadow)">
          {w.name.slice(0, 1)}
        </a>
      </Tip>
      <div className="my-2 flex flex-col items-center gap-1">
        <Tip label="新建任务">
          <button type="button" aria-label="新建任务" className={railBtn} onClick={() => shell.openCreate()}>
            <SquarePen className="size-[18px]" />
          </button>
        </Tip>
        <Tip label="搜索...">
          <button type="button" aria-label="搜索..." className={railBtn} onClick={shell.openPalette}>
            <Search className="size-[18px]" />
          </button>
        </Tip>
      </div>
      <ul className="flex flex-col items-center gap-0.5">
        {NAV.map(({ id, label, path, Icon }) => (
          <li key={id}>
            <a
              href={href(path)}
              onClick={onNavigate}
              aria-current={section === id ? "page" : undefined}
              className="group flex size-12 flex-col items-center justify-center gap-1 rounded-xl text-muted-foreground transition-colors outline-none hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-(--mz-rail-active) aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground"
            >
              <Icon className="size-5" strokeWidth={1.75} />
              <span className="max-w-full truncate px-0.5 text-[11px] leading-[14px]">{label}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col items-center gap-1 pt-2">
        <Tip label="帮助">
          <a href={href("/docs/playbook")} onClick={onNavigate} aria-label="帮助" className={railBtn}>
            <CircleHelp className="size-[18px]" />
          </a>
        </Tip>
        <Tip label="设置">
          <a href={href("/settings/profile")} onClick={onNavigate} aria-label="设置" aria-current={section === "settings" ? "page" : undefined} className={railBtn}>
            <Settings className="size-[18px]" />
          </a>
        </Tip>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="账号" className={cn(railBtn, "rounded-full")}>
              <MemberFace initials={me.initials} size={24} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="text-sm font-medium">{me.name}</div>
              <div className="text-xs text-muted-foreground">{me.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">主题</DropdownMenuLabel>
            <ThemeMenuItems />
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><a href={href("/settings/profile")}><Settings />设置</a></DropdownMenuItem>
            <DropdownMenuItem asChild><a href="#/"><X />退出演示</a></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}

export function BottomBar() {
  return (
    <footer className="hidden h-8 shrink-0 items-center justify-end gap-1 pr-4 text-[13px] text-muted-foreground md:flex">
      <a href={href("/chat")} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-sidebar-accent/70 hover:text-foreground">
        <SparkMark className="size-3.5" />问 Multica
      </a>
      <Tip label="最近访问" side="top">
        <a href={href("/inbox")} aria-label="最近访问" className="inline-flex size-6 items-center justify-center rounded-md hover:bg-sidebar-accent/70 hover:text-foreground">
          <History className="size-3.5" />
        </a>
      </Tip>
    </footer>
  );
}

/** Chat launcher pinned bottom-right below md */
export function ChatLauncher() {
  return (
    <a href={href("/chat")} aria-label="聊天" className="fixed right-2 bottom-2 z-30 inline-flex size-10 items-center justify-center rounded-full border border-(--mz-surface-border) bg-(--mz-raised) shadow-(--mz-menu-shadow) md:hidden">
      <MessageSquare className="size-[18px]" />
    </a>
  );
}
