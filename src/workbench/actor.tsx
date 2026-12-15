// People and agents on issues, plus the small property pill rows and cards share
import * as React from "react";
import { cn } from "@/lib/utils";

export interface ActorAvatarProps extends React.ComponentProps<"span"> {
  /** Display name; its first letter is the fallback and it becomes the accessible label */
  name: string;
  /** Members are round, agents are a rounded square tinted with the brand */
  kind?: "member" | "agent";
  /** Image url; the initial shows while it is missing */
  src?: string;
  /** Edge in px; 20 on rows and cards, 16 in filter chips */
  size?: number;
}

/** A member or agent avatar: image, or the initial on a muted (member) or brand-tinted (agent) ground */
export function ActorAvatar({ name, kind = "member", src, size = 20, className, style, ...props }: ActorAvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      data-slot="actor-avatar"
      data-kind={kind}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-medium uppercase leading-none",
        kind === "agent" ? "rounded-[var(--wb-radius-sm)] bg-wb-pill text-brand ring-1 ring-wb-pill-border ring-inset" : "rounded-full bg-muted text-muted-foreground",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5), ...style }}
      {...props}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : name.trim().charAt(0)}
    </span>
  );
}

/** Dashed ring standing in for an unassigned issue, same footprint as ActorAvatar */
export function UnassignedAvatar({ size = 20, label = "Unassigned", className }: { size?: number; label?: string; className?: string }) {
  return <span role="img" aria-label={label} className={cn("inline-block shrink-0 rounded-full border border-dashed border-muted-foreground/40", className)} style={{ width: size, height: size }} />;
}

export interface PropertyChipProps extends React.ComponentProps<"span"> {
  icon?: React.ReactNode;
}

/** A quiet pill for a project, label or count on rows and cards: micro type on muted at 60% */
export function PropertyChip({ icon, className, children, ...props }: PropertyChipProps) {
  return (
    <span data-slot="property-chip" className={cn("inline-flex max-w-40 shrink-0 items-center gap-1 rounded-full bg-muted/60 px-1.5 py-0.5 text-wb-micro text-muted-foreground", className)} {...props}>
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}
