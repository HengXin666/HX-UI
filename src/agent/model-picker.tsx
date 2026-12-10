"use client";
/**
 * Agent 客户端 + 模型选择 (菜单对标 T3 Code 的 ProviderModelPicker / ModelPickerContent), 放在 PromptInput 的 status:
 *   触发器  [Agent 图标] 模型名 [强度徽标] ⌄
 *   宽屏    弹层左边一列 (收藏与最近, 各 Agent), 右边搜索 + 分组模型 (组头吸顶, 星标收藏), 底部推理强度或快捷键说明
 *   手机    sheet: 底部弹层, 单列逐级进入 (收藏与最近 + Agent 列表 -> 它的模型), 搜索仍跨全部 Agent
 * 收藏与最近由调用方存 (favorites / recents / onToggleFavorite), 组件不碰存储; 数据层在 model/model-picks.ts.
 * 强度默认在 EffortControl 里单独调 (Codex 的做法), effort="inline" 时放进弹层底部.
 */
import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Search, Star } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { effortsOf, findModel, modelName, resolveModelSelection, type AgentClientOption, type AgentModelSelection } from "./model/models";
import { modelPickSections, modelPickTabs, PICKS_TAB, pickKey, stepPickTab, type ModelPickRef, type ModelPickRow } from "./model/model-picks";
import { ComposerSheet } from "./composer";
import { EffortBadge, EffortTrack } from "./effort-track";
import { optionId, PickList } from "./model-picker-list";

export interface AgentModelPickerProps {
  clients: readonly AgentClientOption[];
  /** 选中的客户端 / 模型; 换模型时 effort 吸附到新模型支持的档位 */
  value: AgentModelSelection;
  onValueChange: (v: AgentModelSelection) => void;
  disabled?: boolean;
  /** 受控打开 (快捷键直接打开时用); 不给就自己管 */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 每次打开时调用 (预读其余 Agent 的模型等) */
  onOpen?: () => void;
  /** 手机: 底部弹层, 单列逐级进入 */
  sheet?: boolean;
  /** 收藏的模型; 给了 favorites / recents / onToggleFavorite 之一, 左栏第一项就是 "收藏与最近" */
  favorites?: readonly ModelPickRef[];
  /** 最近用过的模型, 新的在前 (pushRecentPick 可以帮着维护) */
  recents?: readonly ModelPickRef[];
  /** 点星标; 给了才出星标 */
  onToggleFavorite?: (ref: ModelPickRef, favorite: boolean) => void;
  /** 打开选择器的快捷键文案 ("⌘⇧M"), 进触发器的 aria-label 与悬停提示 */
  shortcut?: string;
  /** 推理强度: separate (默认) 在 EffortControl 里单独调; inline 放进弹层底部, 触发器带强度徽标 */
  effort?: "separate" | "inline";
  /** 弹层对齐, 默认 end (控件栏右边) */
  align?: "start" | "center" | "end";
  /** 紧凑: 触发器的模型名截得更短 */
  compact?: boolean;
  className?: string;
}

