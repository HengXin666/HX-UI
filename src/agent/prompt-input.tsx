"use client";
/**
 * 输入框: 自适应高度, Enter 发送 / Shift+Enter 换行 (输入法组字时不发), 附件 (选择, 拖拽, 粘贴),
 * "/" 命令与 "@" 提及菜单 (上下键选, Enter / Tab 确认, Esc 关), 生成中按钮变成停止.
 * voice: 框空着时发送键换成语音键; 按下一分为二 (麦克风 + 停止), 框底边亮起随音量起伏的点阵 (VoiceWave), 思考中点阵沿底边来回扫.
 */
import * as React from "react";
import { ArrowUp, Paperclip, Plus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes } from "./parts/format";
import { IconButton } from "./parts/copy";
import { VoiceButton, VoiceWave, useMicLevel, type VoiceButtonProps, type VoiceState, type VoiceWaveProps } from "./voice";

export interface PromptSuggestion {
  /** 插入的文字 (命令名 / 文件路径) */
  value: string;
  label?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface PromptVoice extends Pick<VoiceWaveProps, "palette" | "speed" | "intensity" | "density" | "spread" | "gain"> {
  /** 受控状态; 不给时语音键自己管 (按下 listening, 停止键回 idle). thinking 由使用方在说完后切 */
  state?: VoiceState;
  onStateChange?: (state: VoiceState) => void;
  /** 0..1 响度, 优先于 stream */
  level?: number | null;
  /** 现成的音频流 (通话, 自己开的麦克风) */
  stream?: MediaStream | null;
  /** 没给 level / stream 时 listening 自己开麦克风 (默认 true); false 时点阵按说话节奏起伏 */
  mic?: boolean;
  /** 聆听中 / 思考中的占位文字 */
  listeningPlaceholder?: string;
  thinkingPlaceholder?: string;
  /** 语音键的读屏文字 */
  labels?: VoiceButtonProps["labels"];
}

export interface PromptInputProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  onSubmit: (text: string, files: File[]) => void;
  /** 生成中: 发送按钮变停止 */
  busy?: boolean;
  onStop?: () => void;
  placeholder?: string;
  disabled?: boolean;
  /** 允许附件 (默认 true); accept 同 <input type=file> */
  attachments?: boolean;
  accept?: string;
  /** "/" 开头时的命令候选 */
  commands?: PromptSuggestion[];
  /** "@" 后的候选, 按当前查询返回 (可以异步) */
  mentions?: (query: string) => PromptSuggestion[] | Promise<PromptSuggestion[]>;
  /** 左下工具区 (模型选择, 模式切换 ...) */
  toolbar?: React.ReactNode;
  /** 右下, 发送按钮左边 (用量环 ...) */
  status?: React.ReactNode;
  /** 最大高度 (px, 默认 240) */
  maxHeight?: number;
  /**
   * 空闲且没聚焦时收成一行胶囊 ("+ 文字 发送", 控件栏藏起), 聚焦或有内容时展开成两行 (手机, DSH Go 的输入条).
   * "content": 不看焦点, 只看内容; 一行放得下就是胶囊, 换行或写满一行才展开 (ChatGPT); 胶囊里也显示 status.
   * 默认 false: 始终两行 (Codex 桌面).
   */
  collapsible?: boolean | "content";
  /** 换掉左下的 "+" 附件键 (例如做成弹出菜单的触发器); 传函数时拿到 pickFiles, 菜单项调用它打开内置的文件选择 */
  addButton?: React.ReactNode | ((pickFiles: () => void) => React.ReactNode);
  /** 没有可发送内容时占发送键的位置 (ChatGPT 的语音模式键); 不给时显示禁用的发送键 */
  idleAction?: React.ReactNode;
  /** 生成中的占位文字 (默认 "生成中…") */
  busyPlaceholder?: string;
  /** 语音输入: true 用默认设置; 框空着时右下是语音键 */
  voice?: boolean | PromptVoice;
  autoFocus?: boolean;
  className?: string;
}

type Trigger = { kind: "/" | "@"; start: number; query: string } | null;

function findTrigger(text: string, caret: number): Trigger {
  const before = text.slice(0, caret);
  const slash = before.match(/^\/([\w:-]*)$/);
  if (slash) return { kind: "/", start: 0, query: slash[1] };
  const at = before.match(/(^|\s)@([^\s@]*)$/);
  if (at) return { kind: "@", start: caret - at[2].length - 1, query: at[2] };
  return null;
}

