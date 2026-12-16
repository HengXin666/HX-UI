"use client";

// Issue detail layout: the reading column and the properties sidebar with its collapsible sections
import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DetailLayoutProps extends React.ComponentProps<"div"> {
  /** The properties column; drops under the content below 1024px */
  aside: React.ReactNode;
}

/** Issue page body: a centered reading column (max 720px) and a 280px properties sidebar separated by a hairline */
export function DetailLayout({ aside, className, children, ...props }: DetailLayoutProps) {
  return (
    <div data-slot="detail-layout" className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden", className)} {...props}>
      <div className="min-w-0 flex-1 lg:overflow-y-auto">
        <div className="mx-auto w-full max-w-[720px] px-6 py-6 text-wb-body">{children}</div>
      </div>
      <aside className="shrink-0 border-t border-border py-4 lg:w-[280px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
        <div className="flex flex-col gap-4">{aside}</div>
      </aside>
    </div>
  );
}

export interface PropertySectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  count?: number;
  actions?: React.ReactNode;
  defaultOpen?: boolean;
}

/** A titled block of the sidebar (Properties, Labels, Sub-issues); the title toggles it and the chevron turns */
export function PropertySection({ title, count, actions, defaultOpen = true, className, children, ...props }: PropertySectionProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const id = React.useId();
  return (
    <section data-slot="property-section" className={cn("flow-root", className)} {...props}>
      <div className="mb-1 flex min-w-0 items-center gap-1 pr-2.5 pl-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className={cn(
            "flex h-7 min-w-0 flex-1 items-center gap-1 rounded-[var(--wb-radius-md)] px-[7px] text-wb-label font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            !open && "text-muted-foreground",
          )}
        >
          <span className="truncate">{title}</span>
          <ChevronRight size={12} aria-hidden="true" className={cn("shrink-0 text-wb-faint transition-transform duration-[var(--wb-dur-fast)] ease-wb-out motion-reduce:transition-none", open && "rotate-90")} />
          {count !== undefined && <span className="shrink-0 rounded-[var(--wb-radius-xs)] bg-muted px-1 text-wb-micro font-medium tabular-nums text-muted-foreground">{count}</span>}
        </button>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      <div id={id} hidden={!open} className="px-2">{children}</div>
    </section>
  );
}

/** Label / value grid of a PropertySection; the label column is as wide as its longest label */
export function PropertyList({ className, ...props }: React.ComponentProps<"dl">) {
  return <dl data-slot="property-list" className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-0.5", className)} {...props} />;
}

export interface PropertyRowProps {
  label: React.ReactNode;
  /** The value; a picker trigger passes a button, PropertyValue gives it the row's hover */
  children: React.ReactNode;
}

/** One property: muted label, value in a 28px row */
export function PropertyRow({ label, children }: PropertyRowProps) {
  return (
    <>
      <dt className="truncate px-[7px] text-wb-label text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

export interface PropertyValueProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  /** Draws the value muted, for "Unassigned", "No project" and the like */
  empty?: boolean;
}

/** A property's value as a ghost button that opens its picker: icon and text, surface hover */
export const PropertyValue = React.forwardRef<HTMLButtonElement, PropertyValueProps>(function PropertyValue({ icon, empty, className, children, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      data-slot="property-value"
      className={cn(
        "flex h-7 w-full min-w-0 items-center gap-2 rounded-[var(--wb-radius-md)] px-[7px] text-left text-wb-label outline-none transition-colors duration-[var(--wb-dur-micro)] hover:bg-wb-surface-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-expanded:bg-wb-surface-selected",
        empty && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  );
});
