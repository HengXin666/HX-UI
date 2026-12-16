// Command palette: create, navigate, jump to an issue or switch the theme
import * as React from "react";
import { Bot, FileText, Inbox, ListChecks, MessageSquare, Monitor, Moon, Settings, SquarePen, Sun, Users, Zap } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTheme } from "@/hooks/use-theme";
import { StatusIcon } from "./icons";
import { go } from "./route";
import { useWorkspace } from "./store";

const PAGES: { label: string; path: string; Icon: typeof Inbox }[] = [
  { label: "全部任务", path: "/issues", Icon: ListChecks },
  { label: "我的工作", path: "/my-issues", Icon: ListChecks },
  { label: "收件箱", path: "/inbox", Icon: Inbox },
  { label: "项目", path: "/projects", Icon: ListChecks },
  { label: "智能体", path: "/agents", Icon: Bot },
  { label: "成员", path: "/members", Icon: Users },
  { label: "聊天", path: "/chat", Icon: MessageSquare },
  { label: "自动化", path: "/autopilots", Icon: Zap },
  { label: "知识库", path: "/docs", Icon: FileText },
  { label: "设置", path: "/settings/profile", Icon: Settings },
];

export function Palette({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (o: boolean) => void; onCreate: () => void }) {
  const w = useWorkspace();
  const { setMode } = useTheme();
  const [q, setQ] = React.useState("");
  const run = (f: () => void) => {
    onOpenChange(false);
    setQ("");
    f();
  };
  const item = "h-9 gap-2.5 rounded-lg px-2 text-[13px] [&_svg]:size-4 [&_svg]:text-muted-foreground";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} overlayClassName="bg-transparent" className="top-[20%] translate-y-0 gap-0 overflow-hidden rounded-xl border-(--mz-surface-border) bg-(--mz-raised) p-0 shadow-(--mz-floating-shadow) sm:max-w-[640px]">
        <DialogTitle className="sr-only">命令面板</DialogTitle>
        <DialogDescription className="sr-only">搜索任务, 页面和命令</DialogDescription>
        <Command loop className="bg-transparent">
          <div className="relative">
            <CommandInput value={q} onValueChange={setQ} placeholder="搜索, 或输入要做的事..." className="h-12 pr-12 text-sm" />
            <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-(--mz-surface-border) px-1.5 text-[11px] text-muted-foreground">Esc</kbd>
          </div>
          <CommandList className="max-h-[360px] p-1.5 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground">
            <CommandEmpty className="py-6 text-center text-[13px] text-muted-foreground">没有找到相关结果</CommandEmpty>
            <CommandGroup heading="新建">
              <CommandItem className={item} onSelect={() => run(onCreate)}><SquarePen />新建任务<CommandShortcut>C</CommandShortcut></CommandItem>
              <CommandItem className={item} onSelect={() => run(() => go("/chat"))}><MessageSquare />和智能体对话<CommandShortcut>Ctrl J</CommandShortcut></CommandItem>
            </CommandGroup>
            {q.trim() && (
            <CommandGroup heading="导航">
              {PAGES.map(({ label, path, Icon }) => (
                <CommandItem key={path} className={item} value={`前往 ${label}`} onSelect={() => run(() => go(path))}><Icon />前往{label}</CommandItem>
              ))}
            </CommandGroup>
            )}
            {q.trim() && (
            <CommandGroup heading="主题">
              <CommandItem className={item} onSelect={() => run(() => setMode("light"))}><Sun />切换到浅色</CommandItem>
              <CommandItem className={item} onSelect={() => run(() => setMode("dark"))}><Moon />切换到深色</CommandItem>
              <CommandItem className={item} onSelect={() => run(() => setMode("system"))}><Monitor />跟随系统</CommandItem>
            </CommandGroup>
            )}
            {q.trim() && (
              <CommandGroup heading="任务">
                {w.issues.map((i) => (
                  <CommandItem key={i.id} className={item} value={`${i.id} ${i.title}`} onSelect={() => run(() => go(`/issues/${i.id}`))}>
                    <StatusIcon status={i.status} />
                    <span className="w-12 shrink-0 text-xs text-muted-foreground">{i.id}</span>
                    <span className="truncate">{i.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
          <div className="flex items-center gap-3 border-t border-(--mz-surface-border) px-3 py-2 text-[11px] text-muted-foreground">
            <span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span>
            <span><kbd>↵</kbd> 执行</span>
            <span className="ml-auto"><kbd>&gt;</kbd> 命令</span>
            <span><kbd>#</kbd> 任务</span>
            <span><kbd>@</kbd> 成员与智能体</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
