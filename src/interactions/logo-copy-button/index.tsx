"use client";

import * as React from "react";
import { Spectrum } from "@/effects/spectrum";
import type { SpectrumPalette } from "@/effects/spectrum-palette";
import { cn } from "@/lib/utils";

export interface LogoCopyLogo {
  /** Accessible name and tooltip, such as "Claude Code" */
  label: string;
  icon: React.ReactNode;
}

export type LogoCopyTrigger = "click" | "loop" | "none";

type Owned = "children" | "value" | "onCopy" | "type";

export interface LogoCopyButtonProps extends Omit<
  React.ComponentProps<"button">,
  Owned
> {
  /** Badges in front of the label; later ones stack over earlier ones */
  logos: readonly LogoCopyLogo[];
  /** Text written to the clipboard; a function is read at click time */
  value?: string | (() => string | Promise<string>);
  /** Called after a successful copy with the text that was copied */
  onCopy?: (text: string) => void;
  /** Idle label */
  children?: React.ReactNode;
  /** Label for copiedDuration ms after a copy */
  copiedLabel?: React.ReactNode;
  copiedDuration?: number;
  /** click sends one wave per press from the badge you pressed; loop replays the wave from origin like the reference clip; none keeps it still */
  trigger?: LogoCopyTrigger;
  /** Badge the wave starts from when the press is not on a badge (the label, the keyboard) and for loop */
  origin?: number;
  /** Spectrum palette name or CSS colors, outermost wake first, leading edge last */
  palette?: SpectrumPalette;
  /** Time multiplier; 1 grows in 840 ms, holds 60 ms, retracts in 330 ms */
  speed?: number;
  /** Band opacity 0..1 */
  intensity?: number;
  /** Also dye the marks the band crosses */
  ink?: boolean;
  /** Pill height, px; every other size follows it */
  size?: number;
  /** How far the wave travels, px; defaults to the label's left edge or the first badge, whichever is farther */
  reach?: number;
}

/* shares of the pill height, measured from the reference at 60 px */
const BADGE = 0.673;
const STEP = 0.458;
const PAD = 0.168;
/* the front stops just short of the label */
const GAP = 0.225;

async function readValue(value: LogoCopyButtonProps["value"]) {
  return typeof value === "function" ? await value() : (value ?? "");
}

/** Center of badge i and how far its wave travels, px */
function waveFrom(i: number, n: number, size: number) {
  const toLabel = size * ((n - 1 - i) * STEP + BADGE / 2 + GAP);
  const toFirst = size * (i * STEP + BADGE / 2);
  return {
    x: size * (PAD + BADGE / 2 + i * STEP),
    far: Math.max(toLabel, toFirst),
  };
}

/**
 * Copy button fronted by a stack of logo badges. Each press sends one spectrum wave out of the badge you pressed; it paints the pill, dyes every logo it crosses, then is pulled back to nothing.
 * Colors come from tokens and --hx-logo-copy-* variables; reduced motion keeps the copy and the label change without the wave.
 */
export function LogoCopyButton({
  logos,
  value,
  onCopy,
  children = "Copy",
  copiedLabel = "Copied",
  copiedDuration = 1600,
  trigger = "click",
  origin = 0,
  palette,
  speed = 1,
  intensity = 1,
  ink = true,
  size = 60,
  reach,
  className,
  style,
  onClick,
  disabled,
  ...rest
}: LogoCopyButtonProps) {
  const n = logos.length;
  const clampIndex = (i: number) =>
    Math.min(Math.max(0, Math.round(i)), Math.max(0, n - 1));
  const [runs, setRuns] = React.useState(0);
  const [from, setFrom] = React.useState(() => clampIndex(origin));
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), copiedDuration);
    return () => clearTimeout(id);
  }, [copied, copiedDuration]);

  const start = trigger === "loop" ? clampIndex(origin) : clampIndex(from);
  const wave = waveFrom(start, n, size);

  const click = async (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (trigger === "click") {
      const badge = (e.target as Element).closest?.("[data-logo]");
      const hit =
        badge && e.currentTarget.contains(badge)
          ? Number(badge.getAttribute("data-logo"))
          : origin;
      setFrom(clampIndex(hit));
      setRuns((r) => r + 1);
    }
    try {
      const text = await readValue(value);
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      onCopy?.(text);
    } catch {
      /* clipboard refused (insecure context or denied); the wave still answers the press */
    }
  };

  return (
    <Spectrum
      {...rest}
      as="button"
      type="button"
      disabled={disabled}
      mode="band"
      shape="ring"
      ink={ink}
      trigger={trigger === "loop" ? "always" : "play"}
      play={trigger === "click" ? runs : 0}
      palette={palette}
      speed={speed}
      intensity={intensity}
      origin={`${wave.x.toFixed(1)}px 50%`}
      reach={Math.round(reach ?? wave.far)}
      onClick={click}
      data-copied={copied || undefined}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center rounded-full border border-[color:var(--hx-lc-border)] bg-[var(--hx-lc-surface)] text-[color:var(--hx-lc-fg)] outline-none select-none [touch-action:manipulation] [-webkit-tap-highlight-color:transparent]",
        "h-[var(--hx-lc-h)] pr-[calc(var(--hx-lc-h)*0.36)] pl-[calc(var(--hx-lc-h)*0.168)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      style={
        {
          "--hx-lc-h": `${size}px`,
          "--hx-lc-surface":
            "var(--hx-logo-copy-surface, color-mix(in oklch, var(--muted), var(--foreground) 5%))",
          "--hx-lc-border":
            "var(--hx-logo-copy-border, color-mix(in oklch, var(--hx-lc-surface), var(--foreground) 3%))",
          "--hx-lc-badge": "var(--hx-logo-copy-badge, var(--card))",
          "--hx-lc-badge-border":
            "var(--hx-logo-copy-badge-border, color-mix(in oklch, var(--hx-lc-badge), var(--foreground) 17%))",
          "--hx-lc-fg": "var(--hx-logo-copy-fg, var(--foreground))",
          ...style,
        } as React.CSSProperties
      }
    >
      {logos.map((logo, i) => (
        <span
          key={logo.label}
          title={logo.label}
          data-logo={i}
          className={cn(
            "grid size-[calc(var(--hx-lc-h)*0.673)] shrink-0 place-items-center rounded-full border-[length:max(1px,calc(var(--hx-lc-h)*0.021))] border-[color:var(--hx-lc-badge-border)] bg-[var(--hx-lc-badge)] [&_svg]:size-[calc(var(--hx-lc-h)*0.355)]",
            i > 0 && "-ml-[calc(var(--hx-lc-h)*0.215)]",
          )}
        >
          {logo.icon}
        </span>
      ))}
      <span className="ml-[calc(var(--hx-lc-h)*0.25)] grid justify-items-start text-left text-[length:calc(var(--hx-lc-h)*0.367)] leading-none font-semibold tracking-[-0.01em]">
        <span className={cn("col-start-1 row-start-1", copied && "invisible")}>
          {children}
        </span>
        <span
          aria-live="polite"
          className={cn("col-start-1 row-start-1", !copied && "invisible")}
        >
          {copied ? copiedLabel : null}
        </span>
        <span aria-hidden className="invisible col-start-1 row-start-1">
          {copiedLabel}
        </span>
      </span>
    </Spectrum>
  );
}
