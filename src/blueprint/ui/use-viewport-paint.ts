"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { BlueprintEditor, Viewport } from "./editor";

/**
 * Pan / zoom never re-render React: every viewport change writes the world transform, the grid
 * layer (a transform on pan, background size on zoom), the `--bp-z` variable (comment titles scale with it) and the level of detail
 * (`data-lod` = full | low | box, consumed by blueprint.css) straight to the DOM.
 *
 * `--bp-z` is NOT set on the root: a custom property there is inherited by every element of the
 * canvas, so each zoom frame restyled the whole graph (about 55k elements and 350ms per frame on a
 * 2,000-card board). Only the elements that read it get it: comments and pinned bubbles inline
 * (a handful), node headers through a one-rule sheet that is updated only at the "low" level of
 * detail (where their title size follows the zoom).
 */
let scopes = 0;
/** How far the `.bp-grid` layer reaches past the canvas (blueprint.css), >= the largest major cell (128 x ZOOM.max). */
const GRID_BLEED = 320;

export function useViewportPaint(
  ed: BlueprintEditor, rootRef: RefObject<HTMLElement | null>, worldRef: RefObject<HTMLElement | null>,
  lod: { readonly low: number; readonly box: number },
) {
  const marks = useRef<() => void>(() => undefined);
  // comments / bubbles mounted by a commit get the current zoom too
  useLayoutEffect(() => marks.current());
  // a layout effect: the first transform and level of detail are in place before the first frame
  useLayoutEffect(() => {
    const root = rootRef.current;
    const world = worldRef.current;
    if (!root || !world) return;
    const scope = `bp${++scopes}`;
    root.dataset.bpScope = scope;
    // comments and pinned bubbles (few) get it inline; node headers read it only at the "low" level
    // of detail, through a one-rule sheet that changes only then
    const comments = world.getElementsByClassName("bp-comment");
    const notes = world.getElementsByClassName("bp-note");
    const headSheet = document.createElement("style");
    headSheet.textContent = `.bp-root[data-bp-scope="${scope}"][data-lod="low"] .bp-head { --bp-z: 1; }`;
    document.head.appendChild(headSheet);
    const zHead = (headSheet.sheet?.cssRules[0] as CSSStyleRule | undefined)?.style;
    const markAll = (z: string) => {
      for (const el of comments) if ((el as HTMLElement).style.getPropertyValue("--bp-z") !== z) (el as HTMLElement).style.setProperty("--bp-z", z);
      for (const el of notes) if ((el as HTMLElement).dataset.pinned !== undefined && (el as HTMLElement).style.getPropertyValue("--bp-z") !== z) (el as HTMLElement).style.setProperty("--bp-z", z);
    };
    marks.current = () => markAll(String(ed.viewport.z));
    let lastZ = "";
    let lastSize = "";
    const grid = root.querySelector<HTMLElement>(":scope > .bp-grid");
    const paint = (v: Viewport) => {
      world.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
      const a = 128 * v.z, b = 16 * v.z;
      // minor grid lines disappear when they would be closer than ~7px; size changes only on zoom
      const size = v.z < 0.45 ? `${a}px ${a}px, ${a}px ${a}px, 0 0, 0 0` : `${a}px ${a}px, ${a}px ${a}px, ${b}px ${b}px, ${b}px ${b}px`;
      const target = grid ?? root;
      if (size !== lastSize) {
        lastSize = size;
        target.style.backgroundSize = size;
      }
      // the grid layer starts 320px outside the canvas: shift it by the pan modulo one major cell
      const mod = (n: number) => ((n % a) + a) % a;
      if (grid) grid.style.transform = `translate(${mod(v.x + GRID_BLEED)}px, ${mod(v.y + GRID_BLEED)}px)`;
      else root.style.backgroundPosition = `${v.x}px ${v.y}px`;
      const z = String(v.z);
      const next = v.z < lod.box ? "box" : v.z < lod.low ? "low" : "full";
      if (z !== lastZ) {
        lastZ = z;
        markAll(z);
        if (next === "low") zHead?.setProperty("--bp-z", z);
      }
      if (root.dataset.lod !== next) root.dataset.lod = next;
    };
    paint(ed.viewport);
    const off = ed.onViewport(paint);
    return () => {
      off();
      headSheet.remove();
      marks.current = () => undefined;
      if (root.dataset.bpScope === scope) delete root.dataset.bpScope;
    };
  }, [ed, rootRef, worldRef, lod.low, lod.box]);
}
