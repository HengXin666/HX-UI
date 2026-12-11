import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";
import { InvoiceScene, type SceneOptions } from "./signature/invoice-scene";
import { PhoneFrame } from "./signature/phone-frame";
import { THEMES } from "./signature-pad";

export function sceneOptions(v: DemoProps["values"]): SceneOptions {
  return {
    speed: Number(v.speed),
    inkMin: Number(v.inkMin),
    inkMax: Number(v.inkMax),
    pressure: v.pressure as SceneOptions["pressure"],
    smoothing: Number(v.smoothing),
    mode: v.mode as SceneOptions["mode"],
    grid: Number(v.grid),
    clear: Boolean(v.clear),
  };
}

export default function SignaturePadDemo({ values }: DemoProps) {
  const theme = THEMES[String(values.theme)] ?? THEMES.paper;
  return (
    <div className={cn("w-full self-stretch", theme.className)} data-theme={theme.dataTheme} style={theme.vars}>
      <div className="h-[860px] w-full text-foreground bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] py-2">
        <PhoneFrame>
          <InvoiceScene options={sceneOptions(values)} />
        </PhoneFrame>
      </div>
    </div>
  );
}
