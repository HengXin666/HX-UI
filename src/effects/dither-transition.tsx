"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { resolveColors } from "@/backgrounds/use-frame-loop";
import { PixelField } from "./pixel-field";
import { bayer } from "./pixel-field-engine";
import { SWEEP_MS, sweepFar, sweepFront } from "./pixel-sweep";
import { DITHER_PALETTES, controlAt, ghostMatrix, glitchAt, glitchParams, liftAt, type DitherPaletteName } from "./dither-transition-core";

export interface DitherTransitionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Identity of the content; changing it sweeps a dither wave across and swaps the content behind the front */
  state: React.Key;
  children: React.ReactNode;
  /** control starts the wave at the pressed or focused control's centre, else at [0.5, 1]; a pair is 0-1 of the area */
  origin?: "control" | readonly [number, number];
  /** radial grows from the origin; linear travels along direction */
  shape?: "radial" | "linear";
  /** Linear travel direction, degrees: 0 up, 90 right */
  direction?: number;
  /** Named palette or colours ordered front to tail, var(--token) allowed */
  palette?: DitherPaletteName | readonly string[];
  /** Time scale */
  speed?: number;
  /** Multiplies the wave intensity, 0-2 */
  density?: number;
  /** Grid pitch, px */
  pixelSize?: number;
  /** Space between cells, px */
  gap?: number;
  /** RGB split and warp on the content, 0-2; 0 turns it off */
  glitch?: number;
  /** Bloom around lit cells, 0-1 */
  glow?: number;
  /** Border ring thickness in cells; 0 turns it off */
  ring?: number;
  /** How much the surface lifts while the wave runs, as a scale share */
  lift?: number;
  /** Called when the wave has finished */
  onDone?: () => void;
}

interface Control { x: number; y: number; w: number; h: number; radius: number; at: number; color: string }
interface Run { id: number; from: React.ReactNode; control: Control | null; origin: [number, number] | null }

const CONTROL = 'button, [role="button"], a[href], [data-dither-control]';

function rectIn(el: Element, root: HTMLElement): Control {
  const r = el.getBoundingClientRect(), o = root.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return { x: r.left - o.left - root.clientLeft, y: r.top - o.top - root.clientTop, w: r.width, h: r.height, radius: parseFloat(cs.borderTopLeftRadius) || 0, at: performance.now(), color: cs.backgroundColor };
}

function surfaceColor(el: HTMLElement | null): string {
  for (let n = el; n; n = n.parentElement) {
    const c = getComputedStyle(n).backgroundColor;
    if (c && c !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(c)) return c;
  }
  return "var(--background)";
}

function GlitchFilter({ id }: { id: string }) {
  // a clean main copy and two faint, nearly grey ghosts; the frame loop sets their gain and tint
  return (
    <filter id={id} x="-6%" y="-12%" width="112%" height="124%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0" result="s" />
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.02" numOctaves="1" seed="1" result="n" />
      <feDisplacementMap in="s" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="w" />
      {[0, 1, 2].map((ch) => (
        <React.Fragment key={ch}>
          <feColorMatrix in="w" type="matrix" values={ghostMatrix(ch, 1, 0)} result={`c${ch}`} />
          <feOffset in={`c${ch}`} dx="0" dy="0" result={`o${ch}`} />
        </React.Fragment>
      ))}
      <feBlend in="o0" in2="o1" mode="screen" result="rg" />
      <feBlend in="rg" in2="o2" mode="screen" />
    </filter>
  );
}