export function PromptInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  busy = false,
  onStop,
  placeholder = "让 Agent 做任何事, @ 添加文件, / 使用命令",
  disabled,
  attachments = true,
  accept,
  commands,
  mentions,
  toolbar,
  status,
  maxHeight = 240,
  collapsible = false,
  busyPlaceholder = "生成中…",
  voice: voiceProp,
  autoFocus,
  addButton,
  idleAction,
  className,
}: PromptInputProps) {
  const [inner, setInner] = React.useState(defaultValue);
  const value = valueProp ?? inner;
  const setValue = (v: string) => {
    if (valueProp === undefined) setInner(v);
    onValueChange?.(v);
  };
  const [files, setFiles] = React.useState<File[]>([]);
  const [drag, setDrag] = React.useState(false);
  const [trigger, setTrigger] = React.useState<Trigger>(null);
  const [items, setItems] = React.useState<PromptSuggestion[]>([]);
  const [active, setActive] = React.useState(0);
  const ta = React.useRef<HTMLTextAreaElement>(null);
  const fileInput = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();

  // 候选
  React.useEffect(() => {
    let alive = true;
    if (!trigger) return setItems([]);
    const q = trigger.query.toLowerCase();
    if (trigger.kind === "/") setItems((commands ?? []).filter((c) => c.value.toLowerCase().includes(q)).slice(0, 8));
    else if (mentions) void Promise.resolve(mentions(trigger.query)).then((r) => alive && setItems(r.slice(0, 8)));
    setActive(0);
    return () => {
      alive = false;
    };
  }, [trigger, commands, mentions]);

  // 自适应高度
  React.useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, maxHeight]);

  const addFiles = (list: FileList | File[] | null) => {
    if (!list || !attachments) return;
    const arr = Array.from(list);
    if (arr.length) setFiles((f) => [...f, ...arr]);
  };

  const submit = () => {
    if (busy || disabled) return;
    const text = value.trim();
    if (!text && !files.length) return;
    onSubmit(text, files);
    setValue("");
    setFiles([]);
    setTrigger(null);
  };

  const pick = (s: PromptSuggestion) => {
    if (!trigger) return;
    const caret = ta.current?.selectionStart ?? value.length;
    const insert = trigger.kind === "/" ? `/${s.value} ` : `@${s.value} `;
    const next = value.slice(0, trigger.start) + insert + value.slice(caret);
    setValue(next);
    setTrigger(null);
    requestAnimationFrame(() => {
      const pos = trigger.start + insert.length;
      ta.current?.setSelectionRange(pos, pos);
      ta.current?.focus();
    });
  };

  const voice: PromptVoice | null = voiceProp ? (voiceProp === true ? {} : voiceProp) : null;
  const [voiceInner, setVoiceInner] = React.useState<VoiceState>("idle");
  const [muted, setMuted] = React.useState(false);
  const vState: VoiceState = voice ? (voice.state ?? voiceInner) : "idle";
  const setVoice = (s: VoiceState) => {
    if (voice?.state === undefined) setVoiceInner(s);
    if (s === "idle") setMuted(false);
    voice?.onStateChange?.(s);
  };
  const ownMic = !!voice && voice.level === undefined && voice.stream === undefined && voice.mic !== false;
  const mic = useMicLevel(ownMic && vState === "listening" && !muted, voice?.gain);
  const level = !voice ? undefined : muted ? 0 : voice.level !== undefined ? voice.level : ownMic ? mic.level : undefined;

  const [focused, setFocused] = React.useState(false);
  const menuOpen = trigger != null && items.length > 0;
  const byContent = collapsible === "content";
  /* content mode: a single line that fits stays a pill; overflow is measured while it is still a pill */
  const [overflow, setOverflow] = React.useState(false);
  const pillIdle = vState === "idle" && !files.length && !menuOpen;
  const collapsed = byContent ? pillIdle && !value.includes("\n") && !overflow : !!collapsible && pillIdle && !focused && !value;
  React.useLayoutEffect(() => {
    if (!byContent) return;
    if (!value) return setOverflow(false);
    const el = ta.current;
    if (collapsed && el && el.scrollWidth > el.clientWidth + 1) setOverflow(true);
  }, [byContent, collapsed, value]);
  const hint = vState === "listening" ? (voice?.listeningPlaceholder ?? "聆听中…") : vState === "thinking" ? (voice?.thinkingPlaceholder ?? "思考中…") : busy ? busyPlaceholder : placeholder;
  const canSend = !disabled && (value.trim() !== "" || files.length > 0);
  /* the voice button takes the send button's place while the box is empty, and stays (split) for the whole voice session */
  const showVoice = !!voice && !busy && (vState !== "idle" || !canSend);
  /* colour and size come from --hx-prompt-submit-* vars (defaults: foreground on background, 28px; 36px in the pill) */
  const submitLook = cn("bg-[var(--hx-prompt-submit-bg,var(--foreground))] text-[var(--hx-prompt-submit-fg,var(--background))] disabled:bg-muted-foreground/30 disabled:text-background", collapsed ? "size-9" : "size-[var(--hx-prompt-submit-size,1.75rem)]");

  const body = (
    <div
      data-slot="prompt-input"
      data-voice={voice ? vState : undefined}
      data-drag={drag || undefined}
      data-collapsed={collapsed || undefined}
      onFocus={(e) => {
        /* a tap on the voice button must land before the pill reflows; starting voice expands it anyway */
        if (!(e.target as HTMLElement).closest?.("[data-slot=voice-button]")) setFocused(true);
      }}
      onBlur={(e) => {
        // 焦点去了自己里面, 或去了从这里打开的弹层 / 菜单 (模型, 权限, 用量): 不收起, 否则弹层的触发器会跟着消失
        const next = e.relatedTarget as HTMLElement | null;
        if (next && (e.currentTarget.contains(next) || next.closest("[role=dialog],[role=menu]"))) return;
        if (!next && document.querySelector("[role=dialog][data-state=open],[role=menu][data-state=open]")) return;
        setFocused(false);
      }}
      onDragOver={(e) => {
        if (!attachments || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        if (!attachments) return;
        e.preventDefault();
        setDrag(false);
        addFiles(e.dataTransfer.files);
      }}
      className={cn(
        "relative rounded-[1.25rem] border bg-card shadow-soft transition-[border-color,box-shadow,border-radius] duration-150 focus-within:border-ring/50 data-[drag]:border-brand data-[drag]:ring-2 data-[drag]:ring-brand/20",
        collapsed && "flex items-center gap-1 rounded-full p-[var(--hx-prompt-pill-padding,0.375rem)] sm:p-[var(--hx-prompt-pill-padding-sm,var(--hx-prompt-pill-padding,0.375rem))]",
        /* inside VoiceWave the wave owns the face: it paints the card and clips the dots by its corners */
        voice && "bg-transparent",
        className,
      )}
    >
      {menuOpen && (
        <div id={listId} role="listbox" className="absolute inset-x-2 bottom-full z-20 mb-2 overflow-hidden rounded-xl border bg-popover p-1 text-popover-foreground shadow-float animate-in fade-in-0 slide-in-from-bottom-1">
          {items.map((s, i) => (
            <div
              key={s.value}
              role="option"
              id={`${listId}-${i}`}
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] aria-selected:bg-accent"
            >
              {s.icon && <span className="text-muted-foreground [&_svg]:size-4">{s.icon}</span>}
              <span className="font-mono">{trigger?.kind}{s.label ?? s.value}</span>
              {s.description && <span className="truncate text-xs text-muted-foreground">{s.description}</span>}
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3 pt-3">
          {files.map((f, i) => (
            <span key={i} className="inline-flex max-w-56 items-center gap-1.5 rounded-lg border bg-muted/50 py-1 pl-2.5 pr-1 text-xs">
              <Paperclip className="size-3 shrink-0 text-muted-foreground" />
              <span className="truncate">{f.name}</span>
              <span className="shrink-0 text-muted-foreground">{formatBytes(f.size)}</span>
              <IconButton label={`移除 ${f.name}`} className="size-5" onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}>
                <X />
              </IconButton>
            </span>
          ))}
        </div>
      )}
      <textarea
        ref={ta}
        value={value}
        rows={1}
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={hint}
        aria-label={placeholder}
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listId : undefined}
        aria-activedescendant={menuOpen ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          setValue(e.target.value);
          setTrigger(findTrigger(e.target.value, e.target.selectionStart));
        }}
        onSelect={(e) => setTrigger(findTrigger(e.currentTarget.value, e.currentTarget.selectionStart))}
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault();
            addFiles(e.clipboardData.files);
          }
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (menuOpen) {
            if (e.key === "ArrowDown") return (e.preventDefault(), setActive((a) => (a + 1) % items.length));
            if (e.key === "ArrowUp") return (e.preventDefault(), setActive((a) => (a - 1 + items.length) % items.length));
            if (e.key === "Enter" || e.key === "Tab") return (e.preventDefault(), pick(items[active]));
            if (e.key === "Escape") return (e.preventDefault(), setTrigger(null));
          }
          if (e.key === "Escape" && vState !== "idle") {
            e.preventDefault();
            setVoice("idle");
          } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          } else if (e.key === "Escape" && busy && onStop) {
            e.preventDefault();
            onStop();
          }
        }}
        className={cn(
          "block w-full resize-none bg-transparent px-4 pt-3 pb-1 text-sm leading-6 outline-none placeholder:text-muted-foreground/80 disabled:cursor-not-allowed scrollbar-thin",
          collapsed ? "order-2 min-w-0 flex-1 px-1.5 py-1.5 text-[15px] whitespace-nowrap" : "min-h-12",
        )}
        style={{ maxHeight }}
      />
      <div className={cn("flex min-w-0 items-center gap-0.5 px-2 pb-2 transition-[padding] duration-300 ease-out motion-reduce:transition-none", vState !== "idle" && "pb-7", collapsed && "contents")}>
        {addButton ? (
          <span className={cn("flex shrink-0", collapsed && "order-1")}>{typeof addButton === "function" ? addButton(() => fileInput.current?.click()) : addButton}</span>
        ) : attachments && (
          <IconButton label="添加文件等" className={cn("size-8 shrink-0 rounded-full text-muted-foreground [&_svg]:size-[18px]", collapsed && "order-1 size-9 bg-muted/70")} onClick={() => fileInput.current?.click()} disabled={disabled}>
            <Plus />
          </IconButton>
        )}
        {attachments && <input ref={fileInput} type="file" multiple accept={accept} hidden onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />}
        {!collapsed && toolbar}
        <div className={cn("ml-auto flex shrink-0 items-center gap-1", collapsed && "order-3 ml-0")}>
          {(!collapsed || byContent) && status}
          {showVoice ? (
            <VoiceButton
              listening={vState !== "idle"}
              onListeningChange={(on) => setVoice(on ? "listening" : "idle")}
              muted={muted}
              onMutedChange={setMuted}
              labels={{ start: "语音输入", stop: "结束语音", mute: "静音麦克风", unmute: "打开麦克风", ...voice?.labels }}
              buttonClassName={cn("size-8 border-transparent bg-muted text-foreground/80 hover:bg-accent [&_svg]:size-4", collapsed && "size-9")}
              className="[--hx-voice-gap:0.25rem]"
            />
          ) : busy ? (
            <button type="button" aria-label="停止 (Esc)" title="停止 (Esc)" onClick={onStop} disabled={!onStop} className={cn("grid place-items-center rounded-full transition-transform duration-150 active:scale-95 disabled:opacity-40", submitLook)}>
              <Square className="size-2.5 fill-current" />
            </button>
          ) : idleAction && !canSend ? (
            idleAction
          ) : (
            <button type="button" aria-label="发送 (Enter)" title="发送 (Enter) · 换行 (Shift+Enter)" onClick={submit} disabled={!canSend} className={cn("grid place-items-center rounded-full transition-[transform,background-color] duration-150 active:scale-95", submitLook)}>
              <ArrowUp className="size-4" strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
  if (!voice) return body;
  return (
    <VoiceWave
      state={vState}
      level={level}
      stream={voice.level === undefined ? voice.stream : undefined}
      gain={voice.gain}
      palette={voice.palette}
      speed={voice.speed}
      intensity={voice.intensity}
      density={voice.density}
      spread={voice.spread}
      origin="96% 100%"
      className={cn("rounded-[1.25rem] bg-card", collapsed && "rounded-[1.75rem]")}
    >
      {body}
    </VoiceWave>
  );
}
