import { PixelField } from "@/effects/pixel-field";
import { MOON_GLYPH, SUN_GLYPH } from "@/effects/pixel-glyphs";
import { cn } from "@/lib/utils";
import type { Knobs } from "./pixel-field.knobs";

/** Appearance button whose pixel icon scatters and re-forms between moon and sun */
export function GlyphScene({ k, dark, onToggle }: { k: Knobs; dark: boolean; onToggle: () => void }) {
  return (
    <div className={cn("flex w-full flex-col items-center gap-5 px-4 py-10 transition-colors duration-500", dark && "dark")}>
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-label="深色外观"
        onClick={onToggle}
        className={cn(
          "relative size-[148px] rounded-[36px] transition-[background-color,box-shadow,transform] duration-500 active:scale-[0.97] sm:size-[168px] sm:rounded-[40px]",
          dark
            ? "bg-[#262628] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_-18px_50px_-14px_color-mix(in_oklch,var(--brand)_55%,transparent),0_18px_40px_-18px_black]"
            : "bg-[#f2eee9] shadow-[inset_0_1px_0_white,0_-18px_50px_-14px_color-mix(in_oklch,var(--warning)_70%,transparent),0_18px_40px_-18px_rgba(0,0,0,0.35)]",
        )}
      >
        <PixelField
          mode={{ kind: "glyph", glyph: dark ? MOON_GLYPH : SUN_GLYPH, fit: 0.48, scatter: 0.55 }}
          palette={k.palette ?? [dark ? "#fefcfd" : "#3a3936"]}
          gap={1.1 * k.pixelScale}
          cellRadius={k.round ? 1.5 : 0.6}
          density={k.density}
          speed={k.speed}
          glow={(dark ? 0.35 : 0) * k.glow}
          dither={k.dither}
          bleed={40}
        />
      </button>
      <div className={cn("text-center transition-colors duration-500", dark ? "text-white" : "text-[#3a3936]")}>
        <p className="text-[14px] font-medium">{dark ? "深色外观" : "浅色外观"}</p>
        <p className={cn("mt-1 text-[12px]", dark ? "text-white/45" : "text-black/45")}>点一下切换, 图标由像素散开再重新拼成</p>
      </div>
    </div>
  );
}
