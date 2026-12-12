/** PixelField sweep mode: a state-change wave timed in milliseconds, fog around the origin, a launched front, an inside that clears, a flickering border ring; pure, no DOM */
import { clamp01, hash3, noise3, type FieldFrame, type FieldOut, type PixelGrid } from "./pixel-field-engine";

/** A wave timed for a state change: fog gathers at the origin, a dense front launches and sweeps the area, the border flickers last */
export interface PixelSweepMode {
  kind: "sweep";
  /** radial grows from origin; linear travels along direction */
  shape?: "radial" | "linear";
  /** ms of fog before the front launches */
  lead?: number;
  /** front speed after the launch burst, px per ms */
  velocity?: number;
  /** density of the fog around the origin, 0-1; default 0.3 radial, 0.6 linear */
  fog?: number;
  /** density left behind the dense band, 0-1 */
  trail?: number;
  /** border ring thickness in cells; 0 turns it off */
  ring?: number;
  /** radial only: horizontal distance scale at launch, rounding out to 1 as the front travels; below 1 the front starts wide and flat, as from a wide button */
  aspect?: number;
}

/** Timeline length of a sweep at speed 1, ms */
export const SWEEP_MS = 2100;

export interface SweepGeometry {
  w: number;
  h: number;
  /** origin, px */
  ox: number;
  oy: number;
  radial: boolean;
  /** travel direction for linear, degrees, 0 up, 90 right */
  direction: number;
}

const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Distance from the origin to the farthest point the front must reach */
export function sweepFar(s: SweepGeometry): number {
  if (s.radial) {
    return Math.max(Math.hypot(s.ox, s.oy), Math.hypot(s.w - s.ox, s.oy), Math.hypot(s.ox, s.h - s.oy), Math.hypot(s.w - s.ox, s.h - s.oy));
  }
  const a = (s.direction * Math.PI) / 180, ux = Math.sin(a), uy = -Math.cos(a);
  return Math.max(...[[0, 0], [s.w, 0], [0, s.h], [s.w, s.h]].map(([x, y]) => (x - s.ox) * ux + (y - s.oy) * uy), 1);
}

/** Front radius and phase at `ms` after the press: before `lead` only the fog grows; at `lead` the front jumps out of it and settles to `velocity` */
export function sweepFront(far: number, ms: number, m: Pick<PixelSweepMode, "lead" | "velocity" | "aspect"> = {}) {
  const lead = m.lead ?? 467, vel = m.velocity ?? 0.75;
  const r0 = Math.min(62, far * 0.16), burst = Math.min(60, far * 0.15);
  const end = far * 1.05;
  const span = Math.max(150, (end - r0 - burst) / vel);
  const launched = ms >= lead;
  const tau = ms - lead;
  const reach = launched ? r0 + vel * tau + burst * (1 - Math.exp(-tau / 40)) : 0;
  const fogR = Math.min(150, far * 0.35) * (1 - (1 - clamp01(ms / lead)) ** 2);
  const clearAt = lead + Math.max(150, span * 0.55);
  const clear = ms > clearAt ? far * 1.2 * (1 - (1 - clamp01((ms - clearAt) / (span * 0.9 + 350))) ** 2) : -1;
  const a = m.aspect ?? 1;
  const aspect = a + (1 - a) * smooth(10, 110, tau);
  return { reach, launched, lead, span, fogR, clear, aspect, band: far * 0.22 };
}

