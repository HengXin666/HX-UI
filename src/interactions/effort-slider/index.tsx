"use client";

import * as React from "react";
import { CircleHelp } from "lucide-react";
import { PixelField } from "@/effects/pixel-field";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { cn } from "@/lib/utils";
import { Brain } from "./brain";
import { Burst } from "./burst";
import { EFFORT_LEVELS, G, clamp, galaxyIndex, glide, posFromPointer, shakeFrames, stopLeft, type EffortLevel } from "./model";
import { EFFORT_FIELD, EFFORT_RAYS, ev } from "./palette";
import { ValueLabel } from "./value-label";

export type { EffortLevel } from "./model";
export { EFFORT_LEVELS } from "./model";

type Owned = "children" | "defaultValue" | "onChange";

export interface EffortSliderProps extends Omit<React.ComponentProps<"div">, Owned> {
  /** Stops from least to most effort */
  levels?: readonly EffortLevel[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Level marked with a pill and the recommended caption; null hides both */
  recommended?: string | null;
  label?: React.ReactNode;
  minLabel?: React.ReactNode;
  maxLabel?: React.ReactNode;
  recommendedLabel?: React.ReactNode;
  /** Help button next to the title; omit to hide it */
  onHelp?: () => void;
  helpLabel?: string;
  /** Level the galaxy burst starts at: "top" (last level), "off", or a level value */
  galaxy?: "top" | "off" | (string & {});
  /** Field density and brightness, ray reach and sparkle count, 0-2 */
  intensity?: number;
  /** Time scale for the glide, label, twinkle and burst */
  speed?: number;
  /** Pixel pitch of the galaxy field, px at the 14 px base size */
  pixelSize?: number;
  /** Galaxy field colours; var(--token) allowed */
  palette?: readonly string[];
  /** Number of dotted rays around the galaxy thumb, 0 hides them */
  rays?: number;
  /** Card jitter on entering the galaxy, px; 0 turns it off */
  shake?: number;
  /** White bloom on entering the galaxy, 0-1.5 */
  flash?: number;
  /** card draws the reference card; none leaves only the control */
  chrome?: "card" | "none";
  disabled?: boolean;
}

const e = (px: number) => `${px / 14}em`;
const TAU = 0.055;
const DRAG_TAU = 0.018;

/**
 * Effort picker with a brain thumb: the fill warms from pink to violet as the level rises, and the top level bursts into a
 * twinkling pixel galaxy with a flash, a shake and dotted rays. Drag with mouse, touch or pen, or use the arrow keys
 */
export function EffortSlider({
  levels = EFFORT_LEVELS, value, defaultValue, onValueChange, recommended = "medium", label = "Effort", minLabel = "Faster",
  maxLabel = "Smarter", recommendedLabel = "Recommended", onHelp, helpLabel = "About effort", galaxy = "top", intensity = 1, speed = 1,
  pixelSize = 4.4, palette = EFFORT_FIELD, rays = 16, shake = 1.1, flash = 1, chrome = "card", disabled, className, style, ...rest
}: EffortSliderProps) {
  const reduce = useReducedMotion();
  const n = levels.length;
  const [inner, setInner] = React.useState(() => Math.max(0, levels.findIndex((l) => l.value === (defaultValue ?? "medium"))));
  const controlled = value !== undefined;
  const idx = controlled ? Math.max(0, levels.findIndex((l) => l.value === value)) : Math.min(inner, n - 1);
  const g = galaxyIndex(galaxy, levels);
  const rec = recommended == null ? -1 : levels.findIndex((l) => l.value === recommended);

  const root = React.useRef<HTMLDivElement>(null);
  const track = React.useRef<HTMLDivElement>(null);
  const bloom = React.useRef<HTMLSpanElement>(null);
  const whiteBrain = React.useRef<SVGSVGElement>(null);
  const recRef = React.useRef<HTMLSpanElement>(null);
  const pos = React.useRef(idx);
  const target = React.useRef(idx);
  const drag = React.useRef<number | null>(null);
  const gal = React.useRef(idx >= g ? 1 : 0);
  const raf = React.useRef(0);
  const [near, setNear] = React.useState(idx > g - 1);
  const [scale, setScale] = React.useState(1);
  const [recLeft, setRecLeft] = React.useState<number | null>(null);

  const commit = React.useCallback((i: number) => {
    if (i === idx) return;
    if (!controlled) setInner(i);
    onValueChange?.(levels[i].value);
  }, [idx, controlled, onValueChange, levels]);

  const paint = React.useCallback(() => {
    const el = root.current;
    if (!el) return;
    const p = pos.current;
    gal.current = g === Infinity ? 0 : clamp(p - (g - 1), 0, 1);
    el.style.setProperty("--hx-effort-pos", p.toFixed(4));
    el.style.setProperty("--hx-effort-heat", `${(clamp((p - 1) / Math.max(1, Math.min(g, n) - 2), 0, 1) * 100).toFixed(1)}%`);
    el.style.setProperty("--hx-effort-gal", gal.current.toFixed(3));
    el.style.setProperty("--hx-effort-gal-in", Math.min(1, gal.current * 2.5).toFixed(3));
    const isNear = p > g - 1 + 0.001;
    setNear((v) => (v === isNear ? v : isNear));
  }, [g, n]);

  const tick = React.useCallback(() => {
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = drag.current ?? target.current;
      const tau = reduce ? 0 : (drag.current !== null ? DRAG_TAU : TAU) / Math.max(0.05, speed);
      pos.current = glide(pos.current, goal, dt, tau);
      paint();
      raf.current = pos.current === goal && drag.current === null ? 0 : requestAnimationFrame(step);
    };
    if (!raf.current) raf.current = requestAnimationFrame(step);
  }, [paint, reduce, speed]);