/** Wraps any surface; when `state` changes a multicolour dither wave sweeps from the pressed control, the old content glitches out and the new content resolves behind the front */
export function DitherTransition({
  state, children, origin = "control", shape = "radial", direction = 0, palette = "prism", speed = 1, density = 1, pixelSize = 4, gap = 0.5,
  glitch = 1, glow = 0.35, ring = 2.5, lift = 0.02, onDone, className, style, onPointerDownCapture, ...rest
}: DitherTransitionProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const fromLayer = React.useRef<HTMLDivElement>(null);
  const toLayer = React.useRef<HTMLDivElement>(null);
  const cleanLayer = React.useRef<HTMLDivElement>(null);
  const cover = React.useRef<HTMLCanvasElement>(null);
  const uid = `hx-dt-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const committed = React.useRef(children);
  const pressed = React.useRef<Control | null>(null);
  const runs = React.useRef(0);
  const [prevState, setPrevState] = React.useState(state);
  const [run, setRun] = React.useState<Run | null>(null);
  const onDoneRef = React.useRef(onDone);
  onDoneRef.current = onDone;

  if (prevState !== state) {
    setPrevState(state);
    if (!reduce) {
      const recent = pressed.current && performance.now() - pressed.current.at < 2500 ? pressed.current : null;
      setRun({ id: ++runs.current, from: committed.current, control: origin === "control" ? recent : null, origin: origin === "control" ? null : [origin[0], origin[1]] });
    }
  }
  React.useLayoutEffect(() => { committed.current = children; });

  const capture = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDownCapture?.(e);
    const el = (e.target as Element).closest?.(CONTROL);
    if (root.current && el && root.current.contains(el)) pressed.current = rectIn(el, root.current);
  };

  const [geo, setGeo] = React.useState<{ ox: number; oy: number; w: number; h: number; aspect: number } | null>(null);
  React.useLayoutEffect(() => {
    const el = root.current;
    if (!run || !el) { setGeo(null); return; }
    let control = run.control;
    if (!control && !run.origin) {
      const focus = document.activeElement?.closest?.(CONTROL);
      if (focus && el.contains(focus)) control = rectIn(focus, el);
    }
    const w = el.clientWidth, h = el.clientHeight;
    const [ox, oy] = run.origin ? [run.origin[0] * w, run.origin[1] * h] : control ? [control.x + control.w / 2, control.y + control.h / 2] : [w / 2, h];
    const radial = shape !== "linear";
    // a wide control sends out a wide, flat front
    const aspect = radial && control ? Math.min(1, Math.max(0.35, Math.sqrt(control.h / Math.max(1, control.w)) * 1.1)) : 1;
    setGeo({ ox, oy, w, h, aspect });
    const far = sweepFar({ w, h, ox, oy, radial, direction });
    const fromEl = fromLayer.current, toEl = toLayer.current, cv = cover.current;
    const offset = (n: HTMLElement | null) => {
      if (!n) return [0, 0];
      const a = n.getBoundingClientRect(), o = el.getBoundingClientRect();
      return [a.left - o.left - el.clientLeft, a.top - o.top - el.clientTop];
    };
    const fo = offset(fromEl), to = offset(toEl);
    const a = (direction * Math.PI) / 180, ux = Math.sin(a), uy = -Math.cos(a);
    const mask = (n: HTMLElement | null, off: number[], edge: number, hide: boolean, k: number) => {
      if (!n) return;
      const soft = 10;
      const inner = hide ? "transparent" : "#000", outer = hide ? "#000" : "transparent";
      let img: string;
      if (radial) {
        const r = Math.max(1, edge + soft), stop = (Math.max(0, edge - soft) / r) * 100;
        img = `radial-gradient(${r / k}px ${r}px at ${ox - off[0]}px ${oy - off[1]}px, ${inner} ${stop}%, ${outer} 100%)`;
      }
      else {
        const L = Math.abs(n.offsetWidth * ux) + Math.abs(n.offsetHeight * uy);
        const s = edge + (ox - off[0] - n.offsetWidth / 2) * ux + (oy - off[1] - n.offsetHeight / 2) * uy + L / 2;
        img = `linear-gradient(${direction}deg, ${inner} ${s - soft}px, ${outer} ${s + soft}px)`;
      }
      n.style.maskImage = img;
      n.style.setProperty("-webkit-mask-image", img);
    };

    const fill = resolveColors(el, [surfaceColor(el)])[0];
    let next: [number, number, number] | null = null;
    // the next control resolves clean as soon as the front passes: hidden in the glitching layer, shown alone from an unfiltered copy
    let held = null as HTMLElement | null, shown = null as HTMLElement | null;
    if (control && toEl) {
      const list = Array.from(toEl.querySelectorAll<HTMLElement>(CONTROL));
      let bi = -1, bd = Infinity;
      for (let i = 0; i < list.length; i++) {
        const r = rectIn(list[i], el), d = Math.hypot(r.x + r.w / 2 - control.x - control.w / 2, r.y + r.h / 2 - control.y - control.h / 2);
        if (d < bd) { bd = d; bi = i; }
      }
      const best = bi >= 0 ? list[bi] : null;
      if (best) {
        next = resolveColors(el, [surfaceColor(best)])[0];
        const twin = cleanLayer.current?.querySelectorAll<HTMLElement>(CONTROL)[bi];
        if (twin && glitch > 0) { held = best; shown = twin; held.style.visibility = "hidden"; shown.style.visibility = "visible"; }
      }
    }
    const rgb = (c: [number, number, number]) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // the cover reaches past the control so its glitch copies are hidden too
    const pad = 18 * glitch;
    const area = control && { x: control.x - pad, y: control.y - pad, w: control.w + pad * 2, h: control.h + pad * 2, radius: control.radius + pad };
    if (cv && area) {
      cv.style.left = `${area.x}px`; cv.style.top = `${area.y}px`; cv.style.width = `${area.w}px`; cv.style.height = `${area.h}px`;
      cv.style.borderRadius = `${area.radius}px`;
      cv.width = Math.round(area.w * dpr); cv.height = Math.round(area.h * dpr);
    }
    const drawCover = (ms: number) => {
      const ctx = cv?.getContext("2d");
      if (!cv || !ctx || !area) return;
      const { hide, show } = controlAt(ms);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, area.w, area.h);
      const cols = Math.ceil(area.w / pixelSize), rows = Math.ceil(area.h / pixelSize);
      const paint = (level: number, color: string) => {
        if (level <= 0) return;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) if (level >= 1 || bayer(k, j, "bayer4") < level) ctx.rect(k * pixelSize, j * pixelSize, pixelSize, pixelSize);
        ctx.fill();
      };
      // a clean copy of the control's face, so the dither reads crisp over the glitching layer
      if (hide > 0 && hide < 1 && control!.color && !/rgba\([^)]*,\s*0\)$/.test(control!.color)) {
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(pad, pad, control!.w, control!.h, control!.radius);
        else ctx.rect(pad, pad, control!.w, control!.h);
        ctx.clip();
        ctx.fillStyle = control!.color;
        ctx.fillRect(0, 0, area.w, area.h);
        ctx.restore();
      }
      paint(hide, rgb(fill));
      if (next && show > 0) {
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(pad, pad, control!.w, control!.h, control!.radius);
        else ctx.rect(pad, pad, control!.w, control!.h);
        ctx.clip();
        paint(show, rgb(next));
        ctx.restore();
      }
    };

    const filters = [fromEl, toEl].map((n) => (n ? root.current?.querySelector<SVGFilterElement>(`#${n.dataset.filter}`) : null));
    const setGlitch = (n: HTMLElement | null, f: SVGFilterElement | null | undefined, k: number, seed: number) => {
      if (!n) return;
      if (k <= 0.01 || !f) { n.style.filter = ""; return; }
      const p = glitchParams(k, !radial && Math.abs(ux) > 0.7, n === toEl);
      const prim = f.children;
      prim[0].setAttribute("stdDeviation", String(p.blur));
      prim[1].setAttribute("seed", String(seed));
      prim[2].setAttribute("scale", String(p.warp));
      [p.r, p.g, p.b].forEach(([dx, dy], i) => {
        prim[3 + i * 2].setAttribute("values", i === 1 ? ghostMatrix(1, 1, 0) : ghostMatrix(i, p.ghost, p.tint));
        prim[4 + i * 2].setAttribute("dx", String(dx));
        prim[4 + i * 2].setAttribute("dy", String(dy));
      });
      n.style.filter = `url(#${f.id})`;
    };

    const total = SWEEP_MS;
    const begin = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const ms = (now - begin) * speed;
      const { reach, launched, band, clear, aspect: k } = sweepFront(far, ms, { aspect });
      const edge = launched ? reach - band * 0.3 : -40;
      // new content trails the front and resolves as the inside clears
      const reveal = launched ? Math.max(Math.min(edge, 50), edge - far * 0.75, clear - far * 0.2) : -40;
      mask(fromEl, fo, edge, true, k);
      mask(cv, [area?.x ?? 0, area?.y ?? 0], edge, true, k);
      for (const n of [toEl, shown && cleanLayer.current]) if (n) { n.style.opacity = launched ? "" : "0"; mask(n, to, reveal, false, k); }
      const g = glitchAt(ms), seed = 1 + Math.floor(ms / 120);
      setGlitch(fromEl, filters[0], g.from * glitch, seed);
      setGlitch(toEl, filters[1], g.to * glitch * (launched ? 1 : 0), seed + 7);
      drawCover(ms);
      el.style.transform = lift ? `scale(${1 + lift * liftAt(ms)})` : "";
      if (ms < total) raf = requestAnimationFrame(frame);
      else {
        for (const n of [toEl]) if (n) { n.style.maskImage = ""; n.style.removeProperty("-webkit-mask-image"); n.style.filter = ""; n.style.opacity = ""; }
        if (held) held.style.visibility = "";
        el.style.transform = "";
        setRun(null);
        onDoneRef.current?.();
      }
    };
    frame(begin);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (toEl) { toEl.style.maskImage = ""; toEl.style.removeProperty("-webkit-mask-image"); toEl.style.filter = ""; toEl.style.opacity = ""; }
      if (held) held.style.visibility = "";
      el.style.transform = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.id]);

  const colors = typeof palette === "string" ? DITHER_PALETTES[palette] : palette;
  const layer = "min-w-0 [grid-area:1/1]";
  return (
    <div
      ref={root}
      data-slot="dither-transition"
      data-state={run ? "sweeping" : "idle"}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ display: "grid", ...style }}
      onPointerDownCapture={capture}
      {...rest}
    >
      <div ref={toLayer} data-filter={`${uid}-to`} className={layer}>{children}</div>
      {run?.control && glitch > 0 && (
        <div ref={cleanLayer} className={cn(layer, "pointer-events-none invisible")} aria-hidden inert>
          {children}
        </div>
      )}
      {run && (
        <div ref={fromLayer} data-filter={`${uid}-from`} className={cn(layer, "pointer-events-none")} aria-hidden inert>
          {run.from}
        </div>
      )}
      {run?.control && <canvas ref={cover} aria-hidden className="pointer-events-none absolute" />}
      {run && geo && (
        <PixelField
          key={run.id}
          mode={{ kind: "sweep", shape, ring, aspect: geo.aspect }}
          trigger="once"
          duration={SWEEP_MS}
          origin={[geo.ox / Math.max(1, geo.w), geo.oy / Math.max(1, geo.h)]}
          direction={direction}
          palette={colors}
          pixelSize={pixelSize}
          gap={gap}
          density={density}
          speed={speed}
          glow={glow}
          className="z-10"
        />
      )}
      {run && (
        <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
          <GlitchFilter id={`${uid}-from`} />
          <GlitchFilter id={`${uid}-to`} />
        </svg>
      )}
    </div>
  );
}
