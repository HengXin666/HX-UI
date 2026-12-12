"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useOptionalTheme } from "@/hooks/use-theme";
import { MOON_GLYPH, SUN_GLYPH, type PixelGlyph } from "@/effects/pixel-glyphs";
import { dragTo, drawGlyph, mixRgb, motionAt, pairGlyphs, startToggle, stepMotion, toggleGeometry, type Rgb } from "./theme-toggle-engine";

export type ThemeToggleValue = "light" | "dark";

export interface ThemeToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value" | "defaultValue" | "onChange" | "onProgress"> {
  /** Controlled value; without it the toggle drives ThemeProvider, or its own state outside one */
  value?: ThemeToggleValue;
  defaultValue?: ThemeToggleValue;
  onValueChange?: (value: ThemeToggleValue) => void;
  /** Called every frame with the colour blend, 0 dark .. 1 light (follows the finger while dragging), so a scene can blend with it */
  onProgressChange?: (p: number) => void;
  /** Thumb edge in px; the track is 2.18 x 1.13 thumbs */
  size?: number;
  /** Rim light and halo strength, 0 .. 2 */
  intensity?: number;
  /** Animation speed multiplier */
  speed?: number;
  /** How far pixels fly apart mid morph, 0 keeps them on a straight path */
  scatter?: number;
  /** Light colour in light mode (sets --hx-tt-warm) */
  warm?: string;
  /** Light colour in dark mode (sets --hx-tt-cool) */
  cool?: string;
  /** Replace the pixel sun and moon */
  glyphs?: { light?: PixelGlyph; dark?: PixelGlyph };
  /** Drag the thumb; off leaves click and keyboard only */
  draggable?: boolean;
  /** Rim light line thickness in px (sets --hx-tt-rim-width); defaults to 0.03 of the thumb in dark, 0.015 in light */
  rimWidth?: number;
  /** Clear space between the thumb and the rim light in px (sets --hx-tt-rim-gap); defaults to 0.0125 of the thumb in dark, 0.026 in light */
  rimGap?: number;
  /** Edge blur of the rim light, 0 razor sharp, 1 the original, 3 a soft tube (sets --hx-tt-rim-soft) */
  rimSoftness?: number;
}

const V = (name: string, fallback: string) => `var(--hx-tt-${name}, ${fallback})`;
/** Blends a light-mode and a dark-mode value by the live progress */
const mix = (light: string, dark: string) => `color-mix(in oklab, ${light} calc(var(--hx-tt-c) * 100%), ${dark})`;
const LIGHT =
  `color-mix(in oklab, ${V("warm", "#f4bd3c")} clamp(0%, calc((var(--hx-tt-c) * 2 - 1) * 100%), 100%), ` +
  `color-mix(in oklab, ${V("mid", "#f7ebf0")} clamp(0%, calc(var(--hx-tt-c) * 200%), 100%), ${V("cool", "#8790f6")}))`;
// Inner wash from the lit edge, measured down the thumb: [position %, light %] on the dark side, then the light side
const TINT_DARK = [[0, 100], [8, 85], [15, 40], [22, 34], [30, 30], [37, 25], [45, 18], [52, 9], [58, 3], [64, 0]];
const TINT_LIGHT = [[0, 70], [5, 54], [13, 50], [20, 42], [28, 36], [35, 32], [43, 27], [50, 20], [58, 8], [66, 0]];
const lerp = (d: number, l: number) => `calc(${d}% + ${l - d}% * var(--hx-tt-c))`;
const TINT = `linear-gradient(calc(var(--hx-tt-a) + 180deg), ${TINT_DARK.map(([pd, vd], i) => {
  const [pl, vl] = TINT_LIGHT[i];
  return `color-mix(in oklab, var(--hx-tt-light) ${lerp(vd, vl)}, transparent) ${lerp(pd, pl)}`;
}).join(", ")})`;
const INK_LIGHT: Rgb = [58, 57, 54];
const INK_DARK: Rgb = [254, 252, 253];

