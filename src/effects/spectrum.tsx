"use client";
/**
 * Spectrum: shared rainbow light primitive. edge lights the rim of a rounded surface, band paints a color wave behind (and optionally over) content, distort melts content through blur and RGB fringes.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import {
  DISTORT_MS,
  EDGE_MS,
  RING_GROW_MS,
  RING_HOLD_MS,
  RING_RETRACT_MS,
  clamp01,
  conicStops,
  resolvePalette,
  ringScaleStops,
  ringStops,
  type SpectrumMode,
  type SpectrumPalette,
  type SpectrumShape,
  type SpectrumTrigger,
} from "./spectrum-palette";
import type { DotsFrame, DotsPainter } from "./spectrum-dots";
import { BAND_SHARE, DISTORT_IDLE, applyDistort, bandStops, distortAt, distortPeak, distortReach, innerStops, irisStops, rimStops, wipeStops, type DistortSweep } from "./spectrum-distort";
import type { EdgePainter } from "./spectrum-edge";

export interface SpectrumProps extends Omit<React.AllHTMLAttributes<HTMLElement>, "children" | "as"> {
  children?: React.ReactNode;
  /** edge rim light and bloom; band a color wave inside the surface; distort a blur and fringe transition on the content */
  mode?: SpectrumMode;
  /** band only: ring a wavefront from origin; dots an LED skyline on the bottom edge */
  shape?: SpectrumShape;
  /** always loops; hover runs while hovered, pressed or focused (ring: one wave per entry); once runs on mount; play runs each time play grows; value follows value */
  trigger?: SpectrumTrigger;
  /** Run counter for trigger="play"; 0 never runs */
  play?: number;
  /** 0..1 for trigger="value": edge brightness, ring radius share, dots level, distort progress */
  value?: number;
  /** Palette name or CSS colors (tokens welcome) */
  palette?: SpectrumPalette;
  /** Time multiplier; 1 is the reference timing */
  speed?: number;
  /** Brightness multiplier, 0..2 */
  intensity?: number;
  /** px. edge bloom reach; ring body thickness (unset: the band scales with the radius); dots max height; distort peak blur */
  spread?: number;
  /** Rim width, px (edge, distort afterglow) */
  width?: number;
  /** Ring center as a CSS position; each ring wave keeps the origin it started from */
  origin?: string;
  /** How far the ring travels, px; defaults to the surface diagonal */
  reach?: number;
  /** Ring also tints the content above it (lighten in light themes, darken in dark) */
  ink?: boolean;
  /** Dots cell size, px */
  density?: number;
  /** Dots: a packet sweeps back and forth along the edge instead of the level mound (thinking) */
  scan?: boolean;
  /** Dots: cells streak off toward origin and stay hidden; turning it back to false streams them in again */
  exit?: boolean;
  /** px. distort peak RGB split; edge shift between prism bands, wider gives longer fringes */
  split?: number;
  /** distort: called when the content is least readable, swap state here */
  onPeak?: () => void;
  /** distort: melt frosts the whole surface and swaps at the peak; wipe frosts only the moving front */
  sweep?: DistortSweep;
  /** distort: rendered after the content and above the light, so controls stay crisp */
  keep?: React.ReactNode;
  as?: React.ElementType;
}

const TOUCH_LINGER_MS = 1200;
/** Ring waves alive at once; older ones finish under newer ones */
const MAX_WAVES = 4;

type Wave = { id: number; origin: string };
/** Edge loop phase shown under reduced motion: long white runs on both long edges with fringes at their ends */
const EDGE_REST_PHASE = 0.3;
/** Canvas overhang around an edge host, px: room for bloom and light leaks */
const edgePad = (spread: number, width: number) => Math.ceil(spread * 2 + width);

/** First token of a CSS position as a 0..1 share of the width; px needs the width so only % and keywords count */
const originX = (o: string) => {
  const x = o.trim().split(/\s+/)[0];
  if (x === "left") return 0;
  if (x === "right") return 1;
  return x.endsWith("%") ? clamp01(parseFloat(x) / 100) : 0.5;
};

