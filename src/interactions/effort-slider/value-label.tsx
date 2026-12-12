"use client";

import * as React from "react";

export interface ValueLabelProps {
  text: string;
  color: string;
  still: boolean;
  speed: number;
}

/** Level name that blurs out upward and re-enters letter by letter from a blur */
export function ValueLabel({ text, color, still, speed }: ValueLabelProps) {
  const [prev, setPrev] = React.useState<{ text: string; color: string; id: number } | null>(null);
  const last = React.useRef({ text, color });
  const id = React.useRef(0);
  const box = React.useRef<HTMLSpanElement>(null);
  const out = React.useRef<HTMLSpanElement>(null);

  React.useLayoutEffect(() => {
    if (last.current.text === text) { last.current.color = color; return; }
    if (!still) setPrev({ ...last.current, id: ++id.current });
    last.current = { text, color };
    if (still || !box.current) return;
    const k = 1 / Math.max(0.05, speed);
    box.current.querySelectorAll<HTMLElement>("[data-ch]").forEach((el, i) => {
      el.animate(
        [{ opacity: 0, filter: "blur(5px)", transform: "translateY(3px)" }, { opacity: 1, filter: "blur(0px)", transform: "none" }],
        { duration: 160 * k, delay: (25 + i * 15) * k, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" },
      );
    });
  }, [text, color, still, speed]);

  React.useLayoutEffect(() => {
    if (!prev || !out.current) return;
    const a = out.current.animate(
      [{ opacity: 1, filter: "blur(0px)", transform: "none" }, { opacity: 0, filter: "blur(4px)", transform: "translateY(-2px)" }],
      { duration: 110 / Math.max(0.05, speed), easing: "ease-out", fill: "forwards" },
    );
    a.onfinish = () => setPrev((p) => (p && p.id === prev.id ? null : p));
  }, [prev, speed]);

  return (
    <span className="relative inline-grid whitespace-pre">
      {prev && (
        <span ref={out} aria-hidden className="col-start-1 row-start-1" style={{ color: prev.color }}>{prev.text}</span>
      )}
      <span ref={box} key={text} className="col-start-1 row-start-1" style={{ color }}>
        {[...text].map((ch, i) => <span key={i} data-ch className="inline-block whitespace-pre">{ch}</span>)}
      </span>
    </span>
  );
}
