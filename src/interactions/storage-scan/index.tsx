"use client";

import * as React from "react";
import { Check, Loader, RefreshCw } from "lucide-react";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { cn } from "@/lib/utils";
import { StorageBar } from "./bar";
import { StorageLegend } from "./legend";
import {
  freedBy,
  pathAt,
  phaseProgress,
  snapshot,
  type StorageCategory,
  type StorageCleanup,
  type StoragePhase,
} from "./model";

export type { StorageCategory, StorageCleanup } from "./model";

export interface StorageScanLabels {
  used: (capacity: string) => React.ReactNode;
  available: (free: string) => React.ReactNode;
  calculating: React.ReactNode;
  looking: React.ReactNode;
  freed: (freed: string, free: string) => React.ReactNode;
  done: React.ReactNode;
  rescan: React.ReactNode;
}

const LABELS: StorageScanLabels = {
  used: (c) => `of ${c} used`,
  available: (f) => `${f} available`,
  calculating: "Calculating",
  looking: "Looking for things you can clear",
  freed: (f, free) => (
    <>
      Freed {f}.{" "}
      <span className="text-[color:var(--hx-ss-dim)]">{free} available</span>
    </>
  ),
  done: "Nothing else is worth clearing right now.",
  rescan: "Rescan",
};

export interface StorageScanProps extends Omit<
  React.ComponentProps<"section">,
  "children"
> {
  /** Blocks in bar order; legend reads row by row in the same order */
  categories: readonly StorageCategory[];
  /** Disk size, same unit as category sizes */
  capacity: number;
  /** Offered one after another in the footer; each shrinks its category with sparks */
  cleanups?: readonly StorageCleanup[];
  /** Prints a size; default one decimal and " GB" */
  formatSize?: (size: number) => string;
  /** Prints the capacity; default the number and " GB" */
  formatCapacity?: (capacity: number) => string;
  labels?: Partial<StorageScanLabels>;
  /** Scan on mount; otherwise start full */
  autoScan?: boolean;
  /** Whole scan, ms */
  scanDuration?: number;
  /** How much consecutive categories overlap while scanning, 0..0.95 */
  overlap?: number;
  /** One cleanup, ms */
  cleanDuration?: number;
  /** How long freshly counted cells stay white-hot, ms */
  cooldown?: number;
  /** Dot pitch and gap, px */
  cell?: number;
  gap?: number;
  /** Resting share of lit dots, 0..2 */
  density?: number;
  /** Bloom around the bar, 0..1.5 */
  glow?: number;
  /** Spark count multiplier for cleanups, 0 turns them off */
  sparks?: number;
  /** Speed of the resting dots re-rolling, 0 holds them */
  twinkle?: number;
  /** Focused category id when controlled */
  focus?: string | null;
  onFocusChange?: (id: string | null) => void;
  onScanComplete?: (used: number) => void;
  onClean?: (category: string, freed: number) => void;
}

function useNow(active: boolean) {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return now;
}

/**
 * Disk usage card: a scan counts every category into color-coded dot-matrix blocks behind a white-hot front, hovering or tapping a category lifts it, and each cleanup dissolves its block into sparks while the counter falls.
 * Colors come from each category, tokens and --hx-storage-*; reduced motion jumps to each end state.
 */