/** Resolves any CSS colour (oklch, var-substituted tokens) to sRGB through a 1 px canvas */
function cssRgb(raw: string, fallback: Rgb): Rgb {
  const v = raw.trim();
  const ctx = v ? document.createElement("canvas").getContext("2d", { willReadFrequently: true }) : null;
  if (!ctx) return fallback;
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function useReducedMotion() {
  const [reduce, setReduce] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduce(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduce;
}

/**
 * Light / dark switch: a raised thumb on a recessed track, pixel sun and moon that scatter and re-form,
 * warm or cool rim light that leads the motion and settles above (sun) or below (moon). Drag it to dim the scene by hand
 */
export function ThemeToggle({
  value: valueProp,
  defaultValue,
  onValueChange,
  onProgressChange,
  size = 64,
  intensity = 1,
  speed = 1,
  scatter = 1,
  warm,
  cool,
  glyphs,
  draggable = true,
  rimWidth,
  rimGap,
  rimSoftness,
  disabled,
  className,
  style,
  onKeyDown,
  onClick,
  ...rest
}: ThemeToggleProps) {
  const theme = useOptionalTheme();
  const [own, setOwn] = React.useState<ThemeToggleValue>(defaultValue ?? "dark");
  const value: ThemeToggleValue = valueProp ?? (defaultValue === undefined && theme ? theme.resolved : own);
  const reduce = useReducedMotion();
  const geo = toggleGeometry(size);

  const rootRef = React.useRef<HTMLButtonElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const target = value === "light" ? 1 : 0;
  const motion = React.useRef(motionAt(target));
  const drag = React.useRef<{ id: number; x: number; p: number; moved: boolean } | null>(null);
  const frame = React.useRef(0);
  const last = React.useRef(0);
  const ink = React.useRef<{ light: Rgb; dark: Rgb }>({ light: INK_LIGHT, dark: INK_DARK });
  const live = React.useRef({ onProgressChange, speed: Math.max(0.05, speed), scatter, reduce, size, travel: geo.travel });
  live.current = { onProgressChange, speed: Math.max(0.05, speed), scatter, reduce, size, travel: geo.travel };

  const dark = glyphs?.dark ?? MOON_GLYPH;
  const lightGlyph = glyphs?.light ?? SUN_GLYPH;
  const parts = React.useMemo(() => pairGlyphs(dark, lightGlyph), [dark, lightGlyph]);
  const partsRef = React.useRef(parts);
  partsRef.current = parts;

  const paint = React.useCallback(() => {
    const el = rootRef.current;
    const cv = canvasRef.current;
    const m = motion.current;
    if (!el) return;
    const set = (name: string, v: string) => el.style.setProperty(`--hx-tt-${name}`, v);
    set("p", m.p.toFixed(4));
    set("c", m.c.toFixed(4));
    set("a", `${((m.angle * 180) / Math.PI + 90).toFixed(2)}deg`);
    set("lx", Math.cos(m.angle).toFixed(4));
    set("ly", Math.sin(m.angle).toFixed(4));
    // gradient line length over a square box is (|cos| + |sin|) sides; k keeps the rim cut at the same distance at any angle
    set("k", (1 / (Math.abs(Math.cos(m.angle)) + Math.abs(Math.sin(m.angle)))).toFixed(4));
    set("lift", m.lift.toFixed(4));
    set("sx", (1 + 0.14 * m.lift).toFixed(4));
    set("sy", (1 - 0.04 * m.lift).toFixed(4));
    const ctx = cv?.getContext("2d");
    if (cv && ctx) {
      const { size: px, scatter: sc } = live.current;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const w = Math.round(px * dpr);
      if (cv.width !== w) cv.width = cv.height = w;
      drawGlyph(ctx, partsRef.current, m.g, px, dpr, mixRgb(ink.current.dark, ink.current.light, inkBlend(m.c)), sc);
    }
    live.current.onProgressChange?.(m.c);
  }, []);

  const loop = React.useCallback(
    (now: number) => {
      frame.current = 0;
      const dt = Math.min(0.05, last.current ? (now - last.current) / 1000 : 1 / 60);
      last.current = now;
      const settled = stepMotion(motion.current, now, dt, live.current.speed);
      paint();
      if (!settled) frame.current = requestAnimationFrame(loop);
      else last.current = 0;
    },
    [paint],
  );

  const kick = React.useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(loop);
  }, [loop]);

  const animateTo = React.useCallback(
    (to: number) => {
      const m = motion.current;
      if (live.current.reduce) {
        motion.current = motionAt(to);
        paint();
        return;
      }
      const heading = m.tp ? m.tp.to === to : m.p === to && m.c === to && m.g === to;
      if (!heading) startToggle(m, to, performance.now(), live.current.speed);
      kick();
    },
    [kick, paint],
  );

  // Ink colours come from CSS so themes and --hx-tt-ink-* overrides reach the canvas
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    ink.current = {
      light: cssRgb(cs.getPropertyValue("--hx-tt-ink-light"), INK_LIGHT),
      dark: cssRgb(cs.getPropertyValue("--hx-tt-ink-dark"), INK_DARK),
    };
    paint();
  }, [paint, parts, size, scatter]);

  React.useEffect(() => {
    if (!drag.current) animateTo(target);
  }, [target, animateTo]);

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      last.current = 0;
    },
    [],
  );

  const targetRef = React.useRef(target);
  targetRef.current = target;
  const commit = (next: ThemeToggleValue) => {
    if (next !== value) onValueChange?.(next);
    if (valueProp === undefined) {
      if (next !== value) {
        if (defaultValue === undefined && theme) theme.setMode(next);
        else setOwn(next);
      }
      animateTo(next === "light" ? 1 : 0);
    } else {
      // Controlled: follow whatever value the parent settles on, back to the old one if it refused
      setTimeout(() => animateTo(targetRef.current), 0);
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, p: motion.current.p, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    d.moved = true;
    if (!draggable || reduce) return;
    dragTo(motion.current, Math.max(0, Math.min(1, d.p + dx / geo.travel)));
    kick();
  };
  const release = (e: React.PointerEvent<HTMLButtonElement>, canceled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    motion.current.dragging = false;
    if (canceled || (d.moved && !draggable)) animateTo(targetRef.current);
    else if (!d.moved) commit(value === "light" ? "dark" : "light");
    else if (reduce) commit(e.clientX > d.x ? "light" : "dark");
    else commit(motion.current.p >= 0.5 ? "light" : "dark");
  };

  const { thumb, pad, travel, width, height, thumbRadius, trackRadius, gap, line, bloom } = geo;
  const glow = Math.max(0, Math.min(2, intensity));
  // Server and first paint get the rest state; afterwards only the frame loop writes these
  const [first] = React.useState(target);
  const vars = {
    "--hx-tt-p": first,
    "--hx-tt-c": first,
    "--hx-tt-sx": 1,
    "--hx-tt-sy": 1,
    "--hx-tt-a": first ? "0deg" : "180deg",
    "--hx-tt-lx": 0,
    "--hx-tt-ly": first ? -1 : 1,
    "--hx-tt-k": 1,
    "--hx-tt-lift": 0,
    "--hx-tt-light": LIGHT,
    ...(warm ? { "--hx-tt-warm": warm } : null),
    ...(cool ? { "--hx-tt-cool": cool } : null),
    ...(rimWidth !== undefined ? { "--hx-tt-rim-width": `${rimWidth}px` } : null),
    ...(rimGap !== undefined ? { "--hx-tt-rim-gap": `${rimGap}px` } : null),
    ...(rimSoftness !== undefined ? { "--hx-tt-rim-soft": rimSoftness } : null),
  } as React.CSSProperties;
  // A thumb-relative length that eases from its dark value (light + dk) to its light value as the colours blend
  const t = (lightK: number, dk: number) => `calc(${thumb}px * (${lightK} + ${dk} * (1 - var(--hx-tt-c))))`;
  const rimW = `var(--hx-tt-rim-width, calc(${line.toFixed(2)}px * (1 - 0.5 * var(--hx-tt-c))))`;
  const rimG = `var(--hx-tt-rim-gap, ${t(0.026, -0.0135)})`;
  const rimS = `var(--hx-tt-rim-soft, 1)`;
  // The arc's centre line sits gap + half a line outside the thumb and follows its corner radius
  const arcOff = `calc(${rimG} + ${rimW} / 2)`;
  const arcRadius = `calc(${thumbRadius}px + ${arcOff})`;
  // Near-white centre of the rim light, tinted toward the light colour
  const core = `color-mix(in oklab, var(--hx-tt-light) 8%, ${mix(V("core-light", "#feffd8"), V("core-dark", "#f4ffff"))})`;
  // The thumb's own lit edge: lemon in light, cyan white in dark
  const hot = mix(V("hot-light", "#fbff96"), V("hot-dark", "#f8fffe"));
  const flankHot = mix(V("hot-light", "#fbff96"), V("hot-glow", "#a9e8f6"));
  // Light in the gap and the bloom: deeper amber than the line in light mode, a deeper blue in dark
  const gapLight = mix(`color-mix(in oklab, var(--hx-tt-light) 55%, ${V("amber", "#e4901c")})`, "var(--hx-tt-light)");
  // The line's coloured edges: lemon in light mode, a cyan-leaning light colour in dark
  const flank = mix(`color-mix(in oklab, var(--hx-tt-light) 45%, ${V("lemon", "#f2ec68")})`, `color-mix(in oklab, var(--hx-tt-light) 65%, ${V("hot-glow", "#a9e8f6")})`);
  const bloomLight = mix(`color-mix(in oklab, var(--hx-tt-light) 75%, ${V("amber", "#e4901c")})`, `color-mix(in oklab, var(--hx-tt-light) 70%, ${V("deep", "#6a76ff")})`);
  // Keeps the side the light falls on with a cut perpendicular to the light, so both ends fade inside the corners;
  // from / to are distances from the centre in half-boxes, scale is the half-box as a share of the masked element.
  // The lit stretch is a little longer in light mode, and grows toward half the outline while the thumb travels
  const cut = (scale: number, from: number, to: number) => {
    const at = (r: number, widen: number) =>
      `calc(50% + ${scale.toFixed(3)}% * (${r} + 0.02 - 0.04 * var(--hx-tt-c) - ${widen} * var(--hx-tt-lift)) * var(--hx-tt-k))`;
    return `linear-gradient(var(--hx-tt-a), transparent ${at(from, 0.4)}, #000 ${at(to, 0.3)})`;
  };
  const arcHalf = thumb / 2 + (rimGap ?? gap) + (rimWidth ?? line) / 2;
  // ext is how far the masked wrapper reaches past the arc so the glow outside it survives the mask
  const lit = (from: number, to: number, ext: number) => {
    const m = cut((50 * arcHalf) / (arcHalf + ext), from, to);
    return { inset: `calc(-1 * (${arcOff} + ${ext}px))`, maskImage: m, WebkitMaskImage: m };
  };
  const edge = cut(50, 0.42, 0.78);
  const side = cut(50, 0, 0.5);
  const arcExt = (rimWidth ?? line) * 6;
  const bloomExt = bloom * 1.4;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={value === "dark"}
      aria-label="Dark mode"
      data-slot="theme-toggle"
      data-state={value}
      disabled={disabled}
      ref={rootRef}
      {...rest}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => release(e, false)}
      onPointerCancel={(e) => release(e, true)}
      onClick={(e) => {
        onClick?.(e);
        // pointer clicks are handled on pointerup; detail 0 is Enter or Space
        if (e.detail === 0 && !e.defaultPrevented) commit(value === "light" ? "dark" : "light");
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === "ArrowLeft") commit("dark");
        else if (e.key === "ArrowRight") commit("light");
      }}
      className={cn(
        "relative inline-block shrink-0 cursor-pointer select-none p-0 align-middle outline-none [touch-action:pan-y] [-webkit-tap-highlight-color:transparent]",
        "focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      style={{ width, height, borderRadius: trackRadius, ...vars, ...style }}
    >
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          borderRadius: trackRadius,
          background: mix(V("track-light", "#e6e4e0"), V("track-dark", "#0a0c10")),
          boxShadow:
            `inset 0 ${thumb * 0.02}px ${thumb * 0.05}px ${mix("rgb(0 0 0 / 0.07)", "rgb(0 0 0 / 0.9)")}, ` +
            `inset 0 -1px 0 ${mix("rgb(255 255 255 / 0.5)", "rgb(255 255 255 / 0.05)")}, ` +
            `0 ${thumb * 0.035}px ${thumb * 0.09}px ${mix("rgb(60 50 40 / 0.2)", "rgb(0 0 0 / 0.45)")}, ` +
            `0 0 0 1px ${mix("rgb(120 110 100 / 0.16)", "rgb(255 255 255 / 0.035)")}`,
        }}
      />
      <span
        aria-hidden
        className="absolute"
        style={{ left: pad, top: pad, width: thumb, height: thumb, transform: `translateX(calc(var(--hx-tt-p) * ${travel}px)) scale(var(--hx-tt-sx), var(--hx-tt-sy))` }}
      >
        <span
          className="pointer-events-none absolute"
          style={{
            inset: -thumb * 0.6,
            borderRadius: "50%",
            background: `radial-gradient(closest-side, color-mix(in oklab, ${bloomLight} ${mixPct(48, 50, glow)}, transparent), transparent)`,
            transform: `translate(calc(var(--hx-tt-lx) * ${thumb * 0.5}px), calc(var(--hx-tt-ly) * ${thumb * 0.5}px))`,
            opacity: Math.min(1, glow),
          }}
        />
        <span
          className="absolute inset-0 overflow-hidden"
          style={{
            borderRadius: thumbRadius,
            background:
              `linear-gradient(160deg, ${mix("rgb(255 255 255 / 0.55)", "rgb(255 255 255 / 0.05)")}, transparent 45%), ` +
              mix(V("thumb-light", "#f1eee9"), V("thumb-dark", "rgb(36 38 43 / 0.92)")),
            boxShadow:
              `inset 0 1px 0 ${mix("rgb(255 255 255 / 0.95)", "rgb(255 255 255 / 0.18)")}, ` +
              `inset 0 0 0 1px ${mix("rgb(255 255 255 / 0)", "rgb(190 200 255 / 0.07)")}, ` +
              `inset 0 -1px 0 ${mix("rgb(0 0 0 / 0.06)", "rgb(0 0 0 / 0.4)")}, ` +
              `0 ${thumb * 0.045}px ${thumb * 0.09}px ${mix("rgb(70 60 50 / 0.3)", "rgb(0 0 0 / 0.35)")}`,
          }}
        >
          <span
            className="absolute inset-0"
            style={{ background: TINT, opacity: Math.min(1, glow) }}
          />
          {/* The lit half of the outline glows inward along the sides too, not just across the lit edge */}
          <span
            className="absolute inset-0"
            style={{
              borderRadius: thumbRadius,
              maskImage: side,
              WebkitMaskImage: side,
              boxShadow:
                `inset 0 0 ${thumb * 0.006}px ${thumb * 0.004}px ${hot}, ` +
                `inset 0 0 ${thumb * 0.1}px ${t(0.1, 0.06)} color-mix(in oklab, var(--hx-tt-light) calc(100% - 45% * var(--hx-tt-c)), transparent)`,
              opacity: Math.min(1, glow),
            }}
          />
          <span
            className="absolute inset-0"
            style={{
              borderRadius: thumbRadius,
              maskImage: edge,
              WebkitMaskImage: edge,
              boxShadow:
                `inset 0 0 ${t(0.008, 0.007)} ${t(0.007, 0.023)} ${hot}, ` +
                `inset 0 0 ${t(0.04, 0.02)} ${t(0.02, 0.017)} color-mix(in oklab, ${flankHot} calc(55% + 15% * (1 - var(--hx-tt-c))), transparent)`,
              opacity: Math.min(1, glow),
            }}
          />
          <canvas ref={canvasRef} className="absolute inset-0 size-full" />
        </span>
        <span className="pointer-events-none absolute" style={{ ...lit(0.2, 0.72, bloomExt), opacity: Math.min(1, glow) }}>
          <span
            className="absolute"
            style={{
              inset: bloomExt,
              borderRadius: arcRadius,
              boxShadow:
                `0 0 ${bloom * 0.3}px ${bloom * 0.22}px color-mix(in oklab, ${bloomLight} calc(100% - 100% * var(--hx-tt-c)), transparent), ` +
                `0 0 ${bloom * 0.5}px ${bloomLight}, ` +
                `0 0 ${bloom * 1.2}px color-mix(in oklab, ${bloomLight} calc(100% - 25% * var(--hx-tt-c)), transparent)`,
            }}
          />
        </span>
        <span className="pointer-events-none absolute" style={{ ...lit(0.55, 0.72, arcExt), opacity: Math.min(1, glow) }}>
          {/* The gap between thumb and line is lit all the way to the thumb, and fades out more softly than the line */}
          <span
            className="absolute"
            style={{
              inset: arcExt,
              borderRadius: arcRadius,
              boxShadow: `inset 0 0 0 ${arcOff} color-mix(in oklab, ${gapLight} calc(90% - 30% * var(--hx-tt-c)), transparent)`,
            }}
          />
        </span>
        <span className="pointer-events-none absolute" style={{ ...lit(0.67, 0.73, arcExt), opacity: Math.min(1, glow * 1.1) }}>
          {/* The line itself is a border, so its core stays one crisp ring; the glows grow out of both of its edges */}
          <span
            className="absolute"
            style={{
              inset: `calc(${arcExt}px - ${rimW} / 4)`,
              borderRadius: `calc(${arcRadius} + ${rimW} / 4)`,
              border: `calc(${rimW} / 2) solid ${core}`,
              boxShadow:
                `0 0 calc(${rimW} * 0.5 * ${rimS}) calc(${rimW} * 0.25) ${flank}, inset 0 0 calc(${rimW} * 0.5 * ${rimS}) calc(${rimW} * 0.25) ${flank}, ` +
                `0 0 calc(${rimW} * 1.5 * ${rimS}) calc(${rimW} / 4) ${gapLight}, ` +
                // the gap brightens toward the line
                `inset 0 0 calc(${rimW} * 1.6 * ${rimS}) calc(${rimW} / 4) ${mix(gapLight, `color-mix(in oklab, ${core} 45%, var(--hx-tt-light))`)}, ` +
                `0 0 calc(${rimW} * 4 * ${rimS}) calc(${rimW} / 2) color-mix(in oklab, var(--hx-tt-light) 90%, transparent)`,
            }}
          />
        </span>
      </span>
    </button>
  );
}

/** Ink stays light until past the middle, then turns dark quickly, so pixels never vanish into a mid grey thumb */
function inkBlend(c: number) {
  const t = Math.max(0, Math.min(1, (c - 0.5) / 0.15));
  return t * t * (3 - 2 * t);
}

/** Halo alpha: stronger on the dark side, scaled by intensity */
function mixPct(dark: number, lightPct: number, k: number) {
  return `calc((${dark}% + (${lightPct}% - ${dark}%) * var(--hx-tt-c)) * ${k.toFixed(3)})`;
}
