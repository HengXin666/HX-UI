// Two rail glyphs lucide has no match for, drawn on lucide's 24 unit grid with its 2 unit round stroke
import type { ReactNode } from "react";

interface GlyphProps {
  size?: number;
  className?: string;
}

function Glyph({ size = 20, className, children }: GlyphProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {children}
    </svg>
  );
}

/** Team: two stacked tiles, the front one with two eyes */
export function TeamGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M9 14H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4" />
      <rect x="9" y="9" width="12" height="11" rx="2" />
      <path d="M13.5 13.5v2M16.5 13.5v2" />
    </Glyph>
  );
}

/** Autopilot: a bolt inside a clockwise refresh arrow */
export function AutoGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" />
      <path d="M20 3v4h-4" />
      <path d="m13 7.5-3.5 5h4L12 17" />
    </Glyph>
  );
}
