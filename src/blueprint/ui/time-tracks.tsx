"use client";

import type { CSSProperties, ReactNode } from "react";
import { axisTicks, fmtTick, stepsPaths, TT_W, wavePath } from "./time-tracks-model";

/**
 * TimeTracks: a mini DAW strip. Several tracks share one time axis [t0, t1]: a waveform, a
 * piano-roll of notes, loudness bars, rows of hit markers, a film strip of thumbnails and labelled
 * spans. Built for blueprint card bodies (`renderNodeBody`) and side panels; plain HTML + one svg
 * per track, no hooks, no state.
 *
 * Playhead: set `--hx-tt-at` (0..1 inside [t0, t1]) on any ancestor; the cursor follows it with no
 * React render, hidden outside 0..1. Clicks on the plot call `onSeek(t)`; the plot and spans carry
 * `data-nodrag`, so on a blueprint card they never start a drag or select the card.
 * Colours: `tone` = "accent" (the card's `--bp-accent`), "muted", or 1-5 (`--chart-N`); theme vars `--hx-tt-line`
 * (separators, beat lines) and `--hx-tt-cursor` (playhead).
 */

export type TimeTrackTone = "accent" | "muted" | 1 | 2 | 3 | 4 | 5;

/** A stretch of time with a value: a note (steps), a loudness bar (bars) or a labelled span (spans). */
export interface TimeSpan {
  readonly id?: string;
  readonly t0: number;
  readonly t1: number;
  /** steps: the pitch (any scale); bars: height 0..1. */
  readonly v?: number | null;
  readonly label?: ReactNode;
  /** Emphasised (a stressed syllable, the active span). */
  readonly strong?: boolean;
  readonly tone?: TimeTrackTone;
}
/** An instant on a marks track, drawn as a tick in row `row` (0 = top). `v` 0..1 = tick strength. */
export interface TimeMark { readonly t: number; readonly row?: number; readonly v?: number; readonly tone?: TimeTrackTone }
export interface TimeImage { readonly t0: number; readonly t1: number; readonly src: string; readonly alt?: string }

interface TrackBase {
  readonly id: string;
  readonly label?: ReactNode;
  /** Track height in px. */
  readonly height?: number;
  readonly tone?: TimeTrackTone;
  /** Shown in the plot when the track has no data ("not collected" ...). */
  readonly empty?: ReactNode;
}
export type TimeTrack =
  /** Amplitudes 0..1 spread evenly over [t0, t1] (mirrored bars). */
  | (TrackBase & { readonly kind: "wave"; readonly values: readonly number[] })
  /** Piano roll: each span is a bar at height `v` inside `range` (default: data min..max), joined by a thin line. */
  | (TrackBase & { readonly kind: "steps"; readonly items: readonly TimeSpan[]; readonly range?: readonly [number, number] })
  /** Bars from the floor, height `v` 0..1; strong bars are solid; labels show when a bar is wide enough. */
  | (TrackBase & { readonly kind: "bars"; readonly items: readonly TimeSpan[] })
  /** Rows of ticks (kick / snare / hat ...); `rows` labels them. */
  | (TrackBase & { readonly kind: "marks"; readonly marks: readonly TimeMark[]; readonly rows?: readonly ReactNode[] })
  /** Thumbnails, each covering its own time range. */
  | (TrackBase & { readonly kind: "images"; readonly images: readonly TimeImage[] })
  /** Labelled blocks (lines, sections); `onPick` makes them buttons. */
  | (TrackBase & { readonly kind: "spans"; readonly items: readonly TimeSpan[]; readonly onPick?: (span: TimeSpan) => void });

export interface TimeTracksProps {
  readonly t0: number;
  readonly t1: number;
  readonly tracks: readonly TimeTrack[];
  /** Vertical guide lines through every track (beats). */
  readonly grid?: readonly number[];
  /** Time labels on the axis row; default true. */
  readonly axis?: boolean;
  /** Width of the label column in px; default 52. 0 hides labels. */
  readonly labelWidth?: number;
  /** Click on a plot: the time under the pointer. */
  readonly onSeek?: (t: number) => void;
  readonly className?: string;
}

const toneVar = (t: TimeTrackTone | undefined) =>
  t === "muted" ? "var(--muted-foreground)" : typeof t === "number" ? `var(--chart-${t})` : "var(--bp-accent, var(--hx-bp-accent, var(--primary)))";
const pct = (n: number) => `${Math.round(n * 10000) / 100}%`;
const r1 = (n: number) => Math.round(n * 10) / 10;

