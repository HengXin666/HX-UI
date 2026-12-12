import * as React from "react";
import { AnimatePresence, m } from "motion/react";
import { cn } from "@/lib/utils";

// Quiet material: tinted near-black greys, low-alpha borders, a top inset highlight and nested radii
export const Q = {
  bg: "#09090b",
  raised: "#18181b",
  inset: "#202024",
  thumb: "#2c2c31",
  text: "rgb(255 255 255 / 0.92)",
  muted: "rgb(255 255 255 / 0.58)",
  faint: "rgb(255 255 255 / 0.40)",
  ghost: "rgb(255 255 255 / 0.25)",
  font: '"SF Pro Text", -apple-system, BlinkMacSystemFont, "Inter Variable", Inter, "Geist Variable", system-ui, sans-serif',
} as const;

// Critically damped: settles in about 300ms with no visible overshoot
export const qSpring = { type: "spring", stiffness: 520, damping: 46, mass: 1 } as const;

export const qSurface =
  "border border-white/[0.07] bg-[#18181b] shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_24px_64px_-24px_rgb(0_0_0/0.9)]";
export const qWell = "border border-white/[0.06] bg-white/[0.025]";
const press = "transition-[transform,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] motion-reduce:active:scale-100";
const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-white/20";

type ButtonProps = React.ComponentProps<"button"> & { tone?: "primary" | "secondary" | "ghost"; size?: "sm" | "md" };

export function QButton({ tone = "primary", size = "md", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em] whitespace-nowrap",
        size === "md" ? "h-11 px-5 text-[15px]" : "h-9 px-4 text-[13px]",
        tone === "primary" &&
          "bg-[linear-gradient(180deg,#f7f7f8,#e4e4e7)] text-[#0b0b0d] shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(0_0_0/0.4),0_8px_24px_-8px_rgb(255_255_255/0.18)] hover:bg-[linear-gradient(180deg,#ffffff,#ececef)] active:bg-[linear-gradient(0deg,#f7f7f8,#e4e4e7)]",
        tone === "secondary" &&
          "border border-white/[0.08] bg-[linear-gradient(180deg,rgb(255_255_255/0.08),rgb(255_255_255/0.04))] text-white/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] hover:bg-[linear-gradient(180deg,rgb(255_255_255/0.11),rgb(255_255_255/0.06))] active:bg-[linear-gradient(0deg,rgb(255_255_255/0.08),rgb(255_255_255/0.04))]",
        tone === "ghost" && "text-white/60 hover:bg-white/[0.05] hover:text-white/90",
        press,
        focus,
        className,
      )}
      {...props}
    />
  );
}

/** Text that swaps with a short blur and offset crossfade instead of a hard cut */
export function SwapText({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn("relative inline-grid", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={value}
          className="col-start-1 row-start-1 whitespace-nowrap"
          initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {value}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

export function QBadge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] pr-3 pl-2 text-[13px] text-white/60 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]", className)}>
      {children}
    </span>
  );
}

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode }[];
  label: string;
  id: string;
}

/** Pill track with a sliding thumb; thumb radius = track radius minus its 3px padding */
export function QSegmented<T extends string>({ value, onChange, options, label, id }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-white/[0.06] bg-[#121214] p-[3px] shadow-[inset_0_1px_2px_rgb(0_0_0/0.5)]">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn("relative h-8 rounded-full px-4 text-[13px] font-medium transition-colors duration-200", on ? "text-white/92" : "text-white/45 hover:text-white/70", focus)}
          >
            {on && (
              <m.span
                layoutId={`q-seg-${id}`}
                transition={qSpring}
                aria-hidden
                className="absolute inset-0 rounded-full border border-white/[0.06] bg-[#2c2c31] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_rgb(0_0_0/0.45)]"
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function QSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full p-[3px] shadow-[inset_0_1px_2px_rgb(0_0_0/0.45)] transition-colors duration-200",
        checked ? "bg-[#30d158]" : "bg-white/[0.12]",
        focus,
      )}
    >
      <m.span
        aria-hidden
        animate={{ x: checked ? 18 : 0 }}
        transition={qSpring}
        className="block size-5 rounded-full bg-[linear-gradient(180deg,#ffffff,#ececef)] shadow-[0_1px_3px_rgb(0_0_0/0.35),0_0_0_0.5px_rgb(0_0_0/0.1)]"
      />
    </button>
  );
}

export function QInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full min-w-0 rounded-full border border-white/[0.08] bg-[#111113] px-5 text-[15px] text-white/90 shadow-[inset_0_1px_2px_rgb(0_0_0/0.5)] transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-white/30 focus:border-white/20 focus:shadow-[inset_0_1px_2px_rgb(0_0_0/0.5),0_0_0_3px_rgb(255_255_255/0.06)]",
        className,
      )}
      {...props}
    />
  );
}

/** One FAQ row; siblings slide with layout (transform) and the answer fades in through a blur */
export function QDisclosure({ q, a, open, onToggle, id }: { q: string; a: string; open: boolean; onToggle: () => void; id: string }) {
  return (
    <m.div layout transition={qSpring} className="border-b border-white/[0.06] last:border-0">
      <m.button
        layout="position"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={cn("flex w-full items-center justify-between gap-6 py-5 text-left text-[15px] font-medium tracking-[-0.01em] text-white/90", focus)}
      >
        {q}
        <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full bg-white/[0.06] text-white/50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]", open && "rotate-45")}>
          <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 2v8M2 6h8" /></svg>
        </span>
      </m.button>
      <AnimatePresence initial={false}>
        {open && (
          <m.p
            id={id}
            layout="position"
            initial={{ opacity: 0, y: -4, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.12 } }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[60ch] pb-5 text-[15px] leading-relaxed text-white/55"
          >
            {a}
          </m.p>
        )}
      </AnimatePresence>
    </m.div>
  );
}