export function StorageScan({
  categories,
  capacity,
  cleanups = [],
  formatSize = (n) => `${n.toFixed(1)} GB`,
  formatCapacity = (n) => `${n} GB`,
  labels,
  autoScan = true,
  scanDuration = 4500,
  overlap = 0.8,
  cleanDuration = 2200,
  cooldown = 1400,
  cell = 3.65,
  gap = 1.25,
  density = 1,
  glow = 1,
  sparks = 1,
  twinkle = 1,
  focus: focusProp,
  onFocusChange,
  onScanComplete,
  onClean,
  onPointerDownCapture,
  className,
  style,
  ...rest
}: StorageScanProps) {
  const L = { ...LABELS, ...labels };
  const reduce = useReducedMotion();
  const timing = {
    scan: reduce ? 0 : scanDuration,
    overlap,
    clean: reduce ? 0 : cleanDuration,
  };
  const [phase, setPhase] = React.useState<StoragePhase>(() =>
    autoScan ? { kind: "scan", start: Infinity } : { kind: "idle" },
  );
  const [cleaned, setCleaned] = React.useState<boolean[]>([]);
  const [freed, setFreed] = React.useState<number | null>(null);
  const [ownFocus, setOwnFocus] = React.useState<string | null>(null);
  const focusId = focusProp !== undefined ? focusProp : ownFocus;
  const setFocus = (id: string | null) => {
    if (focusProp === undefined) setOwnFocus(id);
    onFocusChange?.(id);
  };

  const scan = React.useCallback(() => {
    setCleaned([]);
    setFreed(null);
    setPhase({ kind: "scan", start: performance.now() });
  }, []);
  React.useEffect(() => {
    if (autoScan) scan();
  }, [autoScan, scan]);

  const now = useNow(phase.kind !== "idle");
  const live = React.useRef({ categories, cleanups, cleaned, phase, timing });
  live.current = { categories, cleanups, cleaned, phase, timing };
  const read = React.useCallback(() => {
    const v = live.current;
    return snapshot(
      v.categories,
      v.cleanups,
      v.cleaned,
      v.phase,
      performance.now(),
      v.timing,
    );
  }, []);
  const snap = snapshot(categories, cleanups, cleaned, phase, now, timing);

  const done =
    phase.kind !== "idle" &&
    phaseProgress(phase, now, timing) >= 1 &&
    phase.start !== Infinity;
  React.useEffect(() => {
    if (!done) return;
    if (phase.kind === "scan") onScanComplete?.(snap.total);
    if (phase.kind === "clean") {
      const u = cleanups[phase.index];
      const f = u ? freedBy(categories, u) : 0;
      setCleaned((c) => {
        const n = [...c];
        n[phase.index] = true;
        return n;
      });
      setFreed(f);
      if (u) onClean?.(u.category, f);
    }
    setPhase({ kind: "idle" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const lastPath = React.useRef("");
  if (snap.active >= 0) {
    const paths =
      phase.kind === "clean"
        ? cleanups[phase.index]?.paths
        : categories[snap.active].paths;
    lastPath.current = pathAt(paths, snap.local) || lastPath.current;
  }
  const scanning = phase.kind === "scan";
  const busy = phase.kind !== "idle";
  const focus = scanning ? -1 : categories.findIndex((c) => c.id === focusId);
  const next = cleanups.findIndex((_, i) => !cleaned[i]);
  const offer = next >= 0 ? cleanups[next] : null;
  const offerCat = offer
    ? categories.find((c) => c.id === offer.category)
    : undefined;
  const free = formatSize(Math.max(0, capacity - snap.total));
  const fc = focus >= 0 ? categories[focus] : null;

  const pointer = React.useRef("mouse");

  const mono = "font-mono text-[0.92em] text-[color:var(--hx-ss-faint)]";
  let line: React.ReactNode;
  if (scanning)
    line = (
      <>
        <span>{L.calculating}</span>{" "}
        <span className={mono}>{lastPath.current}</span>
      </>
    );
  else if (phase.kind === "clean")
    line = (
      <>
        <span>{cleanups[phase.index]?.progress}</span>{" "}
        <span className={mono}>{lastPath.current}</span>
      </>
    );
  else if (fc)
    line = (
      <>
        <span
          className="mr-1.5 inline-flex size-3.5 align-[-2px] [&_svg]:size-3.5"
          style={{ color: fc.color }}
        >
          {fc.icon}
        </span>
        <span>{fc.label}</span>{" "}
        <span className="text-[color:var(--hx-ss-dim)] tabular-nums">
          {formatSize(fc.size)}
        </span>
        {fc.detail && (
          <span className="ml-2 text-[color:var(--hx-ss-dim)]">
            {fc.detail}
          </span>
        )}
      </>
    );
  else if (freed !== null)
    line = (
      <>
        <Check
          className="mr-1.5 inline size-3.5 align-[-2px] text-[color:var(--success)]"
          strokeWidth={2.4}
        />
        {L.freed(formatSize(freed), free)}
      </>
    );
  else
    line = (
      <span className="text-[color:var(--hx-ss-faint)]">
        {L.available(free)}
      </span>
    );

  return (
    <section
      {...rest}
      data-slot="storage-scan"
      data-phase={phase.kind}
      onPointerDownCapture={(e) => {
        pointer.current = e.pointerType;
        onPointerDownCapture?.(e);
      }}
      className={cn(
        "@container w-full rounded-[18px] bg-card px-4 pt-5 sm:px-[22px] pb-3.5 text-[12px] text-[color:var(--hx-ss-fg)] shadow-[0_10px_30px_-14px_rgb(0_0_0/0.6)]",
        className,
      )}
      style={
        {
          "--hx-ss-fg": "var(--hx-storage-fg, var(--foreground))",
          "--hx-ss-dim":
            "var(--hx-storage-dim, color-mix(in oklch, var(--foreground) 50%, transparent))",
          "--hx-ss-faint":
            "var(--hx-storage-faint, color-mix(in oklch, var(--foreground) 32%, transparent))",
          "--hx-ss-line":
            "var(--hx-storage-line, color-mix(in oklch, var(--foreground) 7%, transparent))",
          "--hx-ss-groove":
            "var(--hx-storage-groove, color-mix(in oklch, var(--background) 70%, transparent))",
          ...style,
        } as React.CSSProperties
      }
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 leading-7">
          <span className="text-[22px] font-medium tracking-[-0.02em] tabular-nums">
            {formatSize(snap.total)}
          </span>{" "}
          <span className="text-[color:var(--hx-ss-dim)]">
            {L.used(formatCapacity(capacity))}
          </span>
        </p>
        <button
          type="button"
          onClick={scan}
          disabled={busy}
          className="-mr-1 flex shrink-0 items-center gap-1.5 rounded-md px-1 py-1 text-[color:var(--hx-ss-dim)] transition-colors outline-none hover:text-[color:var(--hx-ss-fg)] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 disabled:hover:text-[color:var(--hx-ss-dim)]"
        >
          <RefreshCw className="size-3.5" />
          {L.rescan}
        </button>
      </div>
      <p className="mt-0.5 min-h-5 truncate leading-5 text-[color:color-mix(in_oklch,var(--hx-ss-fg)_85%,transparent)]">
        {line}
      </p>

      <StorageBar
        className="mt-5"
        colors={categories.map((c) => c.color)}
        capacity={capacity}
        read={read}
        cleaning={
          phase.kind === "clean"
            ? categories.findIndex(
                (c) => c.id === cleanups[phase.index]?.category,
              )
            : -1
        }
        focus={focus}
        still={reduce}
        glow={glow}
        look={{
          pitch: cell,
          cell: Math.max(1, cell - gap),
          radius: 11,
          density,
          twinkle,
          sparks,
          cooldown: cooldown / 1000,
        }}
        busy={phase.kind !== "idle"}
        onHover={(i) => !scanning && setFocus(i >= 0 ? categories[i].id : null)}
        onTap={(i) => {
          if (pointer.current !== "mouse" && !scanning)
            setFocus(
              i < 0 || categories[i].id === focusId ? null : categories[i].id,
            );
        }}
      />

      <StorageLegend
        categories={categories}
        sizes={snap.sizes}
        focus={focus}
        formatSize={formatSize}
        onHover={(id) => !scanning && setFocus(id)}
        onKeyFocus={(id) => !scanning && setFocus(id)}
        onTap={(id) => {
          if (pointer.current !== "mouse" && !scanning)
            setFocus(focusId === id ? null : id);
        }}
      />

      <div className="mt-4 flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[color:var(--hx-ss-groove)] pt-[15px] shadow-[inset_0_1px_0_var(--hx-ss-line)]">
        {scanning ? (
          <p className="flex items-center gap-2 text-[color:var(--hx-ss-faint)]">
            <Loader className={cn("size-3.5", !reduce && "animate-spin")} />
            {L.looking}
          </p>
        ) : offer ? (
          <>
            <p className="flex min-w-0 flex-1 items-center gap-2">
              {offerCat?.icon && (
                <span
                  className="inline-flex size-3.5 shrink-0 [&_svg]:size-3.5"
                  style={{ color: offerCat.color }}
                >
                  {offerCat.icon}
                </span>
              )}
              <span className="min-w-0">{offer.message}</span>
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setFreed(null);
                setFocus(null);
                setPhase({
                  kind: "clean",
                  start: performance.now(),
                  index: next,
                });
              }}
              className="ml-auto -my-px h-7 shrink-0 rounded-lg bg-[color:color-mix(in_oklch,var(--foreground)_9%,transparent)] px-2.5 font-medium transition-colors outline-none hover:bg-[color:color-mix(in_oklch,var(--foreground)_14%,transparent)] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45"
            >
              {offer.action}
            </button>
          </>
        ) : (
          <p className="flex items-center gap-2">
            <Check
              className="size-3.5 text-[color:var(--success)]"
              strokeWidth={2.4}
            />
            {L.done}
          </p>
        )}
      </div>
    </section>
  );
}
