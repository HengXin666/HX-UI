"use client";
// Share, search chats, keyboard shortcuts, upgrade, log in and voice mode
import * as React from "react";
import { toast } from "sonner";
import { Check, Link2, MessageSquare, Mic, MicOff, SquarePen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { Chat } from "./data";

type Open = { open: boolean; onOpenChange: (o: boolean) => void };

export function ShareDialog({ open, onOpenChange, title }: Open & { title: string }) {
  const [created, setCreated] = React.useState(false);
  React.useEffect(() => setCreated(false), [open]);
  const create = () => {
    void navigator.clipboard?.writeText("https://chatgpt.com/share/6761a2f0-hx");
    setCreated(true);
    toast("已复制链接");
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 rounded-2xl p-6 sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-normal">{created ? "已创建公开链接" : "分享聊天的公开链接"}</DialogTitle>
          <DialogDescription>你的名字, 自定义指令以及分享后添加的消息都会保密。</DialogDescription>
        </DialogHeader>
        <div className="rounded-2xl border bg-muted/40 p-4">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">下面是一个简洁的快速排序实现, 思路是选一个基准值, 把数组分成小于, 等于, 大于三部分…</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border p-1.5 pl-4">
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">https://chatgpt.com/share/{created ? "6761a2f0-hx" : "…"}</span>
          <Button onClick={create} className="h-9 rounded-full px-4">
            {created ? <Check className="size-4" /> : <Link2 className="size-4" />}
            {created ? "复制链接" : "创建链接"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SearchDialog({ open, onOpenChange, chats, onOpenChat }: Open & { chats: Chat[]; onOpenChat: (id: string | null) => void }) {
  const go = (id: string | null) => (onOpenChat(id), onOpenChange(false));
  const groups = [...new Set(chats.map((c) => c.group))];
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="搜索聊天" description="按标题查找聊天" className="rounded-2xl sm:max-w-[680px]">
      <CommandInput placeholder="搜索聊天…" className="h-12 text-base" />
      <CommandList className="max-h-[440px] p-1.5">
        <CommandEmpty>没有找到聊天</CommandEmpty>
        <CommandGroup>
          <CommandItem onSelect={() => go(null)} className="h-11 gap-3 rounded-[10px] px-3">
            <SquarePen />
            新聊天
          </CommandItem>
        </CommandGroup>
        {groups.map((g) => (
          <CommandGroup key={g} heading={g}>
            {chats.filter((c) => c.group === g).map((c) => (
              <CommandItem key={c.id} value={`${c.title} ${c.id}`} onSelect={() => go(c.id)} className="h-11 gap-3 rounded-[10px] px-3">
                <MessageSquare />
                {c.title}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}

const SHORTCUTS: [string, string[]][] = [
  ["打开新聊天", ["Ctrl", "Shift", "O"]],
  ["搜索聊天", ["Ctrl", "K"]],
  ["切换边栏", ["Ctrl", "Shift", "S"]],
  ["聚焦聊天输入框", ["Shift", "Esc"]],
  ["复制最后一个回复", ["Ctrl", "Shift", "C"]],
  ["删除聊天", ["Ctrl", "Shift", "⌫"]],
  ["显示快捷键", ["Ctrl", "/"]],
  ["停止生成", ["Esc"]],
];

export function KeysDialog({ open, onOpenChange }: Open) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 rounded-2xl p-6 sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-normal">键盘快捷键</DialogTitle>
          <DialogDescription className="sr-only">ChatGPT 页面支持的快捷键</DialogDescription>
        </DialogHeader>
        <div className="grid gap-x-8 sm:grid-cols-2">
          {SHORTCUTS.map(([label, keys]) => (
            <div key={label} className="flex h-11 items-center justify-between border-b text-sm">
              <span>{label}</span>
              <KbdGroup>
                {keys.map((k) => (
                  <Kbd key={k} className="min-w-6 rounded-md border px-1.5">{k}</Kbd>
                ))}
              </KbdGroup>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const PLANS = [
  { id: "free", name: "Free", price: "0", tag: "体验 ChatGPT 的日常帮助", cta: "你当前的套餐", features: ["使用 GPT-5", "有限的文件上传", "有限的图片生成"] },
  { id: "go", name: "Go", price: "29", tag: "更高的额度, 更快的回复", cta: "升级到 Go", features: ["更多消息和上传", "更多图片生成", "更长的记忆"] },
  { id: "plus", name: "Plus", price: "140", tag: "解锁完整体验", cta: "升级到 Plus", hot: true, features: ["GPT-5 Thinking", "深度研究和代理模式", "Sora 视频生成"] },
  { id: "pro", name: "Pro", price: "1400", tag: "研究级智能", cta: "升级到 Pro", features: ["GPT-5 Pro", "无限制使用", "最高额度的代理模式"] },
];

export function UpgradeDialog({ open, onOpenChange }: Open) {
  const [kind, setKind] = React.useState("personal");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto rounded-2xl p-6 sm:max-w-[1040px]">
        <DialogHeader className="items-center text-center sm:text-center">
          <DialogTitle className="text-2xl font-normal">升级你的套餐</DialogTitle>
          <DialogDescription className="sr-only">选择个人或企业套餐</DialogDescription>
          <Tabs value={kind} onValueChange={setKind} className="mt-2">
            <TabsList className="h-10 rounded-full p-1">
              <TabsTrigger value="personal" className="rounded-full px-4">个人</TabsTrigger>
              <TabsTrigger value="business" className="rounded-full px-4">企业</TabsTrigger>
            </TabsList>
          </Tabs>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => (
            <div key={p.id} data-part={p.hot ? "upsell-plan" : undefined} className={cn("flex flex-col gap-4 rounded-2xl border p-5", p.hot && "border-brand/50 bg-brand-soft")}>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{p.name}</span>
                {p.hot && <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-brand-foreground">热门</span>}
              </div>
              <div className="flex items-end gap-1">
                <span className="text-sm text-muted-foreground">¥</span>
                <span className="text-4xl">{kind === "business" && p.id !== "free" ? Math.round(Number(p.price) * 1.2) : p.price}</span>
                <span className="pb-1 text-xs text-muted-foreground">/ 月</span>
              </div>
              <p className="text-sm">{p.tag}</p>
              <Button variant={p.id === "free" ? "outline" : "default"} disabled={p.id === "free"} onClick={() => (toast(`已选择 ${p.name}`), onOpenChange(false))} className={cn("h-10 rounded-full", p.hot && "bg-brand text-brand-foreground hover:bg-accent")}>
                {p.cta}
              </Button>
              <ul className="flex flex-col gap-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function LoginDialog({ open, onOpenChange }: Open) {
  const [email, setEmail] = React.useState("");
  const providers = ["使用 Google 继续", "使用 Apple 继续", "使用 Microsoft 继续", "使用手机号继续"];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 rounded-[28px] p-10 sm:max-w-[400px]">
        <DialogHeader className="items-center text-center sm:text-center">
          <DialogTitle className="text-[28px] font-normal">登录或注册</DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">你将获得更智能的回复, 还可以上传文件, 图片等。</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {providers.map((p) => (
            <Button key={p} variant="outline" onClick={() => toast(p)} className="h-[52px] rounded-full text-base font-normal">
              {p}
            </Button>
          ))}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />或<span className="h-px flex-1 bg-border" />
          </div>
          <Input type="email" placeholder="电子邮件地址" aria-label="电子邮件地址" value={email} onChange={(e) => setEmail(e.target.value)} className="h-[52px] rounded-full px-5 text-base" />
          <Button disabled={!email.includes("@")} onClick={() => (toast("验证码已发送"), onOpenChange(false))} className="h-[52px] rounded-full text-base">
            继续
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function VoiceDialog({ open, onOpenChange }: Open) {
  const [muted, setMuted] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="h-[min(560px,calc(100dvh-2rem))] place-items-center rounded-[28px] sm:max-w-[480px]">
        <DialogTitle className="sr-only">语音模式</DialogTitle>
        <DialogDescription className="sr-only">正在和 ChatGPT 语音对话</DialogDescription>
        <div className={cn("size-44 rounded-full bg-[radial-gradient(circle_at_30%_30%,var(--chatgpt-orb-highlight),var(--brand)_55%,var(--chatgpt-orb-deep))] shadow-[0_0_80px_color-mix(in_srgb,var(--brand)_40%,transparent)] motion-safe:animate-pulse", muted && "opacity-50 motion-safe:animate-none")} />
        <p className="text-sm text-muted-foreground">{muted ? "麦克风已静音" : "开始说话吧"}</p>
        <div className="flex gap-4">
          <Button variant="secondary" size="icon-lg" aria-label={muted ? "打开麦克风" : "静音"} onClick={() => setMuted((m) => !m)} className="size-14 rounded-full">
            {muted ? <MicOff className="size-6" /> : <Mic className="size-6" />}
          </Button>
          <Button variant="secondary" size="icon-lg" aria-label="结束语音模式" onClick={() => onOpenChange(false)} className="size-14 rounded-full">
            <X className="size-6" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

