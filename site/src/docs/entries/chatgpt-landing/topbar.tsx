"use client";
// Header: drawer button on mobile, model picker, upgrade offer, temporary chat and share
import * as React from "react";
import { Check, ChevronDown, Menu, MessageCircleDashed, MoreHorizontal, Share, Sparkles, SquarePen, Trash2, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { MODELS } from "./data";
import type { DialogKind } from "./chat-sidebar";

export interface TopBarProps {
  model: string;
  onModel: (id: string) => void;
  inThread: boolean;
  temporary: boolean;
  onTemporary: () => void;
  onNewChat: () => void;
  onDelete: () => void;
  onDialog: (d: DialogKind) => void;
}

function ModelPicker({ model, onModel, onDialog }: Pick<TopBarProps, "model" | "onModel" | "onDialog">) {
  const current = MODELS.find((m) => m.id === model);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`模型选择器, 当前模型 ${current?.name}`} className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-lg font-normal transition-colors hover:bg-accent data-[state=open]:bg-accent">
          ChatGPT
          {model !== "auto" && <span className="text-muted-foreground">{current?.name}</span>}
          <ChevronDown className="size-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent size="lg" align="start" className="w-80">
        <DropdownMenuLabel className="px-2.5 pt-1 pb-2 text-sm font-normal text-muted-foreground">ChatGPT 5</DropdownMenuLabel>
        {MODELS.map((m) => (
          <DropdownMenuItem key={m.id} onSelect={() => (m.plus ? onDialog("upgrade") : onModel(m.id))} className="py-2">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2">
                {m.name}
                {m.plus && <span className="rounded-full bg-muted px-1.5 text-[11px] text-muted-foreground">Plus</span>}
              </span>
              <span className="text-xs text-muted-foreground">{m.desc}</span>
            </span>
            {m.id === model && <Check className="text-foreground!" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onDialog("upgrade")} className="py-2">
          <Sparkles />
          <span className="flex flex-col">
            <span>升级到 Plus</span>
            <span className="text-xs text-muted-foreground">更强的模型, 更高的用量</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Tip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent variant="bubble">{label}</TooltipContent>
    </Tooltip>
  );
}

export function TopBar({ model, onModel, inThread, temporary, onTemporary, onNewChat, onDelete, onDialog }: TopBarProps) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <header className="sticky top-0 z-10 flex h-13 shrink-0 items-center gap-1 bg-background px-2">
      {isMobile && (
        <Button variant="ghost" size="icon" aria-label="打开边栏" onClick={() => setOpenMobile(true)} className="rounded-[10px]">
          <Menu className="size-5" />
        </Button>
      )}
      <ModelPicker model={model} onModel={onModel} onDialog={onDialog} />
      <div className="flex-1" />
      {!inThread && !isMobile && !temporary && (
        <Button variant="ghost" onClick={() => onDialog("upgrade")} className="h-9 rounded-full bg-[#f1f1fb] px-3 text-sm text-[#5856d6] hover:bg-[#e8e8f8] dark:bg-[#373669] dark:text-[#dcdbf6] dark:hover:bg-[#414080]">
          <Sparkles className="size-4" />
          免费获取 Plus
        </Button>
      )}
      {inThread ? (
        <>
          <Button variant="ghost" onClick={() => onDialog("share")} className="h-9 rounded-full px-3 text-sm">
            <Share className="size-[18px]" />
            分享
          </Button>
          <DropdownMenu>
            <Tip label="更多">
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="打开对话选项" className="rounded-full">
                  <MoreHorizontal className="size-5" />
                </Button>
              </DropdownMenuTrigger>
            </Tip>
            <DropdownMenuContent size="lg" align="end" className="w-48">
              <DropdownMenuItem onSelect={onDelete}>
                <Archive />
                归档
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                <Trash2 />
                删除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : (
        <Tip label={temporary ? "关闭临时聊天" : "开启临时聊天"}>
          <Button variant="ghost" size="icon" aria-label={temporary ? "关闭临时聊天" : "开启临时聊天"} aria-pressed={temporary} onClick={onTemporary} className={cn("rounded-full", temporary && "bg-accent")}>
            <MessageCircleDashed className="size-5" />
          </Button>
        </Tip>
      )}
      {isMobile && (
        <Button variant="ghost" size="icon" aria-label="新聊天" onClick={onNewChat} className="rounded-full">
          <SquarePen className="size-5" />
        </Button>
      )}
    </header>
  );
}
