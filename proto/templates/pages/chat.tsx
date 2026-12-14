import * as React from "react";
import { Check, ChevronDown, Search, Share, SquarePen } from "lucide-react";
import { AgentProvider, Conversation, MessageList, PromptInput } from "@/agent";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInput, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Logo } from "../parts";
import { HISTORY, MESSAGES } from "./chat-data";

const MODELS = [
  ["北辰 2.0", "适合大多数任务"],
  ["北辰 2.0 深度思考", "复杂分析，用时更长"],
  ["北辰 轻量", "最快，适合简单问答"],
];

function ChatSidebar() {
  return (
    <Sidebar>
      <SidebarHeader className="h-[var(--top-h)] flex-row items-center justify-between pr-[var(--s-3)] pl-[calc(var(--s-4)+var(--s-1))] py-0">
        <Logo />
        <Button variant="ghost" size="icon-sm" aria-label="新对话"><SquarePen /></Button>
      </SidebarHeader>
      <div className="px-[var(--s-3)] pb-[var(--s-2)]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-[var(--s-3)] size-4 -translate-y-1/2 text-muted-foreground" />
          <SidebarInput placeholder="搜索对话" aria-label="搜索对话" className="h-9 rounded-full pl-[36px]" />
        </div>
      </div>
      <SidebarContent className="gap-0 px-[var(--s-1)]">
        {HISTORY.map((g) => (
          <SidebarGroup key={g.group}>
            <SidebarGroupLabel>{g.group}</SidebarGroupLabel>
            <SidebarMenu>
              {g.items.map((t, i) => (
                <SidebarMenuItem key={t}>
                  <SidebarMenuButton isActive={g.group === "今天" && i === 0}><span>{t}</span></SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-[var(--s-3)]">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-10! gap-[var(--s-2)] px-[var(--s-2)]">
              <Avatar className="size-6"><AvatarFallback className="text-[11px]">林</AvatarFallback></Avatar>
              <span className="min-w-0 flex-1 truncate">林知夏</span>
              <span className="text-xs text-muted-foreground">团队版</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function ChatPage() {
  const [model, setModel] = React.useState(MODELS[0][0]);
  const [messages, setMessages] = React.useState(MESSAGES);
  const send = (text: string) => {
    const at = Date.now();
    setMessages((m) => [...m, { id: `u${at}`, role: "user", createdAt: at, parts: [{ type: "text", id: `t${at}`, text }] }]);
  };
  return (
    <SidebarProvider contained className="h-[calc(100dvh-var(--bar-h))]">
      <ChatSidebar />
      <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
        <header className="flex h-[var(--top-h)] shrink-0 items-center gap-[var(--s-2)] px-[var(--gutter)]">
          <SidebarTrigger className="-ml-[var(--s-1)] size-8" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-[var(--s-1)] text-[15px] font-medium">{model}<ChevronDown className="text-muted-foreground" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-[260px]">
              <DropdownMenuLabel>模型</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {MODELS.map(([name, desc]) => (
                <DropdownMenuItem key={name} onSelect={() => setModel(name)} className="items-start gap-[var(--s-3)] py-[var(--s-2)]">
                  <span className="grid flex-1 gap-[2px]"><span>{name}</span><span className="text-xs text-muted-foreground">{desc}</span></span>
                  {model === name && <Check className="mt-[2px]" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="secondary" size="sm" className="ml-auto"><Share />分享</Button>
        </header>
        <AgentProvider>
          <Conversation
            className="min-h-0 flex-1"
            contentClassName="max-w-[var(--w-chat)] gap-[var(--s-8)] px-[var(--gutter)] py-[var(--s-8)]"
            footer={
              <div className="mx-auto w-full max-w-[var(--w-chat)] px-[var(--gutter)] pb-[var(--s-4)]">
                <PromptInput onSubmit={send} placeholder="问问北辰，或输入 / 使用指令" />
                <p className="mt-[var(--s-2)] text-center text-xs text-muted-foreground">北辰可能会出错，重要信息请核对原始数据</p>
              </div>
            }
          >
            <MessageList messages={messages} singleTitle />
          </Conversation>
        </AgentProvider>
      </SidebarInset>
    </SidebarProvider>
  );
}
