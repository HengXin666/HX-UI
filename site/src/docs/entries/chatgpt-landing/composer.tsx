"use client";
// ChatGPT composer: pill until the text wraps, "+" menu, tool chip, dictation and voice mode
import * as React from "react";
import { AudioLines, BookOpen, Globe, ImagePlus, Lightbulb, Mic, MoreHorizontal, Paperclip, Plus, Telescope, X } from "lucide-react";
import { ComposerChip, IconButton, PromptInput } from "@/agent";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface Tool {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const TOOLS: Tool[] = [
  { id: "image", label: "创建图片", icon: <ImagePlus /> },
  { id: "think", label: "思考", icon: <Lightbulb /> },
  { id: "research", label: "深度研究", icon: <Telescope /> },
  { id: "search", label: "网页搜索", icon: <Globe /> },
];
const MORE: Tool[] = [{ id: "study", label: "学习模式", icon: <BookOpen /> }];

const DICTATED = "帮我把今天会议的要点整理成三条待办";

export interface ChatComposerProps {
  busy: boolean;
  onSubmit: (text: string) => void;
  onStop: () => void;
  onVoice: () => void;
  placeholder?: string;
}

function Tip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent variant="bubble">{label}</TooltipContent>
    </Tooltip>
  );
}

export function ChatComposer({ busy, onSubmit, onStop, onVoice, placeholder = "询问任何问题" }: ChatComposerProps) {
  const [value, setValue] = React.useState("");
  const [tool, setTool] = React.useState<Tool | null>(null);
  const [dictating, setDictating] = React.useState(false);
  const fileInput = React.useRef<HTMLInputElement>(null);

  // dictation: the transcript lands a moment after the mic is turned off
  const toggleDictation = () => {
    if (!dictating) return setDictating(true);
    setDictating(false);
    setValue((v) => (v ? `${v} ${DICTATED}` : DICTATED));
  };

  const add = (
    <DropdownMenu>
      <Tip label="添加文件等">
        <DropdownMenuTrigger asChild>
          <IconButton label="添加文件等" size="md" className="size-9 rounded-full text-foreground [&_svg]:size-5">
            <Plus />
          </IconButton>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent size="lg" align="start" className="w-56">
        <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
          <Paperclip />
          添加照片和文件
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {TOOLS.map((t) => (
          <DropdownMenuItem key={t.id} onSelect={() => setTool(t)}>
            {t.icon}
            {t.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <MoreHorizontal />
            更多
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent size="lg" className="w-48">
            {MORE.map((t) => (
              <DropdownMenuItem key={t.id} onSelect={() => setTool(t)}>
                {t.icon}
                {t.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
      <input ref={fileInput} type="file" multiple hidden onChange={(e) => (e.target.value = "")} />
    </DropdownMenu>
  );

  return (
    <PromptInput
      value={value}
      onValueChange={setValue}
      onSubmit={(text) => {
        onSubmit(text);
        setTool(null);
      }}
      busy={busy}
      onStop={onStop}
      placeholder={dictating ? "正在听写…" : tool ? `${tool.label}: 描述你想要的` : placeholder}
      busyPlaceholder={placeholder}
      collapsible={tool ? false : "content"}
      addButton={add}
      submitTone="brand"
      maxHeight={208}
      className="rounded-[28px] border-border bg-card shadow-[0_4px_16px_0_rgb(0_0_0/0.05)] focus-within:border-border [&_textarea]:text-base [&_textarea]:placeholder:text-muted-foreground"
      toolbar={
        tool && (
          <ComposerChip asChild className="ml-1 h-9 gap-1.5 rounded-full px-3 text-sm text-brand hover:bg-brand/10 hover:text-brand [&_svg]:size-[18px]">
            <button type="button" aria-label={`移除 ${tool.label}`} onClick={() => setTool(null)}>
              {tool.icon}
              {tool.label}
              <X className="size-3.5!" />
            </button>
          </ComposerChip>
        )
      }
      status={
        <Tip label={dictating ? "停止听写" : "听写"}>
          <IconButton label={dictating ? "停止听写" : "听写"} size="md" active={dictating} onClick={toggleDictation} className={cn("size-9 rounded-full text-foreground [&_svg]:size-5", dictating && "bg-accent")}>
            <Mic />
          </IconButton>
        </Tip>
      }
      idleAction={
        <Tip label="使用语音">
          <button type="button" aria-label="使用语音" onClick={onVoice} className="grid size-9 place-items-center rounded-full bg-brand text-brand-foreground transition-opacity duration-150 hover:opacity-80">
            <AudioLines className="size-5" />
          </button>
        </Tip>
      }
    />
  );
}