  React.useLayoutEffect(() => { paint(); }, [paint]);
  React.useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0; }, []);

  // glide to the committed level; burst when it enters the galaxy
  const prevIdx = React.useRef(idx);
  React.useEffect(() => {
    target.current = idx;
    tick();
    const from = prevIdx.current;
    prevIdx.current = idx;
    if (reduce || idx < g || from >= g) return;
    if (shake > 0) root.current?.animate(shakeFrames(shake), { duration: 240 / speed, easing: "linear" });
    if (flash > 0) {
      const f = Math.min(1, flash);
      bloom.current?.animate(
        [{ opacity: 0, transform: "scale(.6)" }, { opacity: f, transform: "scale(1)", offset: 0.08 }, { opacity: 0.85 * f, offset: 0.3 }, { opacity: 0.3 * f, offset: 0.6 }, { opacity: 0, transform: "scale(1.05)" }],
        { duration: 450 / speed, easing: "linear" },
      );
      whiteBrain.current?.animate([{ opacity: 0 }, { opacity: 0.85 * f, offset: 0.15 }, { opacity: 0.55 * f, offset: 0.4 }, { opacity: 0 }], { duration: 220 / speed, easing: "linear" });
    }
  }, [idx, g, reduce, shake, flash, speed, tick]);

  // font scale for the canvas sizes and the recommended caption position
  React.useLayoutEffect(() => {
    const t = track.current;
    if (!t) return;
    const measure = () => {
      const s = (parseFloat(getComputedStyle(t).fontSize) || 14) / 14;
      setScale(s);
      if (rec < 0 || !recRef.current) return setRecLeft(null);
      const w = t.clientWidth, inset = G.dotInset * 14 * s;
      const x = inset + ((w - inset * 2) * rec) / Math.max(1, n - 1);
      setRecLeft(Math.max(inset + 3 * s, x - recRef.current.offsetWidth / 2));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    if (recRef.current) ro.observe(recRef.current);
    return () => ro.disconnect();
  }, [rec, n, recommendedLabel]);

  const pointerPos = (ev: React.PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    return posFromPointer(ev.clientX - r.left, r.width, n, G.thumbInset * 14 * scale);
  };
  const onPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = pointerPos(ev);
    commit(Math.round(drag.current));
    root.current?.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true });
    tick();
  };
  const onPointerMove = (ev: React.PointerEvent) => {
    if (drag.current === null) return;
    drag.current = pointerPos(ev);
    commit(Math.round(drag.current));
    tick();
  };
  const endDrag = () => {
    if (drag.current === null) return;
    drag.current = null;
    tick();
  };
  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (disabled) return;
    const k = ev.key;
    const next = k === "ArrowRight" || k === "ArrowUp" ? idx + 1 : k === "ArrowLeft" || k === "ArrowDown" ? idx - 1
      : k === "Home" ? 0 : k === "End" ? n - 1 : k === "PageUp" ? idx + 2 : k === "PageDown" ? idx - 2 : null;
    if (next === null) return;
    ev.preventDefault();
    commit(clamp(next, 0, n - 1));
  };

  const inGalaxy = idx >= g;
  const thumbLeft = stopLeft(`var(--hx-effort-pos, ${idx})`, n, G.thumbInset);
  const galVar = `var(--hx-effort-gal, ${inGalaxy ? 1 : 0})`;
  const galIn = `var(--hx-effort-gal-in, ${inGalaxy ? 1 : 0})`;
  const brainPx = 26 * scale;
  const fillEnd = `color-mix(in oklab, ${ev("fill-high")} var(--hx-effort-heat, 0%), ${ev("fill-low")})`;
  const space = `linear-gradient(90deg, ${ev("space")} 0%, ${ev("space")} 40%, ${ev("space-mid")} 58%, ${ev("space-hi")} 72%, ${ev("space-top")} 88%, ${ev("space-hi")} 100%)`;

  return (
    <div
      ref={root}
      data-slot="effort-slider"
      data-galaxy={inGalaxy || undefined}
      className={cn(
        "relative w-[17.93em] text-[14px] leading-none select-none",
        chrome === "card" && "rounded-[0.714em] border shadow-[0_0.5em_1.4em_-0.3em_rgb(0_0_0/0.55)]",
        disabled && "opacity-50",
        className,
      )}
      style={{
        padding: chrome === "card" ? `${e(13)} ${e(12.7)} ${e(12.6)}` : undefined,
        background: chrome === "card" ? ev("card") : undefined,
        borderColor: chrome === "card" ? ev("border") : undefined,
        ...style,
      }}
      {...rest}
    >
      <div className="flex items-center justify-between" style={{ height: e(20) }}>
        <p className="flex items-baseline" style={{ gap: "0.6em", fontSize: e(15.7) }}>
          <span style={{ color: ev("muted") }}>{label}</span>
          <ValueLabel text={levels[idx].label} color={inGalaxy ? ev("galaxy-text") : ev("value")} still={reduce} speed={speed} />
        </p>
        {onHelp && (
          <button type="button" aria-label={helpLabel} title={helpLabel} onClick={onHelp} className="-m-1.5 grid place-items-center rounded-full p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ color: ev("muted"), marginRight: e(-6.5) }}>
            <CircleHelp style={{ width: e(14.6), height: e(14.6) }} strokeWidth={2} />
          </button>
        )}
      </div>
      <div className="flex items-center justify-between" style={{ marginTop: e(21.1), height: e(18), color: ev("muted") }}>
        <span style={{ fontSize: e(13.9) }}>{minLabel}</span>
        <span style={{ fontSize: e(13.9) }}>{maxLabel}</span>
      </div>
      <div
        ref={track}
        className={cn("relative touch-pan-y", disabled ? "cursor-not-allowed" : "cursor-pointer")}
        style={{ marginTop: e(12.6), height: e(23) }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <span aria-hidden className="absolute inset-x-0 -inset-y-2" />
        <div className="absolute inset-0 overflow-hidden" style={{ borderRadius: e(6.5), background: ev("track") }}>
          <span className="absolute inset-y-0 left-0" style={{ width: thumbLeft, background: `linear-gradient(90deg, ${ev("fill-from")}, ${fillEnd})`, opacity: `calc(1 - ${galVar})` }} />
          {near && (
            <span className="absolute inset-0" style={{ opacity: galIn, clipPath: `inset(0 calc(100% - ${thumbLeft}) 0 0)` }}>
              <span className="absolute inset-0" style={{ background: space }} />
              <span className="absolute inset-y-0" style={{ left: thumbLeft, width: e(110), translate: "-50% 0", background: `radial-gradient(closest-side, color-mix(in oklab, ${ev("galaxy-from")} 70%, transparent), transparent)` }} />
              <span className="absolute inset-0" style={{ maskImage: "linear-gradient(90deg, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.62) 30%, #000 58%)" }}>
              <PixelField
                mode={{ kind: "field", level: 1.1, ramp: 1, twinkle: 0.4, edge: 1, edgeWidth: pixelSize * scale * 5 }}
                trigger="progress"
                progress={1}
                direction={90}
                colorBy="random"
                palette={palette}
                edgeColor={`color-mix(in oklab, ${ev("galaxy-text")} 70%, white)`}
                pixelSize={pixelSize * scale}
                gap={pixelSize * scale * (G.gap / G.pitch)}
                cellRadius={0.6 * scale}
                radius={6.5 * scale}
                density={1.15 * intensity}
                speed={speed}
                glow={0.22 * intensity}
              />
              </span>
            </span>
          )}
        </div>
        {levels.map((l, i) => (
          <span
            key={l.value}
            aria-hidden
            className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: stopLeft(i, n, G.dotInset), width: e(3.4), height: i === rec ? e(11.4) : e(3.4), background: ev("dot") }}
          />
        ))}
        <span
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={typeof label === "string" ? label : "Effort"}
          aria-valuemin={0}
          aria-valuemax={n - 1}
          aria-valuenow={idx}
          aria-valuetext={levels[idx].label}
          aria-disabled={disabled || undefined}
          onKeyDown={onKeyDown}
          className="absolute top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ left: thumbLeft, width: e(26), height: e(26) }}
        >
          <span ref={bloom} aria-hidden className="pointer-events-none absolute rounded-full opacity-0" style={{ inset: e(-30), background: "radial-gradient(closest-side, rgb(255 255 255 / 0.9) 15%, rgb(255 255 255 / 0.5) 45%, rgb(255 255 255 / 0.15) 75%, transparent)" }} />
          {near && rays >= 0 ? (
            <span className="absolute left-1/2 top-1/2">
              <Burst active={inGalaxy} amount={gal} rays={rays} intensity={intensity} speed={speed} still={reduce} colors={[...EFFORT_RAYS.slice(0, 4), ev("spark")]} halo={ev("halo")} size={Math.round(brainPx * 5)} brain={brainPx}>
                <Thumb gal flashRef={whiteBrain} />
              </Burst>
            </span>
          ) : <Thumb gal={false} flashRef={whiteBrain} />}
        </span>
      </div>
      {rec >= 0 && (
        <div className="relative" style={{ marginTop: e(7.4), height: e(18), color: ev("muted") }}>
          <span ref={recRef} className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap" style={{ left: recLeft ?? 0, fontSize: e(13.9), visibility: recLeft === null ? "hidden" : undefined }}>{recommendedLabel}</span>
        </div>
      )}
    </div>
  );
}