export function AgentModelPicker(props: AgentModelPickerProps) {
  const { clients, value, disabled, open: openProp, defaultOpen = false, onOpenChange, onOpen, sheet, shortcut, effort = "separate", align = "end", compact, className } = props;
  const [own, setOwn] = React.useState(defaultOpen);
  const open = openProp ?? own;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const latestOnOpen = React.useRef(onOpen);
  latestOnOpen.current = onOpen;
  React.useEffect(() => {
    if (open) latestOnOpen.current?.();
  }, [open]);

  const { client, model } = findModel(clients, value.client, value.model);
  const name = model ? modelName(model) : value.model || "选择模型";
  const full = client ? `${client.name} · ${name}` : name;
  const badge = effort === "inline" && value.effort && effortsOf(model).length > 0;
  const trigger = (
    <button
      type="button"
      data-slot="model-picker"
      data-state={open ? "open" : "closed"}
      data-agent={client?.id}
      disabled={disabled}
      aria-label={`选择 Agent 与模型, 当前 ${full}${shortcut ? ` (${shortcut})` : ""}`}
      title={shortcut ? `${full} (${shortcut})` : full}
      onClick={sheet ? () => setOpen(true) : undefined}
      className={cn(
        "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 data-[state=open]:bg-accent data-[state=open]:text-foreground [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
    >
      {client?.icon && <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-3.5">{client.icon}</span>}
      <span className={cn("min-w-0 truncate text-foreground/90", compact ? "max-w-[7.5rem]" : "max-w-44")}>{name}</span>
      {badge && value.effort && <EffortBadge effort={value.effort} className="shrink-0" />}
      <ChevronDown aria-hidden className="shrink-0 opacity-60" />
    </button>
  );
  const body = <PickerBody {...props} effort={effort} sheet={!!sheet} onDone={() => setOpen(false)} />;

  if (sheet)
    return (
      <>
        {trigger}
        <ComposerSheet open={open} onOpenChange={setOpen} title="选择模型" maxHeight="88dvh">
          {open && body}
        </ComposerSheet>
      </>
    );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side="top"
        align={align}
        sideOffset={8}
        collisionPadding={12}
        aria-label="Agent 客户端与模型"
        className="w-[min(36rem,calc(100vw-1.5rem))] overflow-hidden p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {body}
      </PopoverContent>
    </Popover>
  );
}

const TAB_BTN = "flex h-8 min-w-0 shrink-0 items-center gap-2 rounded-md px-2 text-left text-xs transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring";
const AGENT_ROW = "flex min-h-11 w-full min-w-0 items-center gap-3 rounded-md px-3 text-left text-[15px] transition-colors duration-150 active:bg-accent disabled:opacity-50";

type BodyProps = AgentModelPickerProps & { sheet: boolean; effort: "separate" | "inline"; onDone: () => void };

function PickerBody({ clients, value, onValueChange, favorites = [], recents = [], onToggleFavorite, sheet, effort, onDone }: BodyProps) {
  const withPicks = !!onToggleFavorite || favorites.length + recents.length > 0;
  const tabs = React.useMemo(() => modelPickTabs(clients, withPicks), [clients, withPicks]);
  const [tab, setTab] = React.useState(() => (withPicks && favorites.length + recents.length > 0 ? PICKS_TAB : clients.some((c) => c.id === value.client) ? value.client : (tabs[0] ?? PICKS_TAB)));
  const [drill, setDrill] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const search = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();
  const listTab = sheet ? (drill ?? PICKS_TAB) : tab;
  const sections = React.useMemo(() => modelPickSections(clients, { tab: listTab, query, favorites, recents }), [clients, listTab, query, favorites, recents]);
  const flat = React.useMemo(() => sections.flatMap((s) => s.rows), [sections]);
  const curKey = pickKey(value);
  const atRoot = sheet && !drill && !query;

  // 换标签 / 搜索词时: 没有搜索词落到当前模型那一行, 否则第一行
  React.useEffect(() => {
    setActive(query.trim() ? 0 : Math.max(0, flat.findIndex((r) => r.key === curKey)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listTab, query]);
  React.useEffect(() => {
    document.getElementById(optionId(listId, active))?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const choose = (r: ModelPickRow) => {
    if (r.client.unavailable || r.model.disabled) return;
    const next = resolveModelSelection(clients, { client: r.client.id, model: r.model.id, effort: value.effort });
    if (next) onValueChange(next);
    onDone();
  };
  const toggle = onToggleFavorite && ((r: ModelPickRow) => onToggleFavorite({ client: r.client.id, model: r.model.id }, !r.favorite));
  const go = (t: string) => {
    setQuery("");
    setTab(t);
    search.current?.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest("[role=slider]")) return;
    const mod = e.metaKey || e.ctrlKey;
    const inSearch = t === search.current;
    const side = !query && !mod && !e.altKey && !e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight");
    const jump = mod && e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown");
    if (!sheet && (side || jump)) {
      e.preventDefault();
      go(stepPickTab(tabs, tab, e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1));
    } else if (!mod && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      if (flat.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (inSearch && e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const r = flat[active];
      if (r) choose(r);
    } else if (inSearch && sheet && drill && !query && e.key === "Backspace") {
      setDrill(null);
    } else if (!inSearch && e.key.length === 1 && !mod && !e.altKey) {
      // 焦点在左栏 / 星标上时打字也进搜索框
      search.current?.focus();
    }
  };

  const empty = query.trim() ? `没有匹配 "${query.trim()}" 的模型` : listTab === PICKS_TAB ? (onToggleFavorite ? "还没有收藏或最近用过的模型, 点模型右边的星标收藏" : "还没有最近用过的模型") : "这个 Agent 没有公布模型";
  const { model: curModel } = findModel(clients, value.client, value.model);
  const levels = effortsOf(curModel);

  const searchBox = (
    <label className={cn("flex shrink-0 items-center gap-2 border-b px-3", sheet ? "h-11" : "h-10")}>
      <Search aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      <input
        ref={search}
        autoFocus={!sheet}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="搜索全部 Agent 的模型"
        aria-label="搜索全部 Agent 的模型"
        aria-controls={listId}
        aria-activedescendant={flat[active] ? optionId(listId, active) : undefined}
        className={cn("min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground", sheet ? "text-base" : "text-[13px]")}
      />
    </label>
  );
  const rows = (
    <div id={listId} role="listbox" aria-label="模型" className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-1 scrollbar-thin", sheet && "max-h-[56dvh]")}>
      <PickList listId={listId} sections={sections} value={value} active={active} sheet={sheet} onActive={setActive} onPick={choose} onToggleFavorite={toggle} />
      {!flat.length && !atRoot && <p className="px-3 py-6 text-center text-xs text-muted-foreground">{empty}</p>}
      {atRoot && (
        <div role="group" aria-label="Agent" className="pb-1">
          <div className="sticky top-0 z-10 bg-popover px-3 pt-1.5 pb-1 text-xs font-medium text-foreground/80">Agent</div>
          {clients.map((c) => (
            <button key={c.id} type="button" disabled={!!c.unavailable} onClick={() => setDrill(c.id)} className={AGENT_ROW}>
              <span className="grid size-5 shrink-0 place-items-center [&_svg]:size-4">{c.icon}</span>
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{c.unavailable ?? `${c.models.length} 个模型`}</span>
              {c.id === value.client && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand" />}
              <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
  const effortBar = effort === "inline" && levels.length > 0 && (
    <div data-slot="model-picker-effort" className="shrink-0 border-t px-3 pt-1 pb-2">
      <EffortTrack levels={levels} value={value.effort} onValueChange={(e) => onValueChange({ ...value, effort: e })} size={sheet ? "lg" : "md"} hint={false} />
    </div>
  );

  if (sheet)
    return (
      <div data-slot="model-picker-sheet" className="flex min-h-0 flex-col" onKeyDown={onKeyDown}>
        {searchBox}
        {drill && !query && (
          <button type="button" onClick={() => setDrill(null)} className="flex h-10 w-full shrink-0 items-center gap-1 px-3 text-sm text-muted-foreground active:bg-accent">
            <ChevronLeft aria-hidden className="size-4" />
            全部 Agent
          </button>
        )}
        {rows}
        {effortBar}
      </div>
    );

  return (
    <div data-slot="model-picker-panel" onKeyDown={onKeyDown} className="flex h-[min(26rem,calc(var(--radix-popover-content-available-height,70dvh)-0.5rem))] min-h-0 max-sm:h-auto max-sm:max-h-[min(32rem,75vh)] max-sm:flex-col">
      <div role="tablist" aria-label="Agent" aria-orientation="vertical" className="flex w-36 shrink-0 flex-col gap-0.5 overflow-y-auto border-r bg-muted/40 p-1 scrollbar-thin max-sm:w-full max-sm:flex-row max-sm:overflow-x-auto max-sm:border-r-0 max-sm:border-b">
        {tabs.map((id) => {
          const c = clients.find((x) => x.id === id);
          const on = !query && id === tab;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              title={c ? (c.unavailable ? `${c.name}: ${c.unavailable}` : c.description) : undefined}
              onClick={() => go(id)}
              className={cn(TAB_BTN, on ? "bg-background text-foreground shadow-xs" : "text-muted-foreground", c?.unavailable && "opacity-60")}
            >
              <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-3.5">{c ? c.icon : <Star />}</span>
              <span className="min-w-0 truncate">{c ? c.name : "收藏与最近"}</span>
              {c?.id === value.client && <span aria-hidden className="ml-auto size-1.5 shrink-0 rounded-full bg-brand max-sm:ml-0" />}
            </button>
          );
        })}
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {searchBox}
        {rows}
        {effortBar}
        <p className="flex h-8 shrink-0 items-center gap-3 border-t px-3 text-[11px] text-muted-foreground max-sm:hidden">
          <span>
            <kbd className="font-mono">↑↓</kbd> 选择
          </span>
          <span>
            <kbd className="font-mono">←→</kbd> 换 Agent
          </span>
          {effort === "separate" && (
            <span className="ml-auto truncate">
              推理强度在输入框里调 <kbd className="font-mono">Alt+,</kbd> / <kbd className="font-mono">Alt+.</kbd>
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
