import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeToggle, type ThemeToggleValue } from "@/components/ui/theme-toggle";
import { useTheme } from "@/hooks/use-theme";
import type { DemoProps } from "../types";
import { RIM_GAP, RIM_WIDTH, TOGGLE_PALETTES, rimPx } from "./theme-toggle";

const mix = (light: string, dark: string) => `color-mix(in oklab, ${light} calc(var(--p) * 100%), ${dark})`;

export default function ThemeToggleDemo({ values: v, onEvent }: DemoProps) {
  const scene = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ThemeToggleValue>("dark");
  const { resolved } = useTheme();
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const current = v.followSite ? resolved : mode;
  const palette = TOGGLE_PALETTES[String(v.palette)] ?? TOGGLE_PALETTES.original;
  const onProgressChange = useCallback((p: number) => scene.current?.style.setProperty("--p", p.toFixed(4)), []);
  // the track is 2.18 thumbs wide; keep it inside narrow phones
  const size = width ? Math.min(Number(v.size), Math.floor((width - 48) / 2.3)) : Number(v.size);
  const common = {
    size,
    intensity: Number(v.intensity),
    speed: Number(v.speed),
    scatter: Number(v.scatter),
    // at 1x the component keeps its own per-mode rim, so only a moved knob pins a px value
    rimWidth: v.rimWidth === 1 ? undefined : rimPx(size, Number(v.rimWidth), RIM_WIDTH),
    rimGap: v.rimGap === 1 ? undefined : rimPx(size, Number(v.rimGap), RIM_GAP),
    rimSoftness: Number(v.rimSoftness),
    draggable: Boolean(v.draggable),
    warm: palette.warm,
    cool: palette.cool,
    onProgressChange,
  };
  return (
    <div
      ref={scene}
      className="absolute inset-0 flex flex-col items-center justify-center gap-[clamp(20px,5vh,40px)] overflow-hidden px-6"
      style={{
        ["--p" as string]: current === "light" ? 1 : 0,
        background:
          `radial-gradient(120% 90% at 50% 0%, ${mix("#ebeae7", "#19191c")}, transparent 70%), ` +
          `linear-gradient(180deg, ${mix("#e4e3e0", "#141416")}, ${mix("#d6d2cf", "#0b0d0f")})`,
      }}
    >
      {v.followSite ? (
        <ThemeToggle {...common} onValueChange={(m) => onEvent?.(m === "light" ? "已切到浅色" : "已切到深色")} />
      ) : (
        <ThemeToggle {...common} value={mode} onValueChange={setMode} />
      )}
      <p className="text-center text-sm tracking-wide" style={{ color: mix("rgb(40 38 35 / 0.6)", "rgb(235 235 240 / 0.55)") }}>
        {current === "light" ? "浅色 · 白天阅读" : "深色 · 夜间护眼"}
      </p>
    </div>
  );
}
