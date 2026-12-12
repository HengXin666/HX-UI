// StorageScan timeline: how big each category is at a moment of a scan or a cleanup

import type { ReactNode } from "react";

export interface StorageCategory {
  id: string;
  label: string;
  /** Size in the unit formatSize prints, such as GB */
  size: number;
  /** Block color, any CSS color; var(--token) and oklch(from ...) work */
  color: string;
  icon?: ReactNode;
  /** Line shown under the counter while this category is hovered or tapped */
  detail?: ReactNode;
  /** Paths flashed after "Calculating" while this category is being scanned */
  paths?: readonly string[];
}

export interface StorageCleanup {
  /** Category this cleanup shrinks */
  category: string;
  /** Size left once it is done; 0 removes the block */
  keep?: number;
  /** Button label, such as "Clear caches" */
  action: ReactNode;
  /** Footer line offering it */
  message: ReactNode;
  /** Header line while it runs, such as "Clearing caches" */
  progress: ReactNode;
  /** Paths flashed after the progress line */
  paths?: readonly string[];
}

export type StoragePhase =
  | { kind: "idle" }
  | { kind: "scan"; start: number }
  | { kind: "clean"; start: number; index: number };

export interface StorageTiming {
  scan: number;
  /** Share of each category's window that overlaps the next one, 0..0.95 */
  overlap: number;
  clean: number;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Phase progress 0..1 at time now (ms) */
export function phaseProgress(
  phase: StoragePhase,
  now: number,
  timing: StorageTiming,
) {
  if (phase.kind === "idle") return 1;
  const d = phase.kind === "scan" ? timing.scan : timing.clean;
  return d <= 0 ? 1 : clamp01((now - phase.start) / d);
}

/** Scan window of category i: categories start one after another and overlap */
function scanWindow(i: number, n: number, overlap: number) {
  const o = Math.min(0.95, Math.max(0, overlap));
  const w = 1 / ((n - 1) * (1 - o) + 1);
  return { from: i * w * (1 - o), w };
}

export interface StorageSnapshot {
  sizes: number[];
  total: number;
  /** Category being scanned or cleaned, -1 when none */
  active: number;
  /** 0..1 progress inside the active category, drives the path ticker */
  local: number;
}

/**
 * Sizes at a moment. cleaned[k] is true for cleanups that already ran; the running cleanup is in phase.
 */
export function snapshot(
  categories: readonly StorageCategory[],
  cleanups: readonly StorageCleanup[],
  cleaned: readonly boolean[],
  phase: StoragePhase,
  now: number,
  timing: StorageTiming,
): StorageSnapshot {
  const n = categories.length;
  const p = phaseProgress(phase, now, timing);
  const sizes = categories.map((c) => {
    const k = cleanups.findIndex((u, j) => cleaned[j] && u.category === c.id);
    return k >= 0 ? Math.min(c.size, cleanups[k].keep ?? 0) : c.size;
  });
  let active = -1,
    local = 0;
  if (phase.kind === "scan") {
    for (let i = 0; i < n; i++) {
      const { from, w } = scanWindow(i, n, timing.overlap);
      const q = clamp01((p - from) / w);
      sizes[i] *= easeInOut(q);
      if (q > 0 && q < 1) {
        active = i;
        local = q;
      }
    }
    if (p >= 1) active = -1;
  } else if (phase.kind === "clean") {
    const u = cleanups[phase.index];
    const i = categories.findIndex((c) => c.id === u?.category);
    if (i >= 0) {
      const keep = Math.min(sizes[i], u.keep ?? 0);
      sizes[i] = sizes[i] - (sizes[i] - keep) * easeOut(p);
      active = p < 1 ? i : -1;
      local = p;
    }
  }
  return { sizes, total: sizes.reduce((s, v) => s + v, 0), active, local };
}

/** Size a cleanup frees */
export function freedBy(
  categories: readonly StorageCategory[],
  u: StorageCleanup,
) {
  const c = categories.find((x) => x.id === u.category);
  return c ? Math.max(0, c.size - Math.min(c.size, u.keep ?? 0)) : 0;
}

/** The path a ticker shows at progress q through a list */
export function pathAt(paths: readonly string[] | undefined, q: number) {
  if (!paths?.length) return "";
  return paths[Math.min(paths.length - 1, Math.floor(q * paths.length))];
}
