"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { wbIconButton } from "./classes";
import { SidebarToggle, useWorkbenchPortal } from "./shell";

/** 48px page header: 16px inline padding, 8px gaps, bottom border; starts with the sidebar toggle whenever the panel is closed */
export function PageHeader({ className, children, ...props }: React.ComponentProps<"header">) {
  return (
    <TooltipPrimitive.Provider delayDuration={500} skipDelayDuration={300}>
      <header className={cn("flex h-12 shrink-0 items-center gap-2 border-b border-border px-4", className)} {...props}>
        <SidebarToggle />
        {children}
      </header>
    </TooltipPrimitive.Provider>
  );
}

/** Left part of the header after the toggle: view picker and filter, 4px apart, taking the free width */
export function HeaderMain({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 flex-1 items-center gap-1 self-stretch", className)} {...props} />;
}

/** Right-hand controls, 4px apart */
export function HeaderActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("ml-auto flex shrink-0 items-center gap-1", className)} {...props} />;
}

export interface ViewPickerProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  label: string;
}

/** Page title as a menu trigger: 16px muted icon, medium label, 12px chevron, 28px tall */
export function ViewPicker({ icon, label, className, ...props }: ViewPickerProps) {
  return (
    <h1 className="flex min-w-0">
      <button
        type="button"
        className={cn("inline-flex h-7 min-w-0 items-center gap-2 rounded-[var(--wb-radius-md)] border border-transparent px-2 text-wb-body font-medium outline-none transition-colors duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-wb-surface-hover", className)}
        {...props}
      >
        {icon && <span className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">{icon}</span>}
        <span className="truncate text-foreground">{label}</span>
        <ChevronDown size={12} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      </button>
    </h1>
  );
}

export interface HeaderIconButtonProps extends React.ComponentProps<"button"> {
  icon: React.ReactNode;
  label: string;
  /** Tooltip text; defaults to the label */
  tip?: string;
  /** Render the tooltip open (screenshots, docs) */
  tipOpen?: boolean;
  /** 30px wide filter style with label-size text instead of the 28px square */
  wide?: boolean;
}

/** Header icon button with a tooltip below it */
export const HeaderIconButton = React.forwardRef<HTMLButtonElement, HeaderIconButtonProps>(function HeaderIconButton({ icon, label, tip, tipOpen, wide, className, ...props }, ref) {
  return (
    <TooltipPrimitive.Root open={tipOpen}>
      <TooltipPrimitive.Trigger asChild>
        <button ref={ref} type="button" aria-label={label} className={cn(wbIconButton, wide && "w-[30px] gap-1.5 px-1.5 text-wb-label", className)} {...props}>
          {icon}
        </button>
      </TooltipPrimitive.Trigger>
      <WbTooltipContent>{tip ?? label}</WbTooltipContent>
    </TooltipPrimitive.Root>
  );
});

/** Tooltip body of the workbench: 24px tall, 8px radius, tooltip fill and shadow, caption text, 6px from its trigger */
export function WbTooltipContent({ className, children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  const container = useWorkbenchPortal();
  return (
    <TooltipPrimitive.Portal container={container}>
      <TooltipPrimitive.Content
        side="bottom"
        sideOffset={6}
        className={cn(
          "z-[var(--wb-z-popover)] flex h-6 items-center rounded-[var(--wb-radius-lg)] bg-wb-tooltip px-2.5 font-sans text-wb-caption text-wb-tooltip-foreground shadow-wb-tooltip data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0",
          className,
        )}
        {...props}
      >
        {children}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export interface WorkingAgent {
  name: string;
  avatar?: string;
}

export interface AgentsWorkingPillProps extends React.ComponentProps<"button"> {
  agents: readonly WorkingAgent[];
  /** Overlapping avatars shown before the count */
  max?: number;
}

/** Live "N agents working" pill: brand-tinted fill and border, stacked 20px avatars ringed in the canvas color, label-size count */
export function AgentsWorkingPill({ agents, max = 3, className, ...props }: AgentsWorkingPillProps) {
  const n = agents.length;
  return (
    <button
      type="button"
      aria-label={`${n} agent${n === 1 ? "" : "s"} working`}
      className={cn("inline-flex h-7 items-center gap-1 rounded-[var(--wb-radius-md)] border border-wb-pill-border bg-wb-pill [background-clip:padding-box] px-2.5 text-wb-label font-medium text-foreground outline-none transition-colors duration-[var(--wb-dur-micro)] ease-wb-out max-md:h-8 max-md:px-2 focus-visible:ring-[3px] focus-visible:ring-ring/50", className)}
      {...props}
    >
      <span className="flex -space-x-1.5">
        {agents.slice(0, max).map((a) => (
          <span key={a.name} className="relative flex size-5 overflow-hidden rounded-full bg-muted ring-2 ring-wb-canvas">
            {a.avatar ? <img src={a.avatar} alt="" className="size-full object-cover" /> : <span className="m-auto text-[9px] font-medium text-muted-foreground">{a.name.slice(0, 2).toUpperCase()}</span>}
          </span>
        ))}
      </span>
      <span className="tabular-nums">{n}</span>
    </button>
  );
}
