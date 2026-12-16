"use client";
// A ChatGPT thread: user bubbles with edit, assistant replies with the full action row, streaming and stop
import * as React from "react";
import { toast } from "sonner";
import { GitBranch, MoreHorizontal, RefreshCw, Share, ThumbsDown, ThumbsUp, Volume2, VolumeX } from "lucide-react";
import { AgentProvider, AssistantMessage, Conversation, IconButton, TextShimmer, UserMessage, textOfParts, type AgentMessage } from "@/agent";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MODELS } from "./data";

const MARKDOWN = { codeTheme: "auto", codeLineNumbers: false, codeVariant: "card", tableVariant: "lines" } as const;

export interface ThreadProps {
  messages: AgentMessage[];
  busy: boolean;
  composer: React.ReactNode;
  onRegenerate: (id: string) => void;
  onEdit: (id: string, text: string) => void;
  onBranch: (id: string) => void;
  onShare: () => void;
}

function Tip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent variant="bubble">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Read aloud through the browser's speech engine; toggles to stop */
function useSpeak() {
  const [speaking, setSpeaking] = React.useState<string | null>(null);
  React.useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const toggle = (id: string, text: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return toast("当前浏览器不支持朗读");
    synth.cancel();
    if (speaking === id) return setSpeaking(null);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.onend = () => setSpeaking(null);
    setSpeaking(id);
    synth.speak(u);
  };
  return [speaking, toggle] as const;
}

function AssistantActions({ message, speaking, onSpeak, onRegenerate, onBranch, onShare }: { message: AgentMessage; speaking: boolean; onSpeak: () => void; onRegenerate: () => void; onBranch: () => void; onShare: () => void }) {
  const [vote, setVote] = React.useState<"up" | "down" | null>(null);
  const rate = (v: "up" | "down") => {
    setVote((x) => (x === v ? null : v));
    if (vote !== v) toast("感谢你的反馈!");
  };
  return (
    <>
      {vote !== "down" && (
        <Tip label="回答很好">
          <IconButton label="回答很好" size="md" active={vote === "up"} onClick={() => rate("up")}>
            <ThumbsUp className={vote === "up" ? "fill-current" : undefined} />
          </IconButton>
        </Tip>
      )}
      {vote !== "up" && (
        <Tip label="回答不佳">
          <IconButton label="回答不佳" size="md" active={vote === "down"} onClick={() => rate("down")}>
            <ThumbsDown className={vote === "down" ? "fill-current" : undefined} />
          </IconButton>
        </Tip>
      )}
      <Tip label="分享">
        <IconButton label="分享" size="md" onClick={onShare}>
          <Share />
        </IconButton>
      </Tip>
      <DropdownMenu>
        <Tip label="重试">
          <DropdownMenuTrigger asChild>
            <IconButton label="重试" size="md">
              <RefreshCw />
            </IconButton>
          </DropdownMenuTrigger>
        </Tip>
        <DropdownMenuContent size="lg" align="start" className="w-64">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">更改模型</DropdownMenuLabel>
          {MODELS.filter((m) => !m.plus).map((m) => (
            <DropdownMenuItem key={m.id} onSelect={onRegenerate}>
              <span className="flex-1">{m.name}</span>
              <span className="text-xs text-muted-foreground">{m.desc}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onRegenerate}>
            <RefreshCw />
            重试
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <Tip label="更多操作">
          <DropdownMenuTrigger asChild>
            <IconButton label="更多操作" size="md">
              <MoreHorizontal />
            </IconButton>
          </DropdownMenuTrigger>
        </Tip>
        <DropdownMenuContent size="lg" align="start" className="w-52">
          <DropdownMenuItem onSelect={onBranch}>
            <GitBranch />
            在新聊天中分支
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onSpeak}>
            {speaking ? <VolumeX /> : <Volume2 />}
            {speaking ? "停止朗读" : "朗读"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="sr-only" aria-live="polite">{message.status === "stopped" ? "已停止生成" : ""}</span>
    </>
  );
}

export function Thread({ messages, busy, composer, onRegenerate, onEdit, onBranch, onShare }: ThreadProps) {
  const [editing, setEditing] = React.useState<string | null>(null);
  const [speaking, speak] = useSpeak();
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.id ?? null;
  return (
    <AgentProvider markdown={MARKDOWN}>
      <Conversation
        className="min-h-0 flex-1"
        contentClassName="gap-10 px-5 pt-6 pb-10 max-sm:px-4"
        scrollButton="icon"
        followEnd={lastUser}
        footer={composer}
      >
        {messages.map((m) =>
          m.role === "user" ? (
            <UserMessage
              key={m.id}
              message={m}
              tail={false}
              tone="brand"
              actionSize="md"
              editing={editing === m.id}
              onEdit={busy ? undefined : () => setEditing(m.id)}
              onEditCancel={() => setEditing(null)}
              onEditSubmit={(text) => {
                setEditing(null);
                onEdit(m.id, text);
              }}
              className="[&>div:first-of-type]:max-w-[70%]"
            />
          ) : m.status === "streaming" && !m.parts.length ? (
            <div key={m.id} className="flex h-7 items-center">
              <TextShimmer className="text-[15px] text-muted-foreground">正在思考</TextShimmer>
            </div>
          ) : (
            <div key={m.id} className="group/item">
              <AssistantMessage
                message={m}
                showMeta={false}
                actionSize="md"
                className="text-base leading-7"
                actions={
                  <AssistantActions
                    message={m}
                    speaking={speaking === m.id}
                    onSpeak={() => speak(m.id, textOfParts(m.parts))}
                    onRegenerate={() => onRegenerate(m.id)}
                    onBranch={() => onBranch(m.id)}
                    onShare={onShare}
                  />
                }
              />
            </div>
          ),
        )}
      </Conversation>
    </AgentProvider>
  );
}
