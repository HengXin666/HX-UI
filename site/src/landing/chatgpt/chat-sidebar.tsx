"use client";
// ChatGPT sidebar: logo and collapse, primary rows, projects, history with the row menu, profile and upgrade
import * as React from "react";
import { toast } from "sonner";
import { Archive, BookOpen, FolderInput, FolderPlus, Folder, HelpCircle, Images, Keyboard, LayoutGrid, LogOut, MoreHorizontal, PanelLeft, Pencil, Search, Settings, Share, Sparkles, SquarePen, Trash2, UserRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PROJECTS, type Chat } from "./data";
import { OpenAILogo } from "./logo";

export type DialogKind = "settings" | "share" | "search" | "keys" | "upgrade" | "login" | "voice";

export interface ChatSidebarProps {
  chats: Chat[];
  activeId: string | null;
  onOpen: (id: string | null) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, project: string) => void;
  onDialog: (d: DialogKind) => void;
}

function HistoryRow({ chat, active, onOpen, onRename, onDelete, onMove, onShare }: { chat: Chat; active: boolean; onOpen: () => void; onRename: (t: string) => void; onDelete: () => void; onMove: (p: string) => void; onShare: () => void }) {
  const [renaming, setRenaming] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [draft, setDraft] = React.useState(chat.title);
  const commit = () => {
    setRenaming(false);
    if (draft.trim() && draft.trim() !== chat.title) onRename(draft.trim());
  };
  return (
    <SidebarMenuItem>
      {renaming ? (
        <Input
          autoFocus
          aria-label="重命名聊天"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") (setDraft(chat.title), setRenaming(false));
          }}
          className="h-9 rounded-[10px] bg-background px-2.5 text-sm"
        />
      ) : (
        <SidebarMenuButton size="md" isActive={active} onClick={onOpen} className="font-normal">
          <span>{chat.title}</span>
        </SidebarMenuButton>
      )}
      {!renaming && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuAction showOnHover aria-label="打开对话选项" className="top-2! right-1.5 size-5">
              <MoreHorizontal />
            </SidebarMenuAction>
          </DropdownMenuTrigger>
          <DropdownMenuContent size="lg" side="bottom" align="start" className="w-52">
            <DropdownMenuItem onSelect={onShare}>
              <Share />
              分享
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => (setDraft(chat.title), setRenaming(true))}>
              <Pencil />
              重命名
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <FolderInput />
                移至项目
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent size="lg" className="w-44">
                {PROJECTS.map((p) => (
                  <DropdownMenuItem key={p} onSelect={() => (onMove(p), toast(`已移至「${p}」`))}>
                    <Folder />
                    {p}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => (onDelete(), toast("已归档聊天", { action: { label: "撤销", onClick: () => toast("已恢复") } }))}>
              <Archive />
              归档
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
              <Trash2 />
              删除
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="要删除聊天吗?"
        description={`这会删除「${chat.title}」。`}
        confirmLabel="删除"
        tone="destructive"
        onConfirm={() => {
          onDelete();
          toast("已删除聊天");
        }}
      />
    </SidebarMenuItem>
  );
}

