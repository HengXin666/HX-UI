"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { StorageCategory } from "./model";

export interface StorageLegendProps {
  categories: readonly StorageCategory[];
  sizes: readonly number[];
  /** Focused category index, -1 for none */
  focus: number;
  formatSize: (size: number) => string;
  onHover: (id: string | null) => void;
  onKeyFocus: (id: string | null) => void;
  onTap: (id: string) => void;
}

interface Pill {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Category legend; a highlight pill slides to the focused row and the others fade */
export function StorageLegend({
  categories,
  sizes,
  focus,
  formatSize,
  onHover,
  onKeyFocus,
  onTap,
}: StorageLegendProps) {
  const list = React.useRef<HTMLUListElement>(null);
  const items = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = React.useState<Pill | null>(null);
  React.useLayoutEffect(() => {
    const measure = () => {
      const el = focus >= 0 ? items.current[focus] : null;
      const box = list.current?.getBoundingClientRect();
      const r = el?.getBoundingClientRect();
      if (box && r)
        setPill({
          x: r.left - box.left,
          y: r.top - box.top,
          w: r.width,
          h: r.height,
        });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [focus]);

  return (
    <ul
      ref={list}
      className="relative mt-5 grid grid-cols-2 gap-x-4 gap-y-[5px] @[500px]:grid-cols-3 @[500px]:gap-x-[17px]"
    >
      <li
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 rounded-lg bg-[color:var(--hx-ss-line)] transition-[transform,width,height,opacity] duration-200 ease-out",
          (focus < 0 || !pill) && "opacity-0",
        )}
        style={
          pill
            ? {
                transform: `translate(${pill.x - 7}px, ${pill.y - 1.25}px)`,
                width: pill.w + 14,
                height: pill.h + 2.5,
              }
            : undefined
        }
      />
      {categories.map((c, i) => (
        <li key={c.id} className="relative">
          <button
            ref={(el) => {
              items.current[i] = el;
            }}
            type="button"
            aria-pressed={focus === i}
            onPointerEnter={(e) => e.pointerType === "mouse" && onHover(c.id)}
            onPointerLeave={(e) => e.pointerType === "mouse" && onHover(null)}
            onFocus={(e) =>
              e.currentTarget.matches(":focus-visible") && onKeyFocus(c.id)
            }
            onBlur={() => onKeyFocus(null)}
            onClick={() => onTap(c.id)}
            className={cn(
              "flex h-[22.5px] w-full items-center gap-2 text-left whitespace-nowrap outline-none transition-opacity duration-200 focus-visible:ring-2 focus-visible:ring-ring [-webkit-tap-highlight-color:transparent]",
              focus >= 0 && focus !== i && "opacity-45",
            )}
          >
            <span
              className="inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-[15px]"
              style={{ color: c.color }}
            >
              {c.icon}
            </span>
            <span className="min-w-0 truncate font-medium" title={c.label}>
              {c.label}
            </span>
            <span className="ml-auto pl-2 text-[color:var(--hx-ss-dim)] tabular-nums">
              {formatSize(sizes[i] ?? 0)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
