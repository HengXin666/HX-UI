"use client";

// Active-filter strip under the page header: one chip per filtered field, Clear at the right
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterBarProps extends React.ComponentProps<"div"> {
  /** Called by the right-aligned Clear; omit to hide it */
  onClear?: () => void;
  clearLabel?: string;
}

/** The strip of FilterChip; renders nothing without chips, so it can stay mounted */
export function FilterBar({ onClear, clearLabel = "Clear", className, children, ...props }: FilterBarProps) {
  if (React.Children.count(children) === 0) return null;
  return (
    <div data-slot="filter-bar" className={cn("flex shrink-0 items-center gap-2 px-4 pb-2", className)} {...props}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</div>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="h-6 shrink-0 rounded-[var(--wb-radius-md)] px-2 text-wb-caption text-muted-foreground outline-none hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {clearLabel}
        </button>
      )}
    </div>
  );
}

export interface FilterChipProps extends React.ComponentProps<"span"> {
  /** Field glyph, 12px */
  icon?: React.ReactNode;
  /** Field name ("Status") */
  label: React.ReactNode;
  /** The operator between field and value; "is" by default, "is not" for a negated filter */
  operator?: React.ReactNode;
  /** Glyphs before the value, such as status icons or stacked avatars */
  valueIcons?: React.ReactNode;
  value: React.ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
}

/** One active filter as a 24px chip on the canvas color with the surface shadow: field, operator, value, remove */
export function FilterChip({ icon, label, operator = "is", valueIcons, value, onRemove, removeLabel = "Remove filter", className, ...props }: FilterChipProps) {
  return (
    <span data-slot="filter-chip" className={cn("flex h-6 max-w-72 shrink-0 items-center gap-1.5 rounded-[var(--wb-radius-md)] bg-background pr-1 pl-2 text-wb-caption shadow-wb-surface", className)} {...props}>
      <span className="flex shrink-0 items-center gap-1 text-muted-foreground [&_svg]:size-3">
        {icon}
        <span>{label}</span>
      </span>
      <span className="shrink-0 text-muted-foreground">{operator}</span>
      <span className="flex min-w-0 items-center gap-1">
        {valueIcons && <span className="flex shrink-0 items-center -space-x-1">{valueIcons}</span>}
        <span className="truncate font-medium">{value}</span>
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={removeLabel}
          onClick={onRemove}
          className="flex size-4 shrink-0 items-center justify-center rounded-[var(--wb-radius-sm)] text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <X size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
