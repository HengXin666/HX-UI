"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpacePanelProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** Space name in the 48px panel header ("Work") */
  title: React.ReactNode;
  /** Controls at the header's right edge */
  actions?: React.ReactNode;
}

/** The second column of the nav: header plus a scrolling stack of sections; it fills the aside in the frame or the card in the drawer */
export function SpacePanel({ title, actions, className, children, ...props }: SpacePanelProps) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const [fade, setFade] = React.useState(false);
  React.useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => setFade(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);
  return (
    <div data-slot="space-panel" className={cn("flex min-h-0 flex-1 flex-col text-wb-body", className)} {...props}>
      <div className="flex h-12 shrink-0 items-center gap-1 pr-2.5 pl-5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h2 className="truncate text-wb-title-sm font-semibold">{title}</h2>
        </div>
        {actions}
      </div>
      {/* a 24px fade at the bottom edge while more rows sit below it */}
      <div ref={scroller} data-fade={fade ? "end" : undefined} className="min-h-0 flex-1 overflow-y-auto scrollbar-none data-[fade=end]:[mask-image:linear-gradient(to_bottom,#000_calc(100%-24px),transparent)]">
        <div className="px-2 pb-4">{children}</div>
      </div>
    </div>
  );
}

export interface PanelSectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Section title; a string gets the collapse toggle, a node (the inbox tabs) is drawn as is */
  title: React.ReactNode;
  /** Header buttons at the right; hover-only ones carry `data-reveal` */
  actions?: React.ReactNode;
  defaultOpen?: boolean;
}

/** A titled group of rows; sections after the first sit 20px lower */
export function PanelSection({ title, actions, defaultOpen = true, className, children, ...props }: PanelSectionProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <section className={cn("group/section [&+&]:mt-5", className)} {...props}>
      <div className="flex h-7 items-center gap-1 pr-1 pl-3">
        {typeof title === "string" ? (
          <h3 className="flex min-w-0 flex-1 text-wb-caption font-medium text-muted-foreground">
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-mx-1 flex items-center gap-1 rounded-[var(--wb-radius-md)] px-1 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <span>{title}</span>
              <ChevronDown size={14} aria-hidden="true" className={cn("opacity-0 transition-[opacity,transform] duration-[var(--wb-dur-fast)] group-hover/section:opacity-100", !open && "-rotate-90")} />
            </button>
          </h3>
        ) : (
          <div className="flex min-w-0 flex-1 items-center">{title}</div>
        )}
        {actions && <div className="relative flex items-center gap-1">{actions}</div>}
      </div>
      {open && <div>{children}</div>}
    </section>
  );
}

/** List wrapper for rows; 1px between rows */
export function PanelList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("[&>li:not(:last-child)]:mb-px", className)} {...props} />;
}

export interface PanelRowProps extends Omit<React.ComponentProps<"li">, "title"> {
  /** 14px status glyph or 16px icon left of the title */
  leading?: React.ReactNode;
  title: React.ReactNode;
  href?: string;
  /** Selected row: surface-selected fill, foreground title */
  active?: boolean;
  /** Unread inbox row: medium-weight foreground title and a 6px brand dot */
  unread?: boolean;
  /** Read rows dim their title to the muted foreground */
  dimmed?: boolean;
  /** Text right of the title (inbox age), faint caption */
  meta?: React.ReactNode;
  /** Slot inside the link after the title (the 16px agent activity dot of a pinned issue) */
  trailing?: React.ReactNode;
  /** Buttons shown on hover over the row's right end (snooze, archive, unpin) */
  hoverActions?: React.ReactNode;
  /** Extra right padding for rows whose hover action sits outside the link */
  padEnd?: "sm" | "md" | "lg";
}

const PAD_END = { sm: "pr-2", md: "pr-3", lg: "pr-8" } as const;

/** A 32px nav row: 8px radius, 6px block padding, 10px gaps, body text */
export function PanelRow({ leading, title, href, active, unread, dimmed, meta, trailing, hoverActions, padEnd = "md", className, ...props }: PanelRowProps) {
  return (
    <li className={cn("group/row relative", className)} {...props}>
      <div
        className={cn(
          "relative flex h-8 items-center gap-2.5 rounded-[var(--wb-radius-lg)] py-1.5 pl-3 text-wb-body text-muted-foreground transition-colors duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover",
          PAD_END[padEnd],
          active && "bg-wb-surface-selected text-wb-surface-selected-foreground hover:bg-wb-surface-selected",
        )}
      >
        {leading}
        <a href={href} aria-current={active ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-2.5 outline-none">
          <span className={cn("min-w-0 flex-1 truncate", dimmed ? "text-muted-foreground" : "text-foreground", unread && "font-medium")}>{title}</span>
          {meta !== undefined && <span className="shrink-0 text-wb-caption text-wb-faint tabular-nums group-hover/row:invisible">{meta}</span>}
          {unread && <span aria-label="Unread" className="size-1.5 shrink-0 rounded-full bg-brand group-hover/row:invisible" />}
          {trailing}
        </a>
        {hoverActions && <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5 opacity-0 transition-opacity duration-[var(--wb-dur-fast)] group-hover/row:opacity-100 focus-within:opacity-100">{hoverActions}</div>}
      </div>
    </li>
  );
}

/** 20px icon button for row and section hover actions */
export function PanelIconButton({ label, children, className, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button type="button" aria-label={label} className={cn("flex size-5 items-center justify-center rounded-[var(--wb-radius-md)] text-muted-foreground outline-none hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", className)} {...props}>
      {children}
    </button>
  );
}

/** Row-height caption link indented to the titles ("Show 17 more...", "All views") */
export function PanelMore({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <button type="button" className={cn("flex h-8 w-full items-center gap-2.5 rounded-[var(--wb-radius-lg)] py-1.5 pr-3 pl-[38px] text-left text-wb-caption text-muted-foreground outline-none transition-colors duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", className)} {...props}>
      {children}
    </button>
  );
}

export interface InboxTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export interface InboxTabsProps {
  tabs: readonly InboxTab[];
  value: string;
  onValueChange?: (id: string) => void;
}

/** Inbox section title: the active tab is a 20px surface-selected pill with its label and brand count, the others collapse to their 14px icon */
export function InboxTabs({ tabs, value, onValueChange }: InboxTabsProps) {
  return (
    <div role="tablist" aria-label="Inbox" className="relative -ml-1.5 flex items-center gap-0.5 text-wb-caption font-medium text-muted-foreground">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={on ? undefined : t.label}
            onClick={() => onValueChange?.(t.id)}
            className={cn("relative flex h-5 items-center rounded-[var(--wb-radius-md)] px-1 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", on && "bg-wb-surface-selected text-foreground")}
          >
            {on ? (
              <>
                <span className="px-0.5">{t.label}</span>
                {t.count !== undefined && <span className="px-0.5 text-brand tabular-nums">{t.count}</span>}
              </>
            ) : (
              t.icon
            )}
          </button>
        );
      })}
    </div>
  );
}