export function sampleSweep(m: PixelSweepMode, g: PixelGrid, f: FieldFrame, out: FieldOut) {
  const n = g.x.length, T = f.ms ?? f.p * SWEEP_MS;
  const geo: SweepGeometry = { w: g.w, h: g.h, ox: f.origin[0] * g.w, oy: f.origin[1] * g.h, radial: m.shape !== "linear", direction: f.direction };
  const far = sweepFar(geo);
  const { reach, launched, fogR, clear, band, lead, aspect } = sweepFront(far, T, m);
  const sx = geo.radial ? aspect : 1;
  const a = (f.direction * Math.PI) / 180, ux = Math.sin(a), uy = -Math.cos(a);
  const fringe = g.pitch * 9;
  const trail = m.trail ?? 0.55;
  const fog = (m.fog ?? (geo.radial ? 0.3 : 0.6)) * smooth(0, 160, T) * (1 - smooth(lead, lead + 260, T));
  const clearSoft = far * 0.35;
  const residue = 0.03 * (1 - smooth(900, 1200, T));
  const core = 0.7 * (1 - smooth(lead + 150, lead + 450, T));
  const ringW = (m.ring ?? 2.5) * g.pitch * 1.6;
  const ringV = 1 - smooth(1100, 2050, T);
  const tick = Math.floor(T / 70), slow = T * 0.0008;
  const random = f.colorBy === "random";
  for (let i = 0; i < n; i++) {
    const x = g.x[i], y = g.y[i], r1 = g.r1[i], r2 = g.r2[i];
    const dist = geo.radial ? Math.hypot((x - geo.ox) * sx, y - geo.oy) : Math.max(0, (x - geo.ox) * ux + (y - geo.oy) * uy);
    let v = 0, c = r1, e = 0, b = 0.7;
    if (fog > 0 && dist < fogR) {
      const k = 1 - dist / fogR;
      v = fog * k * (0.4 + 1.2 * noise3(x / (g.pitch * 5), y / (g.pitch * 5), slow * 3)) * (0.5 + r2);
      c = r1;
    }
    if (launched) {
      const behind = reach - dist;
      if (behind >= -fringe && behind < 0) {
        const k = 1 + behind / fringe;
        v = Math.max(v, 0.55 * k * k * (0.3 + r2));
        c = 0.02 + 0.2 * r1;
        e = r2 > 0.82 ? 1 : 0;
        b = 0.85;
      } else if (behind >= 0) {
        // the band emerges sparse and soft for the first ~150 ms after launch, then thickens into the dense front
        const ramp = smooth(30, 140, T - lead);
        const front = Math.exp(-behind / band) * (0.5 + 0.5 * clamp01(behind / (g.pitch * (3 + 5 * (1 - ramp))))) * (0.18 + 0.82 * ramp);
        const blot = 0.55 + 0.9 * noise3(x / (g.pitch * 6), y / (g.pitch * 6) + T * 0.004, slow);
        v = Math.max(front * 1.15, trail * blot * (0.6 + 0.4 * ramp));
        if (clear > 0 && dist < clear) v = v * smooth(clear - clearSoft, clear, dist) + residue * (hash3(i, tick, 3) < 0.5 ? 1 : 0);
        const side = geo.radial ? Math.abs(x - geo.ox) / (dist || 1) : 0;
        c = 0.22 + 0.78 * clamp01(behind / (far * 0.7)) ** 0.75 + 0.05 * side - 0.04 * blot;
        const cd = (behind - far * 0.12) / (far * 0.05);
        e = core > 0 ? core * ramp * Math.exp(-cd * cd) : 0;
        b = Math.max(front, 0.38);
        if (ringW > 0 && ringV > 0) {
          // the perimeter runs through the whole palette clockwise from the top left; wide soft clouds linger where the front ended, the fringe colour most
          const ang = Math.atan2(y - g.h / 2, x - g.w / 2) / (2 * Math.PI) + 0.375 + T * 0.00008;
          const hue = ang - Math.floor(ang);
          const cloud = clamp01(1.6 * noise3(x / (g.pitch * 22), y / (g.pitch * 22), 3.7) - 0.55) * (1 - smooth(0.08, 0.3, Math.min(hue, 1 - hue)) * 0.75);
          const reachW = ringW * (1 + 1.2 * cloud) + g.pitch * 9 * cloud * cloud;
          if (g.sd[i] > -reachW) {
            const flick = hash3(i, tick, 5);
            const clump = 0.55 + 0.9 * noise3(x / (g.pitch * 7), y / (g.pitch * 7), slow * 4);
            const depth = 1 + g.sd[i] / reachW;
            const rv = ringV * clump * depth ** 0.8 * (flick < 0.25 ? 0.1 : 0.55 + 0.45 * flick) * (0.75 + 0.25 * cloud);
            if (rv > v * 0.8) {
              c = clamp01(hue + 0.06 * (r1 - 0.5));
              b = 0.5 + 0.3 * depth;
              e = 0;
            }
            v = Math.max(v, rv);
          }
        }
      }
    }
    out.v[i] = v;
    out.c[i] = random ? r1 : clamp01(c);
    out.e[i] = e;
    out.b[i] = b;
  }
}