/** Hovered, pressed or focused; touch counts while the finger is down and a moment after */
function useEngaged(rest: Pick<React.HTMLAttributes<HTMLElement>, "onPointerEnter" | "onPointerLeave" | "onPointerDown" | "onPointerUp" | "onPointerCancel" | "onFocus" | "onBlur">) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const handlers: React.HTMLAttributes<HTMLElement> = {
    onPointerEnter: (e) => { if (e.pointerType === "mouse") setHover(true); rest.onPointerEnter?.(e); },
    onPointerLeave: (e) => { setHover(false); if (e.pointerType === "mouse") setPress(false); rest.onPointerLeave?.(e); },
    onPointerDown: (e) => { setPress(true); rest.onPointerDown?.(e); },
    onPointerUp: (e) => {
      /* touch has no hover, so the light lingers briefly after a tap instead of vanishing with the finger */
      if (e.pointerType === "mouse") setPress(false);
      else setTimeout(() => setPress(false), TOUCH_LINGER_MS);
      rest.onPointerUp?.(e);
    },
    onPointerCancel: (e) => { setPress(false); rest.onPointerCancel?.(e); },
    onFocus: (e) => { if ((e.target as HTMLElement).matches?.(":focus-visible")) setFocus(true); rest.onFocus?.(e); },
    onBlur: (e) => { setFocus(false); rest.onBlur?.(e); },
  };
  return [hover || press || focus, handlers] as const;
}

/** Runs cb with (seconds, dt) on rAF while the host is on screen and the tab is visible */
function useVisibleFrames(host: React.RefObject<HTMLElement | null>, enabled: boolean, cb: (t: number, dt: number) => void) {
  const cbRef = React.useRef(cb);
  cbRef.current = cb;
  React.useEffect(() => {
    const el = host.current;
    if (!enabled || !el) return;
    let raf = 0;
    let onScreen = true;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      cbRef.current(now / 1000, dt);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = onScreen && document.visibilityState === "visible";
      if (run && !raf) { last = 0; raf = requestAnimationFrame(tick); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); cancelAnimationFrame(raf); };
  }, [host, enabled]);
}

function useSize(host: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [host]);
  return size;
}

