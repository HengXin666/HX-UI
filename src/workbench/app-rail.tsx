"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** The 56px rail: workspace switcher, quick actions, the top-level spaces and the help / settings / account footer */
export function AppRail({ className, children, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav aria-label="App navigation" className={cn("flex h-full w-14 shrink-0 flex-col items-center pt-[15px] pb-2.5 text-foreground", className)} {...props}>
      {children}
    </nav>
  );
}

export interface RailWorkspaceProps extends React.ComponentProps<"button"> {
  /** One or two letters on the 34px tile */
  initial: string;
}

/** Workspace tile: 34px, raised surface fill, surface border and shadow, 8px radius */
export function RailWorkspace({ initial, className, "aria-label": label = "Switch workspace", ...props }: RailWorkspaceProps) {
  return (
    <button type="button" aria-label={label} className={cn("relative size-[34px] shrink-0 rounded-[var(--wb-radius-lg)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", className)} {...props}>
      <span className="flex size-full items-center justify-center rounded-[var(--wb-radius-lg)] border border-wb-surface-border bg-wb-surface-raised text-wb-body font-semibold shadow-wb-surface">{initial}</span>
    </button>
  );
}

/** Stack of 36px icon buttons under the workspace tile (new issue, search) */
export function RailActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("my-2 flex flex-col gap-1", className)} {...props} />;
}

export interface RailIconButtonProps extends React.ComponentProps<"button"> {
  icon: React.ReactNode;
  label: string;
}

const railIcon =
  "relative flex size-9 items-center justify-center rounded-[var(--wb-radius-lg)] text-muted-foreground outline-none transition-colors duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** 36px rail button with an 18px icon */
export function RailIconButton({ icon, label, className, ...props }: RailIconButtonProps) {
  return (
    <button type="button" aria-label={label} className={cn(railIcon, className)} {...props}>
      {icon}
    </button>
  );
}

/** The spaces list: 48px tiles, 2px apart */
export function RailNav({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("flex flex-col gap-0.5 px-1", className)} {...props} />;
}

export interface RailNavItemProps extends Omit<React.ComponentProps<"a">, "children"> {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  /** Unread count on a brand pill at the tile's top right */
  badge?: number;
}

/** One space: 20px icon over an 11px label; the active tile takes the sidebar accent fill and medium weight */
export function RailNavItem({ icon, label, active, badge, className, ...props }: RailNavItemProps) {
  return (
    <li className="relative size-12 rounded-[var(--wb-radius-xl)]">
      <a
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex size-12 flex-col items-center justify-center gap-1 rounded-[var(--wb-radius-xl)] text-muted-foreground outline-none transition-colors duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
          active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          className,
        )}
        {...props}
      >
        {icon}
        <span className="max-w-full truncate px-0.5 text-[length:var(--wb-text-micro)] leading-[14px]">{label}</span>
        {badge !== undefined && badge > 0 && (
          <span
            aria-label={`${badge} unread`}
            className={cn(
              "absolute top-0 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-[10px] font-medium text-brand-foreground tabular-nums",
              active ? "ring-2 ring-sidebar-accent" : "ring-2 ring-wb-shell",
            )}
          >
            {badge}
          </span>
        )}
      </a>
    </li>
  );
}

/** Bottom group: pushed down, 8px over its first button, 36px buttons 4px apart */
export function RailFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mt-auto flex flex-col gap-1 pt-2", className)} {...props} />;
}

export interface RailAccountProps extends React.ComponentProps<"button"> {
  initial: string;
  src?: string;
}

/** Account button: a 24px round avatar centered in a 36px round hit area */
export function RailAccount({ initial, src, className, "aria-label": label = "Account", ...props }: RailAccountProps) {
  return (
    <button type="button" aria-label={label} className={cn("relative flex size-9 items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", className)} {...props}>
      <span className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-muted text-[10.8px] leading-[16.2px] font-medium">
        {src ? <img src={src} alt="" className="size-full object-cover" /> : initial}
      </span>
    </button>
  );
}
