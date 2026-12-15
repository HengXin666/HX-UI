"use client";

import * as React from "react";
import { History, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChatChip {
  id: string;
  title: string;
  /** Agent avatar or initials node */
  avatar?: React.ReactNode;
  /** The agent is replying: a live dot replaces nothing, it sits after the title */
  live?: boolean;
}

export interface ChatDockProps extends React.ComponentProps<"footer"> {
  /** Recent chats as chips on the left */
  chips?: readonly ChatChip[];
  onOpenChip?: (id: string) => void;
  /** Ask button: product mark and label ("Ask Northwind") */
  askIcon: React.ReactNode;
  askLabel: string;
  onAsk?: () => void;
  onHistory?: () => void;
}

const dockButton =
  "inline-flex h-6 items-center gap-1.5 rounded-[var(--wb-radius-md)] px-2 text-wb-caption text-muted-foreground outline-none transition-colors duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** Status bar under the frame: recent chat chips, then the ask button and chat history at the right; 32px tall on the shell color */
export function ChatDock({ chips = [], onOpenChip, askIcon, askLabel, onAsk, onHistory, className, ...props }: ChatDockProps) {
  return (
    <footer aria-label="Status bar" className={cn("flex h-8 shrink-0 items-center gap-4 pr-[18px] pl-3", className)} {...props}>
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
        {chips.map((c) => (
          <button key={c.id} type="button" onClick={() => onOpenChip?.(c.id)} className={cn(dockButton, "max-w-56 border border-wb-surface-border bg-wb-surface text-foreground shadow-wb-surface")}>
            {c.avatar && <span className="flex size-4 shrink-0 overflow-hidden rounded-full">{c.avatar}</span>}
            <span className="truncate">{c.title}</span>
            {c.live && <span aria-label="Replying" className="size-1.5 shrink-0 animate-pulse rounded-full bg-brand" />}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-0.5">
        <button type="button" onClick={onAsk} className={dockButton}>
          {askIcon}
          <span>{askLabel}</span>
        </button>
        <button type="button" aria-label="Chat history" onClick={onHistory} className={cn(dockButton, "w-6 justify-center px-0")}>
          <History size={14} aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}

/** Compact replacement for the dock: a 40px round raised-surface button 8px from the bottom right, floating shadow */
export function ChatLauncher({ className, "aria-label": label = "Ask", ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn("fixed right-2 bottom-2 z-[var(--wb-z-popover)] flex size-10 items-center justify-center rounded-full bg-wb-surface-raised text-muted-foreground shadow-[0_0_0_1px_var(--wb-surface-border),var(--wb-shadow-float)] outline-none transition-colors duration-[var(--wb-dur-fast)] hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", className)}
      {...props}
    >
      <MessageCircle size={20} aria-hidden="true" />
    </button>
  );
}
