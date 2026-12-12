"use client";

import type * as React from "react";

/** Hemispheres in a 100 unit box (the reference brain measures 88 of its 100 video px); outlines come from a wide stroke */
const LEFT = "M47 20 C47 16.5 44.5 14 40 14 C35.5 14 31 16.5 31 21 L31 27 C31 30 29.5 31 27 31 C21.5 31 18.5 34 18.5 39 C18.5 43 20 45 21 47.5 C16.5 48.5 13.5 52 13.5 58 C13.5 65 16 70.5 22 71 L27.5 71.3 C30.5 71.6 30.5 75.6 27.5 76 C24.5 76.4 23 78.5 23 81 C23 85 26 88 31 88 L40.5 88 C44.5 88 47 85.5 47 82 Z";
const RIGHT = "M53 20 C53 16.5 55.5 14 60 14 C64.5 14 69 16.5 69 21 L69 27 C69 30 70.5 31 73 31 C78.5 31 81.5 34 81.5 39 C81.5 43 80 45 79 47.5 C83.5 48.5 86.5 52 86.5 58 C86.5 65 84 70.5 78 71 L72.5 71.3 C69.5 71.6 69.5 75.6 72.5 76 C75.5 76.4 77 78.5 77 81 C77 85 74 88 69 88 L59.5 88 C55.5 88 53 85.5 53 82 Z";
/** Short fold from the centre divide into each half */
const ARMS = "M50 54.5H37.5 M50 54.5H62.5";
const EDGE = 8.6;

export interface BrainProps {
  /** Fill, or two colours for the galaxy diagonal gradient */
  fill: string | readonly [string, string];
  edge: string;
  gradientId?: string;
  className?: string;
  style?: React.CSSProperties;
  ref?: React.Ref<SVGSVGElement>;
}

/** Chunky filled brain with a dark outline, the EffortSlider thumb */
export function Brain({ fill, edge, gradientId, className, style, ref }: BrainProps) {
  const paint = typeof fill === "string" ? fill : `url(#${gradientId})`;
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 100 100" className={className} style={style}>
      {typeof fill !== "string" && (
        <defs>
          <linearGradient id={gradientId} x1="0.2" y1="0.1" x2="0.8" y2="0.95">
            <stop offset="0" stopColor={fill[0]} />
            <stop offset="1" stopColor={fill[1]} />
          </linearGradient>
        </defs>
      )}
      <g fill={edge} stroke={edge} strokeWidth={EDGE * 2} strokeLinejoin="round">
        <path d={LEFT} />
        <path d={RIGHT} />
      </g>
      <g fill={paint}>
        <path d={LEFT} />
        <path d={RIGHT} />
      </g>
      <path d={ARMS} fill="none" stroke={edge} strokeWidth={6.4} strokeLinecap="round" />
      <circle cx={37.8} cy={55.2} r={4} fill={edge} />
      <circle cx={62.2} cy={55.2} r={4} fill={edge} />
    </svg>
  );
}
