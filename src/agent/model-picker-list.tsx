"use client";
/** AgentModelPicker 右栏 (手机弹层同用): 吸顶组头, 模型行, 星标 */
import { Check, Clock, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { effortsOf, modelName, type AgentModelSelection } from "./model/models";
import type { ModelPickRow, ModelPickSection } from "./model/model-picks";
import { formatTokens } from "./parts/format";
import { EffortBars } from "./effort-control";

export const optionId = (listId: string, i: number) => `${listId}-${i}`;

export function PickSectionHead({ section, sheet }: { section: ModelPickSection; sheet: boolean }) {
  const icon = section.kind === "favorites" ? <Star /> : section.kind === "recents" ? <Clock /> : section.client?.icon;
  const c = section.client;
  return (
    <div
      data-slot="model-picker-group-head"
      className={cn("sticky top-0 z-10 flex min-w-0 items-center gap-1.5 bg-popover px-2 pt-1.5 pb-1 text-[11px] text-muted-foreground [&_svg]:size-3", sheet && "px-3 text-xs")}
    >
      {icon && <span className="grid size-3.5 shrink-0 place-items-center">{icon}</span>}
      <span className="shrink-0 font-medium text-foreground/80">{section.title}</span>
      {c && section.kind !== "pinned" && (c.unavailable ? <span className="truncate text-warning">{c.unavailable}</span> : c.description && <span className="truncate">{c.description}</span>)}
    </div>
  );
}

export interface PickRowProps {
  row: ModelPickRow;
  id: string;
  value: AgentModelSelection;
  active: boolean;
  sheet: boolean;
  onActive: () => void;
  onPick: () => void;
  onToggleFavorite?: () => void;
}

export function PickRow({ row, id, value, active, sheet, onActive, onPick, onToggleFavorite }: PickRowProps) {
  const { client, model, favorite } = row;
  const name = modelName(model);
  const selected = client.id === value.client && model.id === value.model;
  const off = !!client.unavailable || !!model.disabled;
  const lv = effortsOf(model).filter((l) => l !== "off");
  const full = `${client.name} · ${name}${name === model.id ? "" : ` (${model.id})`}`;
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={off || undefined}
      data-active={active || undefined}
      onMouseMove={active ? undefined : onActive}
      onClick={onPick}
      className={cn(
        "group/row flex min-w-0 scroll-mt-8 cursor-pointer items-center gap-2.5 rounded-md px-2",
        sheet ? "min-h-11 px-3 text-[15px]" : "min-h-9 py-1",
        active && "bg-accent",
        off && "cursor-not-allowed opacity-50",
      )}
    >
      <span className="grid size-4 shrink-0 place-items-center text-muted-foreground [&_svg]:size-3.5">{client.icon}</span>
      <span className="flex min-w-0 flex-1 flex-col" title={full}>
        <span className={cn("flex min-w-0 items-center gap-1.5", !sheet && "text-[13px]")}>
          <span className="truncate">{name}</span>
          {model.badge && <span className="shrink-0 rounded border px-1 text-[10px] leading-4 text-muted-foreground">{model.badge}</span>}
        </span>
        {model.description && <span className={cn("truncate text-muted-foreground", sheet ? "text-xs" : "text-[11px]")}>{model.description}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground tabular">
        {model.contextWindow && <span className="max-sm:hidden">{formatTokens(model.contextWindow)}</span>}
        {lv.length > 0 ? (
          <span title={`推理强度 ${lv.length} 档`}>
            <EffortBars count={lv.length} filled={lv.length} className="opacity-60" />
          </span>
        ) : (
          <span className="text-[10px] opacity-70">不推理</span>
        )}
      </span>
      <span className="grid size-4 shrink-0 place-items-center">{selected && <Check aria-hidden className="size-3.5 text-brand" />}</span>
      {onToggleFavorite && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={favorite ? `取消收藏 ${name}` : `收藏 ${name}`}
          aria-pressed={favorite}
          title={favorite ? "取消收藏" : "收藏"}
          onPointerDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className={cn(
            "-mr-1 grid shrink-0 place-items-center rounded transition-[opacity,color] duration-150 hover:bg-foreground/10 [&_svg]:size-3.5",
            sheet ? "size-9" : "size-6",
            favorite ? "text-warning" : "text-muted-foreground opacity-0 group-hover/row:opacity-100 group-data-[active]/row:opacity-100 [@media(hover:none)]:opacity-100",
          )}
        >
          <Star aria-hidden className={cn(favorite && "fill-current")} />
        </button>
      )}
    </div>
  );
}

export interface PickListProps {
  listId: string;
  sections: readonly ModelPickSection[];
  value: AgentModelSelection;
  active: number;
  sheet: boolean;
  onActive: (i: number) => void;
  onPick: (row: ModelPickRow) => void;
  onToggleFavorite?: (row: ModelPickRow) => void;
}

/** 分组的模型行; 行号跨组连续, 与 aria-activedescendant 对上 */
export function PickList({ listId, sections, value, active, sheet, onActive, onPick, onToggleFavorite }: PickListProps) {
  let i = -1;
  return (
    <>
      {sections.map((s) => (
        <div key={s.id} role="group" aria-label={s.title} className="pb-1">
          <PickSectionHead section={s} sheet={sheet} />
          {s.rows.map((r) => {
            const n = ++i;
            return (
              <PickRow
                key={r.key}
                row={r}
                id={optionId(listId, n)}
                value={value}
                active={n === active}
                sheet={sheet}
                onActive={() => onActive(n)}
                onPick={() => onPick(r)}
                onToggleFavorite={onToggleFavorite && (() => onToggleFavorite(r))}
              />
            );
          })}
        </div>
      ))}
    </>
  );
}
