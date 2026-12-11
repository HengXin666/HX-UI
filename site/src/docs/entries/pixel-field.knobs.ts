import type { PixelDither } from "@/effects/pixel-field-engine";
import { PIXEL_PALETTE } from "@/effects/pixel-field-engine";
import type { Values } from "../types";

/** Panel overrides every scene applies on top of its own look */
export interface Knobs {
  /** undefined keeps the scene's own colours */
  palette?: readonly string[];
  pixelScale: number;
  density: number;
  speed: number;
  glow: number;
  dither: PixelDither;
  round: boolean;
}

export const PF_PALETTES: Record<string, { label: string; colors?: readonly string[] }> = {
  scene: { label: "原版" },
  rainbow: { label: "彩虹", colors: PIXEL_PALETTE },
  brand: { label: "品牌", colors: ["var(--brand)", "var(--chart-2)", "var(--chart-4)"] },
  ember: { label: "余烬", colors: ["var(--destructive)", "var(--warning)", "var(--chart-3)"] },
  mono: { label: "单色", colors: ["var(--foreground)"] },
};

export const knobsOf = (v: Values): Knobs => ({
  palette: PF_PALETTES[String(v.palette)]?.colors,
  pixelScale: Number(v.pixelScale),
  density: Number(v.density),
  speed: Number(v.speed),
  glow: Number(v.glow),
  dither: v.dither as PixelDither,
  round: Boolean(v.round),
});
