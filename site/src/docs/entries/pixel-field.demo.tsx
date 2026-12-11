import { useState } from "react";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";
import { knobsOf } from "./pixel-field.knobs";
import { WaveScene } from "./pixel-field.wave";
import { GalaxyScene } from "./pixel-field.galaxy";
import { StorageScene } from "./pixel-field.storage";
import { GlyphScene } from "./pixel-field.glyph";

const GROUND: Record<string, string> = {
  wave: "bg-[#0a0a0a]",
  galaxy: "bg-[#101010]",
  storage: "bg-[#f4f4f2]",
};

export default function PixelFieldDemo({ values: v }: DemoProps) {
  const k = knobsOf(v);
  const scene = String(v.scene);
  const [dark, setDark] = useState(true);
  const ground = scene === "glyph" ? (dark ? "bg-[#121214]" : "bg-[#e5e4e2]") : GROUND[scene];
  return (
    <div className={cn("grid min-h-[520px] w-full place-items-center transition-colors duration-500", ground)}>
      {scene === "wave" && <WaveScene k={k} />}
      {scene === "galaxy" && <GalaxyScene k={k} />}
      {scene === "storage" && <StorageScene k={k} />}
      {scene === "glyph" && <GlyphScene k={k} dark={dark} onToggle={() => setDark((d) => !d)} />}
    </div>
  );
}
