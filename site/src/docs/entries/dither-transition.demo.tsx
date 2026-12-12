import type { DitherPaletteName } from "@/effects/dither-transition-core";
import type { DemoProps } from "../types";
import { DitherScenes, type Tuning } from "./dither-transition.scenes";
import { DT_PALETTES } from "./dither-transition";

export default function DitherTransitionDemo({ values: v }: DemoProps) {
  const p = DT_PALETTES[String(v.palette)];
  const t: Tuning = {
    palette: p?.colors ?? (p?.name as DitherPaletteName | undefined),
    speed: Number(v.speed),
    density: Number(v.density),
    pixelSize: 4 * Number(v.pixelScale),
    gap: 0.5 * Number(v.pixelScale),
    glitch: Number(v.glitch),
    glow: Number(v.glow),
    ring: v.ring ? 2.5 : 0,
    lift: v.lift ? 0.02 : 0,
  };
  const only = v.scene === "all" ? undefined : (String(v.scene) as "flight" | "deploy" | "call");
  return (
    <div className="dark grid min-h-[520px] w-full place-items-center bg-[#0a0a0a] px-4 py-10">
      <DitherScenes t={t} only={only} />
    </div>
  );
}
