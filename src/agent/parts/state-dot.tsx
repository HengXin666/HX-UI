"use client";
/** Row state marker: a 6px core in a 10px slot for settled states, a breathing arc loader while ongoing; ported from DSH 0.3 StateDot */
import * as React from "react";
import { cn } from "@/lib/utils";

export type StateDotState = "done" | "warning" | "ongoing" | "error" | "idle";

const PERIOD_MS = 1500;

/** Loaders that mount at different moments still turn in phase: each starts at the shared clock's offset */
function OngoingLoader({ edge, className }: { edge: number; className?: string }) {
  const [phase] = React.useState(() => (typeof performance === "undefined" ? 0 : -(performance.now() % PERIOD_MS)));
  const style = {
    width: edge,
    height: edge,
    "--hx-dot-stroke": `${edge / 12}px`,
    "--hx-dot-inset": `${edge / 16}px`,
    "--hx-dot-phase": `${phase}ms`,
  } as React.CSSProperties;
  return (
    <span data-slot="state-dot" data-state="ongoing" className={cn("hx-dot-spinner", className)} style={style} aria-hidden="true">
      <span className="hx-dot-track" />
      <span className="hx-dot-rotor">
        <span className="hx-dot-clip" data-side="left"><span className="hx-dot-arc" /></span>
        <span className="hx-dot-clip" data-side="right"><span className="hx-dot-arc" /></span>
      </span>
    </span>
  );
}

export interface StateDotProps {
  state: StateDotState;
  /** Outer diameter in px; 14 for ongoing, 10 for settled states */
  size?: number;
  className?: string;
}

/** Decorative; pair it with text */
export function StateDot({ state, size, className }: StateDotProps) {
  const edge = size ?? (state === "ongoing" ? 14 : 10);
  if (state === "ongoing") return <OngoingLoader edge={edge} className={className} />;
  return <span data-slot="state-dot" data-state={state} className={cn("hx-dot", className)} style={{ width: edge, height: edge }} aria-hidden="true" />;
}