function ProfileMenu({ onDialog, collapsed }: { onDialog: (d: DialogKind) => void; collapsed: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" aria-label="打开个人资料菜单" className="h-12 gap-2 rounded-[10px] px-2 group-data-[collapsible=icon]:size-9!">
          <Avatar className="size-7">
            <AvatarFallback data-part="avatar" className="bg-muted text-xs text-foreground">林</AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm">林小满</span>
            <span className="truncate text-xs text-muted-foreground">免费版</span>
          </span>
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      {!collapsed && (
        <button type="button" onClick={() => onDialog("upgrade")} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full border bg-sidebar px-2.5 py-1 text-xs font-medium hover:bg-sidebar-accent">
          升级
        </button>
      )}
      <DropdownMenuContent size="lg" side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-60">
        <DropdownMenuLabel className="flex items-center gap-2 px-2.5 py-2 font-normal text-muted-foreground">
          <UserRound className="size-[18px]" />
          xiaoman@example.com
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onDialog("upgrade")}>
          <Sparkles />
          升级套餐
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onDialog("settings")}>
          <Settings />
          设置
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onDialog("keys")}>
          <Keyboard />
          键盘快捷键
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => window.open("https://help.openai.com", "_blank", "noopener")}>
          <HelpCircle />
          帮助
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onDialog("login")}>
          <LogOut />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ChatSidebar({ chats, activeId, onOpen, onRename, onDelete, onMove, onDialog }: ChatSidebarProps) {
  const { state, isMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const open = (id: string | null) => (onOpen(id), setOpenMobile(false));
  const groups = React.useMemo(() => {
    const m = new Map<string, Chat[]>();
    for (const c of chats.filter((c) => !c.project)) m.set(c.group, [...(m.get(c.group) ?? []), c]);
    return [...m];
  }, [chats]);
  const rows: { label: string; icon: React.ReactNode; onClick: () => void; kbd?: string }[] = [
    { label: "新聊天", icon: <SquarePen />, onClick: () => open(null), kbd: "Ctrl Shift O" },
    { label: "搜索聊天", icon: <Search />, onClick: () => onDialog("search"), kbd: "Ctrl K" },
    { label: "图片", icon: <Images />, onClick: () => toast("图片库为空, 先去创建一张吧") },
    { label: "库", icon: <BookOpen />, onClick: () => toast("库里还没有文件") },
    { label: "GPT", icon: <LayoutGrid />, onClick: () => toast("探索 GPT") },
  ];
  return (
    <Sidebar collapsible="icon" className="border-r-sidebar-border">
      <SidebarHeader className="h-13 flex-row items-center justify-between px-2 py-0">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="打开边栏" onClick={toggleSidebar} className="group/logo grid size-9 cursor-e-resize place-items-center rounded-[10px] hover:bg-sidebar-accent">
                <OpenAILogo className="size-6 group-hover/logo:hidden" />
                <PanelLeft className="hidden size-5 text-muted-foreground group-hover/logo:block" />
              </button>
            </TooltipTrigger>
            <TooltipContent arrow={false} side="right">打开边栏</TooltipContent>
          </Tooltip>
        ) : (
          <>
            <button type="button" aria-label="新聊天" onClick={() => open(null)} className="grid size-9 place-items-center rounded-[10px] hover:bg-sidebar-accent">
              <OpenAILogo className="size-6" />
            </button>
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarTrigger aria-label="关闭边栏" className="size-9 rounded-[10px] text-muted-foreground cursor-w-resize [&_svg]:size-5" />
              </TooltipTrigger>
              <TooltipContent arrow={false} side="bottom">关闭边栏</TooltipContent>
            </Tooltip>
          </>
        )}
      </SidebarHeader>
      <SidebarContent className="gap-0 scrollbar-thin">
        <SidebarGroup className="px-1.5 py-1">
          <SidebarMenu className="gap-0">
            {rows.map((r) => (
              <SidebarMenuItem key={r.label}>
                <SidebarMenuButton size="md" tooltip={{ children: r.label, arrow: false }} onClick={r.onClick} className="group/row">
                  {r.icon}
                  <span>{r.label}</span>
                  {r.kbd && <span className="ml-auto hidden text-xs text-muted-foreground group-hover/row:inline">{r.kbd}</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {!collapsed && (
          <>
            <SidebarGroup className="px-1.5 py-1">
              <SidebarGroupLabel className="h-8 px-2.5 text-sm font-normal text-muted-foreground">项目</SidebarGroupLabel>
              <SidebarMenu className="gap-0">
                <SidebarMenuItem>
                  <SidebarMenuButton size="md" onClick={() => toast("已创建项目")}>
                    <FolderPlus />
                    <span>新项目</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {PROJECTS.map((p) => (
                  <SidebarMenuItem key={p}>
                    <SidebarMenuButton size="md" onClick={() => toast(`打开项目「${p}」`)}>
                      <Folder />
                      <span>{p}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
            {groups.map(([group, list]) => (
              <SidebarGroup key={group} className="px-1.5 py-1">
                <SidebarGroupLabel className="h-8 px-2.5 text-sm font-normal text-muted-foreground">{group}</SidebarGroupLabel>
                <SidebarMenu className="gap-0">
                  {list.map((c) => (
                    <HistoryRow
                      key={c.id}
                      chat={c}
                      active={c.id === activeId}
                      onOpen={() => open(c.id)}
                      onRename={(t) => onRename(c.id, t)}
                      onDelete={() => onDelete(c.id)}
                      onMove={(p) => onMove(c.id, p)}
                      onShare={() => (open(c.id), onDialog("share"))}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </>
        )}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-1.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <ProfileMenu onDialog={onDialog} collapsed={collapsed} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
