// Building blocks shared by every side panel of the landing page
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function PanelFrame({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-full w-[280px] shrink-0 flex-col overflow-hidden border-r bg-background">
      <div className="flex h-12 shrink-0 items-center gap-1 pr-2.5 pl-5">
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h2>
        {actions}
      </div>
      <div className="mz-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4 [mask-image:linear-gradient(black_0%,black_calc(100%-24px),transparent_100%)]">
        {children}
      </div>
    </div>
  );
}

export function PanelSection({ title, actions, children, first, collapsible = true }: { title: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; first?: boolean; collapsible?: boolean }) {
  const [open, setOpen] = React.useState(true);
  return (
    <section className={first ? "" : "mt-5"}>
      <div className="group/section flex h-7 items-center gap-1 pr-1 pl-3">
        <h3 className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">
          {collapsible ? (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-mx-1 flex max-w-full items-center gap-1 rounded-md px-1 outline-none hover:text-foreground">
              <span className="truncate">{title}</span>
              <ChevronDown className={cn("size-3.5 shrink-0 opacity-0 transition-[rotate,opacity] group-hover/section:opacity-100", !open && "-rotate-90 opacity-100")} />
            </button>
          ) : (
            title
          )}
        </h3>
        {actions}
      </div>
      {open && <div className="mt-0.5 flex flex-col gap-px">{children}</div>}
    </section>
  );
}

export function PanelIconButton({ label, onClick, children, href }: { label: string; onClick?: () => void; children: React.ReactNode; href?: string }) {
  const c = "inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-(--multica-hover) hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3.5";
  if (href)
    return (
      <a href={href} aria-label={label} className={c}>
        {children}
      </a>
    );
  return (
    <button type="button" aria-label={label} onClick={onClick} className={c}>
      {children}
    </button>
  );
}

export function NavRow({ href, active, icon, children, meta, onClick, muted }: { href: string; active?: boolean; icon?: React.ReactNode; children: React.ReactNode; meta?: React.ReactNode; onClick?: () => void; muted?: boolean }) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-8 min-w-0 items-center gap-2.5 rounded-lg px-3 text-sm outline-none transition-colors hover:bg-(--multica-hover) focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-(--multica-selected) aria-[current=page]:font-medium",
        muted ? "text-muted-foreground" : "text-foreground/85",
      )}
    >
      {icon && <span className="inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg:not([class*=size-])]:size-4">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {meta && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{meta}</span>}
    </a>
  );
}

export function MoreRow({ count, open, onToggle }: { count: number; open: boolean; onToggle: () => void }) {
  if (count <= 0) return null;
  return (
    <button type="button" onClick={onToggle} className="flex h-8 items-center rounded-lg pl-[38px] text-left text-xs text-foreground/70 hover:bg-(--multica-hover)">
      {open ? "收起" : `再显示 ${count} 项...`}
    </button>
  );
}