export function Spectrum({
  children, mode = "edge", shape = "ring", trigger = "always", play = 0, value = 0, palette = mode === "band" && shape === "ring" ? "aurora" : mode === "distort" ? "prism" : mode === "edge" ? "spectral" : "rainbow",
  speed = 1, intensity = 1, spread, width = 2, sweep = "melt", origin = mode === "distort" ? "50% 92%" : shape === "dots" && mode === "band" ? "92% 100%" : "50% 50%", reach, ink = false, density, split = mode === "edge" ? 7 : 3, onPeak, keep, scan = false, exit = false, as: Tag = "div", className, style, ...rest
}: SpectrumProps) {
  const reduced = useReducedMotion();
  const host = React.useRef<HTMLElement>(null);
  const [engaged, handlers] = useEngaged(rest);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const size = useSize(host);
  const colors = resolvePalette(palette);
  const v = clamp01(value);
  const sp = Math.max(0.05, speed);
  const ring = mode === "band" && shape === "ring";
  const dots = mode === "band" && shape === "dots";
  const css = mode === "edge" || ring;
  const sprd = spread ?? (mode === "edge" ? 14 : ring ? 40 : dots ? 34 : 12);
  const cell = density ?? 3;

  /* ring one-shots are separate wave layers, so a new press never cuts the wave still running */
  const waveRing = ring && (trigger === "play" || trigger === "once" || trigger === "hover");
  const lit = trigger === "always" || trigger === "value" || (trigger === "hover" && engaged && !ring) || (reduced && trigger !== "hover" && mode === "edge");
  const runKey = trigger === "play" ? play : trigger === "once" && mounted ? 1 : 0;
  const run = css && !waveRing && !reduced && runKey > 0 && (trigger === "play" || trigger === "once") ? (runKey % 2 ? "a" : "b") : undefined;
  const [waves, setWaves] = React.useState<Wave[]>([]);
  const waveSeq = React.useRef(0);
  const originRef = React.useRef(origin);
  originRef.current = origin;
  const spawnWave = React.useCallback(() => {
    if (reduced) return;
    const w = { id: ++waveSeq.current, origin: originRef.current };
    setWaves((ws) => [...ws.slice(1 - MAX_WAVES), w]);
  }, [reduced]);
  React.useEffect(() => {
    if (waveRing && runKey > 0) spawnWave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);

  const vars = React.useMemo(() => {
    const k = trigger === "value" && mode === "edge" ? intensity * v : intensity;
    const dur = (mode === "edge" ? EDGE_MS : ring ? RING_GROW_MS + RING_HOLD_MS + RING_RETRACT_MS : DISTORT_MS) / sp;
    const out: Record<string, string | number> = {
      "--hx-sp-k": k,
      "--hx-sp-width": `${width}px`,
      "--hx-sp-spread": `${sprd}px`,
      "--hx-sp-dur": `${Math.round(dur)}ms`,
      "--hx-sp-conic": conicStops(colors),
    };
    if (mode === "edge") out["--hx-sp-pad"] = `${edgePad(sprd, width)}px`;
    if (ring || mode === "distort") {
      const far = reach ?? (mode === "distort" ? distortReach(origin, size.w, size.h) : Math.hypot(size.w, size.h));
      out["--hx-sp-ring"] = ring && spread == null ? ringScaleStops(colors) : ringStops(colors);
      out["--hx-sp-thick"] = `${mode === "distort" ? Math.round(far * BAND_SHARE) : sprd}px`;
      if (mode === "distort") {
        out["--hx-sp-band"] = bandStops();
        out["--hx-sp-inner"] = innerStops(colors);
        out["--hx-sp-iris"] = irisStops(colors);
        out["--hx-sp-rimc"] = rimStops(colors);
        out["--hx-sp-lin"] = wipeStops(colors);
      }
      out["--hx-sp-origin"] = origin;
      out["--hx-sp-reach"] = `${Math.round(far)}px`;
      out["--hx-sp-grow"] = `${Math.round(RING_GROW_MS / sp)}ms`;
      out["--hx-sp-retract"] = `${Math.round(RING_RETRACT_MS / sp)}ms`;
      if (trigger === "value" && ring) out["--hx-sp-r"] = `${Math.round(far * v)}px`;
    }
    return out;
  }, [trigger, mode, ring, intensity, v, sp, width, sprd, spread, colors, reach, size.w, size.h, origin]);

  /* dots: canvas painter driven by a smoothed level */
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const painter = React.useRef<DotsPainter | null>(null);
  const level = React.useRef(0);
  const center = React.useRef({ now: 0.5, to: 0.5 });
  const burst = React.useRef(0);
  const pointer = React.useRef({ x: 0, y: 0, k: 0, on: false });
  const colorKey = colors.join("|");
  React.useEffect(() => {
    if (!dots) return;
    /* the canvas painter loads on first use, so ring / edge / distort users never download it */
    let alive = true;
    void import("./spectrum-dots").then(({ createDotsPainter }) => {
      if (!alive || !canvas.current || !host.current) return;
      const p = createDotsPainter(canvas.current, host.current, { colors, cell, height: sprd, drift: 0.12 * sp, intensity });
      p.resize(size.w, size.h, Math.min(2, window.devicePixelRatio || 1));
      if (reduced) p.draw(trigger === "value" ? v : 0.45, 0, 0.5, { travel: exit ? 1 : 0, scan: scan ? 1 : 0 });
      painter.current = p;
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dots, colorKey, cell, sprd, sp, intensity, size.w, size.h, reduced, exit, scan]);
  React.useEffect(() => { if (runKey > 0) burst.current = 1; }, [runKey]);
  React.useEffect(() => {
    const el = host.current;
    if (!dots || !el) return;
    /* the mound leans toward the pointer and lit cells climb to its tip; a finger counts while down and a moment after */
    let linger = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.type === "pointermove" && !e.buttons) return;
      const r = el.getBoundingClientRect();
      clearTimeout(linger);
      center.current.to = 0.5 + (clamp01((e.clientX - r.left) / r.width) - 0.5) * 0.35;
      pointer.current = { ...pointer.current, x: e.clientX - r.left, y: e.clientY - r.top, on: true };
    };
    const leave = (e: PointerEvent) => {
      const off = () => { center.current.to = 0.5; pointer.current.on = false; };
      if (e.pointerType === "mouse") off();
      else linger = window.setTimeout(off, TOUCH_LINGER_MS / 2);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerup", leave);
    el.addEventListener("pointercancel", leave);
    return () => {
      clearTimeout(linger);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerup", leave);
      el.removeEventListener("pointercancel", leave);
    };
  }, [dots]);
  /* travel: -1..0 streaming in, 0 settled, 0..1 streaking out; gone stops the loop once hidden */
  const travel = React.useRef(exit ? 1 : -1);
  const scanK = React.useRef(scan ? 1 : 0);
  const [gone, setGone] = React.useState(exit);
  React.useEffect(() => { if (!exit) setGone(false); }, [exit]);
  useVisibleFrames(host, dots && !reduced && !(exit && gone), (t, dt) => {
    const tr = travel.current;
    if (exit) travel.current = Math.min(1, Math.max(0, tr) + (dt * sp) / 0.6);
    else travel.current = Math.min(0, (tr >= 1 ? -1 : tr > 0 ? -tr : tr) + (dt * sp) / 0.65);
    if (exit && travel.current >= 1 && !gone) setGone(true);
    scanK.current += ((scan ? 1 : 0) - scanK.current) * (1 - Math.exp(-dt / 0.35));
    const pt = pointer.current;
    pt.k += ((pt.on ? 1 : 0) - pt.k) * (1 - Math.exp(-dt / (pt.on ? 0.12 : 0.25)));
    const synth = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1.3)) + 0.2 * Math.max(0, Math.sin(t * 9.1));
    burst.current = Math.max(0, burst.current - dt / 1.2);
    const target = trigger === "value" ? v : trigger === "always" ? synth : trigger === "hover" ? (engaged ? synth : 0) : burst.current * synth * 1.3;
    const tau = target > level.current ? 0.12 : 0.3;
    level.current += (target - level.current) * (1 - Math.exp(-dt / tau));
    const c = center.current;
    c.now += (c.to - c.now) * (1 - Math.exp(-dt / 0.25));
    const frame: DotsFrame = { pointer: pt, scan: scanK.current, travel: travel.current, origin: originX(origin) };
    painter.current?.draw(level.current, t, c.now, frame);
  });

  /* edge: canvas filament on the rim, a tight glow over the face, a bloom and a wide haze under it */
  const hazeCanvas = React.useRef<HTMLCanvasElement>(null);
  const bloomCanvas = React.useRef<HTMLCanvasElement>(null);
  const glowCanvas = React.useRef<HTMLCanvasElement>(null);
  const rimCanvas = React.useRef<HTMLCanvasElement>(null);
  const edgePainter = React.useRef<EdgePainter | null>(null);
  const edgePhase = React.useRef(0);
  const edgeK = trigger === "value" ? intensity * v : intensity;
  const edgeKRef = React.useRef(edgeK);
  edgeKRef.current = edgeK;
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  React.useEffect(() => {
    const el = host.current;
    const [haze, bloom, glow, rim] = [hazeCanvas.current, bloomCanvas.current, glowCanvas.current, rimCanvas.current];
    if (mode !== "edge" || !el || !haze || !bloom || !glow || !rim || !size.w) return;
    let live = true;
    /* the painter and its measured field load only when an edge is on screen */
    import("./spectrum-edge").then(({ createEdgePainter }) => {
      if (!live) return;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const p = createEdgePainter({ haze, bloom, glow, rim }, el, { colors, core: "var(--hx-sp-core)", width, spread: sprd, split });
      p.resize(size.w, size.h, radius, edgePad(sprd, width), Math.min(2, window.devicePixelRatio || 1));
      p.draw(reducedRef.current ? EDGE_REST_PHASE : edgePhase.current, edgeKRef.current);
      edgePainter.current = p;
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, colorKey, width, sprd, split, size.w, size.h]);
  React.useEffect(() => { if (reduced || trigger === "value") edgePainter.current?.draw(reduced ? EDGE_REST_PHASE : edgePhase.current, edgeK); }, [reduced, trigger, edgeK]);
  useVisibleFrames(host, mode === "edge" && !reduced && (lit || !!run), (_t, dt) => {
    edgePhase.current = (edgePhase.current + (dt * 1000 * sp) / EDGE_MS) % 1;
    edgePainter.current?.draw(edgePhase.current, edgeKRef.current);
  });

  /* distort: one timeline per run, or progress straight from value */
  const content = React.useRef<HTMLDivElement>(null);
  const red = React.useRef<SVGFEOffsetElement>(null);
  const blue = React.useRef<SVGFEOffsetElement>(null);
  const ripple = React.useRef<SVGFEDisplacementMapElement>(null);
  const nodes = () => ({ red: red.current, blue: blue.current, ripple: ripple.current });
  const filterId = `hx-sp-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const peakRef = React.useRef(onPeak);
  peakRef.current = onPeak;
  const [distortRun, setDistortRun] = React.useState(0);
  const reachPx = React.useRef(0);
  reachPx.current = reach ?? distortReach(origin, size.w, size.h);
  const wasEngaged = React.useRef(false);
  React.useEffect(() => {
    if (mode !== "distort") return;
    if (trigger === "play" && play > 0) setDistortRun((n) => n + 1);
    if (trigger === "once" && mounted) setDistortRun((n) => n + 1);
  }, [mode, trigger, play, mounted]);
  React.useEffect(() => {
    if (trigger === "hover" && engaged && !wasEngaged.current) {
      if (mode === "distort") setDistortRun((n) => n + 1);
      if (ring) spawnWave();
    }
    wasEngaged.current = engaged;
  }, [mode, ring, trigger, engaged, spawnWave]);
  React.useEffect(() => {
    if (mode !== "distort" || trigger !== "always" || reduced) return;
    const id = setInterval(() => setDistortRun((n) => n + 1), (DISTORT_MS * 1.8) / sp);
    setDistortRun((n) => n + 1);
    return () => clearInterval(id);
  }, [mode, trigger, reduced, sp]);
  React.useEffect(() => {
    if (mode !== "distort" || !host.current || !content.current) return;
    const frame = trigger === "value" && !reduced ? distortAt(v * distortPeak(sweep), sweep) : DISTORT_IDLE;
    applyDistort(host.current, content.current, nodes(), filterId, frame, reachPx.current, split * intensity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, trigger, v, reduced, filterId, split, intensity, size.w, size.h, sweep]);
  React.useEffect(() => {
    if (mode !== "distort" || distortRun === 0 || trigger === "value") return;
    if (reduced) { peakRef.current?.(); return; }
    const el = host.current;
    const body = content.current;
    if (!el || !body) return;
    const total = DISTORT_MS / sp;
    let start = 0;
    let peaked = false;
    let raf = requestAnimationFrame(function step(now) {
      start ||= now;
      const t = Math.min(1, (now - start) / total);
      if (!peaked && t >= distortPeak(sweep)) { peaked = true; peakRef.current?.(); }
      applyDistort(el, body, nodes(), filterId, distortAt(t, sweep), reachPx.current, split * intensity);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => { cancelAnimationFrame(raf); if (!peaked) peakRef.current?.(); applyDistort(el, body, nodes(), filterId, DISTORT_IDLE, 0, 0); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [distortRun]);

  const edgeLayers = (
    <>
      <span className="hx-sp-under" aria-hidden>
        <canvas ref={hazeCanvas} className="hx-sp-edge hx-sp-edge-haze" />
        <canvas ref={bloomCanvas} className="hx-sp-edge hx-sp-edge-bloom" />
      </span>
      <span className="hx-sp-face" aria-hidden />
      <span className="hx-sp-over" aria-hidden>
        <canvas ref={glowCanvas} className="hx-sp-edge hx-sp-edge-glow" />
        <canvas ref={rimCanvas} className="hx-sp-edge" />
      </span>
    </>
  );

  return (
    <Tag
      data-slot="spectrum"
      {...rest}
      {...(trigger === "hover" ? handlers : {})}
      ref={host}
      data-mode={mode}
      data-shape={mode === "band" ? shape : undefined}
      data-trigger={trigger}
      data-sweep={mode === "distort" ? sweep : undefined}
      data-lit={css && !run && !waveRing ? String(lit) : undefined}
      data-run={run}
      className={cn("hx-spectrum", className)}
      style={{ ...vars, ...style } as React.CSSProperties}
    >
      {mode === "edge" && edgeLayers}
      {ring && !waveRing && (
        <>
          <span className="hx-sp-under" aria-hidden><span className="hx-sp-layer hx-sp-ring" /></span>
          {ink && <span className="hx-sp-over hx-sp-ink" aria-hidden><span className="hx-sp-layer hx-sp-ring" /></span>}
        </>
      )}
      {waveRing &&
        waves.map((w) => {
          /* the stops read --hx-sp-r, so they are declared again where the wave animates it */
          const at = { "--hx-sp-origin": w.origin, "--hx-sp-ring": vars["--hx-sp-ring"] } as React.CSSProperties;
          const done = () => setWaves((ws) => ws.filter((x) => x.id !== w.id));
          return (
            <React.Fragment key={w.id}>
              <span className="hx-sp-under hx-sp-wave" style={at} onAnimationEnd={done} aria-hidden><span className="hx-sp-layer hx-sp-ring" /></span>
              {ink && <span className="hx-sp-over hx-sp-ink hx-sp-wave" style={at} aria-hidden><span className="hx-sp-layer hx-sp-ring" /></span>}
            </React.Fragment>
          );
        })}
      {dots && (
        <span className="hx-sp-under" aria-hidden>
          <span className="hx-sp-layer hx-sp-clip"><canvas ref={canvas} className="hx-sp-canvas" /></span>
        </span>
      )}
      {mode === "distort" ? (
        <>
          <span className="hx-sp-under" aria-hidden><span className="hx-sp-layer hx-sp-halo" /></span>
          <span className="hx-sp-face" aria-hidden />
          <div ref={content} className="hx-sp-content">{children}</div>
          <span className="hx-sp-over" aria-hidden>
            <span className="hx-sp-layer hx-sp-melt" />
            <span className="hx-sp-layer hx-sp-clip">
              <span className="hx-sp-layer hx-sp-tint" />
              <span className="hx-sp-layer hx-sp-wash" />
              <span className="hx-sp-layer hx-sp-iris" />
              <span className="hx-sp-layer hx-sp-grain" />
              <span className="hx-sp-layer hx-sp-rim" />
            </span>
          </span>
          {keep != null && <div className="hx-sp-keep">{keep}</div>}
          <svg aria-hidden width="0" height="0" style={{ position: "absolute" }}>
            <filter id={filterId} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
              <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feOffset ref={red} in="r" dx="0" result="ro" />
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feOffset ref={blue} in="b" dx="0" result="bo" />
              <feBlend in="ro" in2="g" mode="screen" result="rg" />
              <feBlend in="rg" in2="bo" mode="screen" result="rgb" />
              <feTurbulence type="fractalNoise" baseFrequency="0.003 0.045" numOctaves="1" seed="7" result="n" />
              <feDisplacementMap ref={ripple} in="rgb" in2="n" scale="0" xChannelSelector="R" yChannelSelector="B" />
            </filter>
          </svg>
        </>
      ) : (
        children
      )}
    </Tag>
  );
}
