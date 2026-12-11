import { useEffect, useRef, useState } from "react";
import { Brain, CircleHelp } from "lucide-react";
import { PixelField } from "@/effects/pixel-field";
import { cn } from "@/lib/utils";
import type { Knobs } from "./pixel-field.knobs";

const LEVELS = ["低", "中", "高", "超高", "最高", "星系"];
const RECOMMENDED = 1;
export const GALAXY = ["var(--chart-2)", "var(--chart-4)", "var(--brand)", "color-mix(in oklch, var(--brand) 45%, white)"];
const RAYS = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2);

/** Effort slider whose track turns into a twinkling pixel galaxy at the top level */
export function GalaxyScene({ k }: { k: Knobs }) {
  const [level, setLevel] = useState(LEVELS.length - 1);
  const flash = useRef<HTMLSpanElement>(null);
  const galaxy = level === LEVELS.length - 1;
  const frac = level / (LEVELS.length - 1);
  useEffect(() => {
    if (!galaxy || !flash.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    flash.current.animate([{ opacity: 0.9, transform: "scale(0.5)" }, { opacity: 0, transform: "scale(1.6)" }], { duration: 520 / k.speed, easing: "cubic-bezier(.2,.7,.2,1)" });
  }, [galaxy, k.speed]);
  const thumb = `calc(${frac} * (100% - 44px) + 22px)`;
  return (
    <div className="dark w-full max-w-[468px] px-4 py-8">
      <div className="rounded-[22px] bg-[#171717] px-[22px] pb-4 pt-5 text-white">
        <div className="flex items-center justify-between">
          <p className="text-[20px]">
            <span className="text-white/50">推理强度</span>
            <span className={cn("ml-3 transition-colors", galaxy ? "text-[color-mix(in_oklch,var(--info)_55%,white)]" : "text-white")}>{LEVELS[level]}</span>
          </p>
          <CircleHelp className="size-6 text-white/45" />
        </div>
        <div className="mt-6 flex justify-between text-[18px] text-white/45"><span>更快</span><span>更聪明</span></div>
        <div className="relative mt-3 h-10">
          <div
            className="absolute inset-0 overflow-hidden rounded-[10px] bg-[#252525] transition-[background] duration-300"
            style={galaxy ? { background: "linear-gradient(90deg, color-mix(in oklch, var(--brand) 8%, #06040c), color-mix(in oklch, var(--brand) 30%, #100a1e))" } : undefined}
          >
            {!galaxy && (
              <div
                className="absolute inset-y-0 left-0 rounded-[10px] transition-[width] duration-300 ease-out"
                style={{ width: `calc(${frac} * (100% - 44px) + 30px)`, background: "linear-gradient(90deg, transparent, color-mix(in oklch, var(--chart-4) 45%, var(--brand)))", opacity: 0.75 }}
              />
            )}
            {!galaxy && LEVELS.map((_, i) => (
              <span key={i} className={cn("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40", i === RECOMMENDED ? "h-4 w-[5px] rounded-[3px] bg-white/55" : "size-[5px]")} style={{ left: `calc(${i / (LEVELS.length - 1)} * (100% - 44px) + 22px)` }} />
            ))}
            {galaxy && (
              <PixelField
                mode={{ kind: "field", level: 0.85, ramp: 0.85, twinkle: 0.4, edge: 0.8, edgeWidth: 30 }}
                trigger="progress"
                progress={1}
                direction={90}
                palette={k.palette ?? GALAXY}
                pixelSize={8 * k.pixelScale}
                gap={2 * k.pixelScale}
                cellRadius={(k.round ? 2.5 : 1) * k.pixelScale}
                density={k.density}
                speed={k.speed}
                glow={0.3 * k.glow}
                dither={k.dither}
              />
            )}
          </div>
          <span className="pointer-events-none absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center transition-[left] duration-300 ease-out" style={{ left: thumb }}>
            {galaxy && (
              <svg aria-hidden className="absolute size-[120px] animate-[spin_14s_linear_infinite] motion-reduce:animate-none" viewBox="-60 -60 120 120">
                {RAYS.map((a, i) => (
                  <line key={i} x1={Math.cos(a) * 26} y1={Math.sin(a) * 26} x2={Math.cos(a) * (44 + (i % 3) * 8)} y2={Math.sin(a) * (44 + (i % 3) * 8)} stroke="color-mix(in oklch, var(--info) 60%, white)" strokeWidth={1.6} strokeDasharray="1.6 3.4" opacity={0.55} />
                ))}
              </svg>
            )}
            <span ref={flash} className="absolute inset-[-16px] rounded-full bg-[radial-gradient(circle,white,transparent_65%)] opacity-0" />
            <Brain
              className={cn("relative size-11 drop-shadow-[0_0_6px_rgba(0,0,0,0.6)] transition-colors", galaxy ? "fill-[color-mix(in_oklch,var(--brand)_70%,var(--info))] text-[color-mix(in_oklch,var(--info)_40%,white)]" : "fill-[var(--chart-4)] text-[color-mix(in_oklch,var(--chart-4)_40%,white)]")}
              strokeWidth={1.6}
            />
          </span>
          <input
            type="range"
            min={0}
            max={LEVELS.length - 1}
            step={1}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            aria-label="推理强度"
            aria-valuetext={LEVELS[level]}
            className="absolute inset-0 size-full cursor-pointer touch-none opacity-0"
          />
        </div>
        <div className="relative mt-3 h-7 text-[18px] text-white/45">
          <span className="absolute -translate-x-[18%]" style={{ left: `calc(${RECOMMENDED / (LEVELS.length - 1)} * (100% - 44px) + 22px)` }}>推荐</span>
        </div>
      </div>
    </div>
  );
}