/** The brain svg box: 100 units over 28.6 px, centred on the 26 px thumb */
const BRAIN_BOX: React.CSSProperties = { width: e(28.57), height: e(28.57), left: "50%", top: "50%", translate: "-50% -50%" };

/** Pink brain, crossfading to the larger galaxy brain with --hx-effort-gal; flashRef is the white wash used by the burst */
function Thumb({ gal, flashRef }: { gal: boolean; flashRef: React.Ref<SVGSVGElement> }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <span className="relative block" style={{ width: e(26), height: e(26), scale: gal ? "calc(1 + 0.36 * var(--hx-effort-gal, 1))" : undefined }}>
      <Brain fill={ev("thumb")} edge={ev("thumb-edge")} className="absolute" style={{ ...BRAIN_BOX, opacity: gal ? "calc(1 - var(--hx-effort-gal))" : undefined }} />
      {gal && <Brain fill={[ev("galaxy-from"), ev("galaxy-to")]} gradientId={`hx-effort-${id}`} edge={ev("galaxy-edge")} className="absolute" style={{ ...BRAIN_BOX, opacity: "var(--hx-effort-gal)" }} />}
      <Brain ref={flashRef} fill="white" edge="transparent" className="pointer-events-none absolute opacity-0" style={BRAIN_BOX} />
    </span>
  );
}
