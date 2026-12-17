"use client";
// The ChatGPT page: sidebar, header, home or thread, composer, dialogs and keyboard shortcuts
import * as React from "react";
import { toast } from "sonner";
import { SidebarInset, SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { textOfParts } from "@/agent";
import { ChatSidebar, type DialogKind } from "./chat-sidebar";
import { ChatComposer } from "./composer";
import { SUGGESTIONS } from "./data";
import { KeysDialog, LoginDialog, SearchDialog, ShareDialog, UpgradeDialog, VoiceDialog } from "./dialogs";
import { SettingsDialog } from "./settings-dialog";
import { Thread } from "./thread";
import { TopBar } from "./topbar";
import { useChats, type ChatsState } from "./use-chats";
import "./tokens.css";

const SIDEBAR_STYLE = { "--sidebar-width": "260px", "--sidebar-width-icon": "52px" } as React.CSSProperties;

function Disclaimer() {
  return <p className="px-4 pt-2 pb-3 text-center text-xs text-muted-foreground">ChatGPT 也可能会犯错。请核查重要信息。</p>;
}

/** Global shortcuts, the ones chatgpt.com binds */
function useShortcuts(s: ChatsState, open: (d: DialogKind) => void) {
  const { toggleSidebar } = useSidebar();
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && e.shiftKey && k === "o") (e.preventDefault(), s.setActiveId(null));
      else if (mod && !e.shiftKey && k === "k") (e.preventDefault(), open("search"));
      else if (mod && e.shiftKey && k === "s") (e.preventDefault(), toggleSidebar());
      else if (mod && (k === "/" || e.code === "Slash")) (e.preventDefault(), open("keys"));
      else if (e.shiftKey && k === "escape") (e.preventDefault(), document.querySelector<HTMLTextAreaElement>("[data-slot=prompt-input] textarea")?.focus());
      else if (mod && e.shiftKey && k === "c") {
        const last = s.activeId ? [...(s.threads[s.activeId] ?? [])].reverse().find((m) => m.role === "assistant") : undefined;
        if (!last) return;
        e.preventDefault();
        void navigator.clipboard?.writeText(textOfParts(last.parts));
        toast("已复制回复");
      } else if (mod && e.shiftKey && k === "backspace" && s.activeId) (e.preventDefault(), s.remove(s.activeId), toast("已删除聊天"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s, open, toggleSidebar]);
}

function Home({ temporary, composer }: { temporary: boolean; composer: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-7 max-sm:justify-end max-sm:gap-4 max-sm:pb-0">
      <div className="flex flex-col items-center gap-3 px-4 max-sm:flex-1 max-sm:justify-center">
        <h1 className="text-center text-[28px] leading-9 font-normal tracking-[-0.01em]">{temporary ? "临时聊天" : "有什么可以帮忙的?"}</h1>
        {temporary && <p className="max-w-md text-center text-sm text-muted-foreground">此聊天不会出现在聊天记录里, 不会用于训练模型, 也不会创建记忆。</p>}
      </div>
      <div className="w-full max-sm:order-last">{composer}</div>
      {!temporary && (
        <div className="flex max-w-3xl flex-wrap justify-center gap-2 px-4 max-sm:flex-nowrap max-sm:self-stretch max-sm:overflow-x-auto max-sm:justify-start max-sm:scrollbar-none">
          {SUGGESTIONS.map((t) => (
            <button key={t} type="button" data-suggestion={t} className="h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors duration-150 hover:bg-accent">
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Shell() {
  const s = useChats();
  const [dialog, setDialog] = React.useState<DialogKind | null>(null);
  const [temporary, setTemporary] = React.useState(false);
  const [model, setModel] = React.useState("auto");
  const open = React.useCallback((d: DialogKind) => setDialog(d), []);
  useShortcuts(s, open);

  const messages = s.activeId ? (s.threads[s.activeId] ?? []) : [];
  const title = s.chats.find((c) => c.id === s.activeId)?.title ?? "新聊天";
  const composer = (
    <div className="mx-auto w-full max-w-[calc(48rem+1.5rem)] px-3">
      <ChatComposer busy={s.busy} onSubmit={(t, files) => s.send(t, temporary, files)} onStop={s.stop} onVoice={() => open("voice")} />
    </div>
  );
  const dlg = (d: DialogKind) => ({ open: dialog === d, onOpenChange: (o: boolean) => setDialog(o ? d : null) });

  return (
    <>
      <ChatSidebar chats={s.chats} activeId={s.activeId} onOpen={s.setActiveId} onRename={s.rename} onDelete={s.remove} onMove={s.moveTo} onDialog={open} />
      <SidebarInset
        className="h-dvh min-w-0 overflow-hidden"
        onClick={(e) => {
          const t = (e.target as HTMLElement).closest<HTMLElement>("[data-suggestion]");
          if (t) s.send(t.dataset.suggestion!, temporary);
        }}
      >
        <TopBar
          model={model}
          onModel={setModel}
          inThread={!!s.activeId}
          temporary={temporary}
          onTemporary={() => setTemporary((t) => !t)}
          onNewChat={() => s.setActiveId(null)}
          onDelete={() => s.activeId && (s.remove(s.activeId), toast("已删除聊天"))}
          onDialog={open}
        />
        {s.activeId ? (
          <Thread
            messages={messages}
            busy={s.busy}
            composer={
              <>
                {composer}
                <Disclaimer />
              </>
            }
            onRegenerate={s.regenerate}
            onEdit={s.edit}
            onBranch={(id) => (s.branch(id), toast("已在新聊天中创建分支"))}
            onShare={() => open("share")}
          />
        ) : (
          <>
            <Home temporary={temporary} composer={composer} />
            <Disclaimer />
          </>
        )}
      </SidebarInset>
      <SettingsDialog {...dlg("settings")} />
      <ShareDialog {...dlg("share")} title={title} />
      <SearchDialog {...dlg("search")} chats={s.chats} onOpenChat={s.setActiveId} />
      <KeysDialog {...dlg("keys")} />
      <UpgradeDialog {...dlg("upgrade")} />
      <LoginDialog {...dlg("login")} />
      <VoiceDialog {...dlg("voice")} />
    </>
  );
}

/** chatgpt.com font stack, so the same machine resolves the same face as the reference */
const CHATGPT_FONT = 'ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"';

/** html carries data-landing while mounted so dialogs, menus and tooltips in portals get tokens.css too; body takes the font */
function useLandingScope() {
  React.useLayoutEffect(() => {
    const html = document.documentElement;
    const font = document.body.style.fontFamily;
    html.dataset.landing = "chatgpt";
    document.body.style.fontFamily = CHATGPT_FONT;
    return () => {
      delete html.dataset.landing;
      document.body.style.fontFamily = font;
    };
  }, []);
}

export function ChatGPTPage() {
  useLandingScope();
  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider data-landing="chatgpt" style={SIDEBAR_STYLE} className="bg-background text-foreground">
        <Shell />
      </SidebarProvider>
    </TooltipProvider>
  );
}
