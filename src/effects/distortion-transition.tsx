"use client";
/**
 * DistortionTransition: swaps a surface between states through Spectrum's distort light; the old state stays on screen until the light covers it.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { DISTORT_MS } from "./spectrum-palette";
import { distortPeak } from "./spectrum-distort";
import { Spectrum, type SpectrumProps } from "./spectrum";

type Shown = { state: DistortionState; children: React.ReactNode; footer: React.ReactNode };
export type DistortionState = string | number | boolean;

export interface DistortionTransitionProps
  extends Omit<SpectrumProps, "mode" | "shape" | "trigger" | "play" | "value" | "onPeak" | "ink" | "density" | "keep" | "spread" | "children"> {
  /** Identity of what is rendered; every change plays one transition and swaps under the light */
  state: DistortionState;
  children?: React.ReactNode;
  /** Controls that stay crisp above the light; they swap with the state too. A label can fade with var(--hx-distort-label) */
  footer?: React.ReactNode;
  /** Peak frost, px */
  blur?: number;
  /** Called once the new state is on screen */
  onSwap?: (state: DistortionState) => void;
}

const LABEL_FADE_MS = 160;
const layer: React.CSSProperties = { gridArea: "1 / 1" };

export function DistortionTransition({ state, children, footer, blur, sweep = "melt", speed = 1, onSwap, className, style, ...rest }: DistortionTransitionProps) {
  const live: Shown = { state, children, footer };
  const [shown, setShown] = React.useState<Shown>(live);
  const [runs, setRuns] = React.useState(0);
  const [labelOut, setLabelOut] = React.useState(false);
  const latest = React.useRef(live);
  latest.current = live;
  const settled = Object.is(shown.state, state);

  React.useEffect(() => {
    if (Object.is(shown.state, state)) return;
    setRuns((n) => n + 1);
    const at = (DISTORT_MS * distortPeak(sweep)) / Math.max(0.05, speed) - LABEL_FADE_MS;
    const id = setTimeout(() => setLabelOut(true), Math.max(0, at));
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const swap = () => {
    setShown(latest.current);
    setLabelOut(false);
    onSwap?.(latest.current.state);
  };

  const wiping = sweep === "wipe" && !settled;
  const body = settled ? children : wiping ? (
    <div style={{ display: "grid" }}>
      <div style={{ ...layer, mask: "var(--hx-sp-ahead)" }} aria-hidden inert>{shown.children}</div>
      <div style={{ ...layer, mask: "var(--hx-sp-behind)" }}>{children}</div>
    </div>
  ) : shown.children;

  return (
    <Spectrum
      {...rest}
      mode="distort"
      trigger="play"
      play={runs}
      sweep={sweep}
      speed={speed}
      spread={blur ?? 14}
      onPeak={swap}
      keep={footer == null && shown.footer == null ? undefined : settled ? footer : shown.footer}
      className={cn("hx-distortion", className)}
      style={{ "--hx-distort-label": labelOut ? 0 : 1, ...style } as React.CSSProperties}
      data-state={String(shown.state)}
    >
      {body}
    </Spectrum>
  );
}
