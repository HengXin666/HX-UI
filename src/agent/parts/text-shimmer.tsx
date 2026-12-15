"use client";
/** One highlight sweep across a whole flow-row header while it runs, ported from DSH 0.3 TextShimmer */
import * as React from "react";
import { cn } from "@/lib/utils";

const DecorativeCopy = React.createContext<boolean | undefined>(undefined);

/** React 18 forwards inert only as a string and React 19 reads an empty string as false */
const INERT: object = { inert: "inert" };

export interface TextShimmerProps {
  /** Text, or presentation whose text sits in nested TextShimmer instances; no effects or element ids, the active copy renders it twice */
  children: React.ReactNode;
  /** Nested instances share the outer activity */
  active?: boolean;
  className?: string;
  /** Layout class for both the real content and its decorative copy */
  contentClassName?: string;
}

function TextContent({ children, className }: Pick<TextShimmerProps, "children" | "className">) {
  const decorative = React.useContext(DecorativeCopy);
  const generated = decorative === true && typeof children === "string";
  return (
    <span className={cn("hx-shimmer-text", className)} data-shimmer-text={generated ? children : undefined}>
      {generated ? null : children}
    </span>
  );
}

/** Keeps the real text selectable and accessible; the highlight is an inert copy clipped to the same box */
export const TextShimmer = React.memo(function TextShimmer({ children, active = false, className, contentClassName }: TextShimmerProps) {
  const decorative = React.useContext(DecorativeCopy);
  if (decorative !== undefined) return <TextContent className={className}>{children}</TextContent>;
  const content = typeof children === "string" ? <TextContent>{children}</TextContent> : children;
  return (
    <span data-slot="text-shimmer" className={cn("hx-shimmer", className)} data-shimmer={active || undefined}>
      <DecorativeCopy.Provider value={false}>
        <span className={cn("hx-shimmer-content", contentClassName)}>{content}</span>
      </DecorativeCopy.Provider>
      {active && (
        <span className="hx-shimmer-decoration" aria-hidden="true" {...INERT}>
          <span className="hx-shimmer-sweep">
            <DecorativeCopy.Provider value>
              <span className={cn("hx-shimmer-content hx-shimmer-highlight", contentClassName)}>{content}</span>
            </DecorativeCopy.Provider>
          </span>
        </span>
      )}
    </span>
  );
});