function plot(tr: TimeTrack, x: (t: number) => number, h: number): ReactNode {
  switch (tr.kind) {
    case "wave":
      return tr.values.length
        ? <svg className="bp-tt-svg" viewBox={`0 0 ${TT_W} ${h}`} preserveAspectRatio="none" aria-hidden><path className="bp-tt-wave" d={wavePath(tr.values, h)} /></svg>
        : null;
    case "steps": {
      const p = stepsPaths(tr.items, x, h, tr.range);
      return (
        <svg className="bp-tt-svg" viewBox={`0 0 ${TT_W} ${h}`} preserveAspectRatio="none" aria-hidden>
          <path className="bp-tt-join" d={p.join} /><path className="bp-tt-note" d={p.notes} /><path className="bp-tt-note" data-strong d={p.strong} />
        </svg>
      );
    }
    case "bars":
      return tr.items.map((s, i) => {
        const a = x(s.t0), b = x(s.t1);
        const v = Math.max(0.04, Math.min(1, s.v ?? 0));
        return (
          <span key={s.id ?? i} className="bp-tt-bar" data-strong={s.strong || undefined}
            style={{ left: pct(a), width: pct(Math.max(0.002, b - a)), height: pct(v), ...(s.tone ? { "--bp-tt-c": toneVar(s.tone) } : {}) } as CSSProperties}>
            {s.label != null && b - a > 0.018 ? <span className="bp-tt-bar-label">{s.label}</span> : null}
          </span>
        );
      });
    case "marks": {
      const rows = Math.max(1, tr.rows?.length ?? 1 + Math.max(0, ...tr.marks.map((m) => m.row ?? 0)));
      const rh = h / rows;
      return (
        <>
          {tr.rows?.map((r, i) => <span key={i} className="bp-tt-row-label" style={{ top: r1(i * rh), height: r1(rh) }}>{r}</span>)}
          {tr.marks.map((m, i) => {
            const row = m.row ?? 0;
            return <span key={i} className="bp-tt-mark" style={{ left: pct(x(m.t)), top: r1(row * rh + 2), height: r1(Math.max(3, (rh - 4) * (0.45 + 0.55 * Math.min(1, m.v ?? 1)))),
              "--bp-tt-c": toneVar(m.tone ?? ((row % 5) + 1) as TimeTrackTone) } as CSSProperties} />;
          })}
        </>
      );
    }
    case "images":
      return tr.images.map((im, i) => {
        const a = Math.max(0, x(im.t0)), b = Math.min(1, x(im.t1));
        return b > a ? <img key={i} className="bp-tt-img" src={im.src} alt={im.alt ?? ""} loading="lazy" decoding="async" draggable={false}
          style={{ left: pct(a), width: pct(b - a) }} /> : null;
      });
    case "spans":
      return tr.items.map((s, i) => {
        const a = Math.max(0, x(s.t0)), b = Math.min(1, x(s.t1));
        if (b <= a) return null;
        const style = { left: pct(a), width: pct(b - a), ...(s.tone ? { "--bp-tt-c": toneVar(s.tone) } : {}) } as CSSProperties;
        return tr.onPick
          ? <button key={s.id ?? i} type="button" className="bp-tt-span" data-nodrag data-strong={s.strong || undefined} data-span={s.id}
              style={style} onClick={(e) => { e.stopPropagation(); tr.onPick?.(s); }}>{s.label}</button>
          : <span key={s.id ?? i} className="bp-tt-span" data-strong={s.strong || undefined} data-span={s.id} style={style}>{s.label}</span>;
      });
  }
}

const has = (tr: TimeTrack) =>
  tr.kind === "wave" ? tr.values.length > 0 : tr.kind === "marks" ? tr.marks.length > 0 : tr.kind === "images" ? tr.images.length > 0 : tr.items.length > 0;

export function TimeTracks({ t0, t1, tracks, grid, axis = true, labelWidth = 52, onSeek, className }: TimeTracksProps) {
  const span = Math.max(1e-6, t1 - t0);
  const x = (t: number) => (t - t0) / span;
  const ticks = axisTicks(t0, t1);
  const seek = onSeek
    ? (e: React.MouseEvent<HTMLDivElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek(t0 + ((e.clientX - r.left) / Math.max(1, r.width)) * span);
      }
    : undefined;
  return (
    <div className={className ? `bp-tt ${className}` : "bp-tt"} style={{ "--bp-tt-label": `${labelWidth}px` } as CSSProperties}>
      <div className="bp-tt-body">
        <div className="bp-tt-plot-col" data-nodrag={onSeek ? true : undefined} onClick={seek} data-seek={onSeek ? true : undefined}>
          {grid?.map((g, i) => { const a = x(g); return a >= 0 && a <= 1 ? <span key={i} className="bp-tt-grid" style={{ left: pct(a) }} /> : null; })}
        </div>
        <div className="bp-tt-cursor-col" aria-hidden><span className="bp-tt-cursor" /></div>
        {tracks.map((tr) => {
          const h = tr.height ?? (tr.kind === "images" ? 40 : tr.kind === "spans" ? 22 : 28);
          return (
            <div key={tr.id} className="bp-tt-track" data-kind={tr.kind} style={{ height: h, ...(tr.tone ? { "--bp-tt-c": toneVar(tr.tone) } : {}) } as CSSProperties}>
              {labelWidth > 0 ? <div className="bp-tt-label">{tr.label}</div> : null}
              <div className="bp-tt-plot">{has(tr) ? plot(tr, x, h) : tr.empty != null ? <span className="bp-tt-empty">{tr.empty}</span> : null}</div>
            </div>
          );
        })}
        {axis ? (
          <div className="bp-tt-track bp-tt-axis" data-kind="axis">
            {labelWidth > 0 ? <div className="bp-tt-label" /> : null}
            <div className="bp-tt-plot">{ticks.map((t) => <span key={t} className="bp-tt-tick" style={{ left: pct(x(t)) }}>{fmtTick(t)}</span>)}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
