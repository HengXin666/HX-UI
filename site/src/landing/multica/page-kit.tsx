// Page chrome shared by the landing page's screens: header bar, header buttons, empty state
import * as React from "react";
import { PanelLeft } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useShell } from "./shell";

export function PageHeader({ children, actions, className }: { children?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  const { panel, setPanel } = useShell();
  return (
    <header className={cn("flex h-12 shrink-0 items-center gap-1 border-b px-2 md:px-4", className)}>
      {!panel && (
        <HeaderButton label="显示侧栏" onClick={() => setPanel(true)} className="mr-1">
          <PanelLeft />
        </HeaderButton>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-1">{children}</div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

type BtnProps = React.ComponentProps<"button"> & { label: string; tip?: boolean };

export const HeaderButton = React.forwardRef<HTMLButtonElement, BtnProps>(function HeaderButton({ label, className, children, tip = true, ...rest }, ref) {
  const btn = (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-foreground/80 outline-none transition-colors hover:bg-(--multica-hover) hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-(--multica-selected) aria-pressed:bg-(--multica-selected) [&_svg]:size-[18px]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
  if (!tip) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="rounded-md bg-(--multica-tooltip) px-2 py-1 text-xs text-white [&>span]:hidden">
        {label}
      </TooltipContent>
    </Tooltip>
  );
});

export function EmptyState({ icon, title, hint, action }: { icon: React.ReactNode; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <span className="text-(--multica-faint) [&_svg]:size-10" aria-hidden>{icon}</span>
      <p className="text-sm text-muted-foreground">{title}</p>
      {hint && <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>}
      {action}
    </div>
  );
}

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex max-w-[160px] items-center gap-1 rounded-full bg-muted/60 px-1.5 py-0.5 text-[11px] leading-[15px] text-muted-foreground", className)}>{children}</span>;
}

/** A table header + rows layout used by the team and automation lists */
export function DataTable<T>({ columns, rows, rowHref, rowKey }: { columns: { label: string; width?: string; cell: (r: T) => React.ReactNode }[]; rows: T[]; rowHref: (r: T) => string; rowKey: (r: T) => string }) {
  const tpl = columns.map((c) => c.width ?? "minmax(0,1fr)").join(" ");
  return (
    <div className="mz-scroll min-h-0 flex-1 overflow-auto px-2 md:px-4">
      <div className="min-w-[720px]">
        <div className="grid h-9 items-center gap-3 px-3 text-xs text-muted-foreground" style={{ gridTemplateColumns: tpl }}>
          {columns.map((c) => <span key={c.label} className="truncate">{c.label}</span>)}
        </div>
        {rows.map((r) => (
          <a key={rowKey(r)} href={rowHref(r)} className="grid h-9 items-center gap-3 rounded-lg px-3 text-[13px] hover:bg-(--multica-hover)" style={{ gridTemplateColumns: tpl }}>
            {columns.map((c) => <span key={c.label} className="flex min-w-0 items-center gap-2 truncate">{c.cell(r)}</span>)}
          </a>
        ))}
      </div>
    </div>
  );
}
