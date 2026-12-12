import { useEffect, useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { AiButton, type AiButtonSize } from "@/components/ui/ai-button";
import type { SpectrumPalette, SpectrumTrigger } from "@/effects/spectrum-palette";
import type { DemoProps } from "../types";
import { AI_BUTTON_PALETTES } from "./ai-button";

const RANGES = [
  { label: "Last 7 days", kpis: [["Sessions", "11,284", "+2.4%"], ["Orders", "514", "+3.9%"], ["Conversion", "4.55%", "+0.3 pp"], ["Revenue", "$48.7k", "+6.2%"]], insight: "Orders are up 3.9% on the week. Most of the lift came from returning mobile shoppers on Tuesday and Wednesday, when the free shipping banner was live." },
  { label: "Last 30 days", kpis: [["Sessions", "48,420", "+3.1%"], ["Orders", "2,237", "+5.4%"], ["Conversion", "4.62%", "+0.6 pp"], ["Revenue", "$212.4k", "+8.1%"]], insight: "Conversion rose 0.6 pp after the one-page checkout shipped on Nov 18. Average order value is flat, so revenue grew from more orders rather than bigger ones." },
  { label: "Last 90 days", kpis: [["Sessions", "139,806", "-1.2%"], ["Orders", "6,121", "+2.0%"], ["Conversion", "4.38%", "+0.1 pp"], ["Revenue", "$571.9k", "+4.6%"]], insight: "Traffic dipped 1.2% over the quarter while orders still grew. Paid search sent fewer visitors, but email and direct buyers converted better." },
] as const;

const THINK_MS = 2200;

export default function AiButtonDemo({ values: v }: DemoProps) {
  const [range, setRange] = useState(1);
  const [thinking, setThinking] = useState(false);
  const [insight, setInsight] = useState<number | null>(null);
  const r = RANGES[range];
  useEffect(() => {
    if (!thinking) return;
    const id = setTimeout(() => { setThinking(false); setInsight(range); }, THINK_MS);
    return () => clearTimeout(id);
  }, [thinking, range]);

  return (
    <div className="dark absolute inset-0 overflow-auto bg-[oklch(0.17_0.002_300)] text-white">
      {/* soft clouds behind the card */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_35%_at_18%_12%,oklch(0.27_0.003_300/0.9),transparent),radial-gradient(35%_40%_at_85%_30%,oklch(0.24_0.003_300/0.8),transparent),radial-gradient(45%_40%_at_60%_95%,oklch(0.22_0.003_300/0.8),transparent)]" />
      <div className="relative flex min-h-full items-center justify-center px-4 py-10 sm:px-8">
        <section className="w-full max-w-[760px] rounded-[22px] border border-white/[0.09] bg-[linear-gradient(180deg,oklch(0.285_0.003_300),oklch(0.17_0.004_300)_30%,oklch(0.08_0.004_290))] shadow-[0_40px_90px_-30px_black,inset_0_1px_0_oklch(1_0_0/0.16)]">
          <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-5 px-5 pt-6 pb-6 sm:px-7 sm:pt-[26px]">
            <div className="min-w-0">
              <p className="text-[13px] text-white/45">Northwind Store</p>
              <h2 className="text-[22px] font-semibold tracking-tight text-white/90">Sales overview</h2>
            </div>
            <AiButton
              trigger={v.trigger as SpectrumTrigger}
              palette={AI_BUTTON_PALETTES[String(v.palette)]?.value as SpectrumPalette | undefined}
              size={v.size as AiButtonSize}
              speed={Number(v.speed)}
              intensity={Number(v.intensity)}
              spread={Number(v.spread)}
              split={Number(v.split)}
              boost={Number(v.boost)}
              busy={thinking}
              onClick={() => { setInsight(null); setThinking(true); }}
            >
              {thinking ? "Thinking..." : "Think with AI"}
            </AiButton>
          </header>
          <div className="border-t border-white/[0.07] px-5 pt-6 pb-6 sm:px-7 sm:pb-7">
            <div className="mb-6 flex items-center justify-between gap-4">
              <p className="text-[13px] text-white/40">Compared with the previous period</p>
              <button
                type="button"
                onClick={() => { setRange((i) => (i + 1) % RANGES.length); setInsight(null); }}
                className="flex h-[37px] shrink-0 items-center gap-2.5 rounded-[10px] border border-white/[0.07] bg-[oklch(0.07_0.01_300)] pr-3 pl-3 text-[13px] font-medium text-white/80 transition-colors hover:bg-[oklch(0.11_0.01_300)]"
              >
                <CalendarDays className="size-4 text-white/55" />
                {r.label}
                <ChevronDown className="ml-4 size-4 text-white/55" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {r.kpis.map(([k, val, d]) => (
                <div key={k} className="rounded-[14px] border border-white/[0.07] bg-[oklch(0.06_0.004_300)] px-4 pt-3.5 pb-3">
                  <dt className="text-[13px] text-white/45">{k}</dt>
                  <dd className="mt-1 text-[24px] font-semibold tracking-tight text-white/80 tabular-nums">{val}</dd>
                  <dd className={`font-mono text-[11px] ${d.startsWith("-") ? "text-[var(--destructive)]" : "text-white/35"}`}>{d}</dd>
                </div>
              ))}
            </dl>
            <p aria-live="polite" className="mt-5 min-h-[44px] text-[13px] leading-relaxed text-white/60">
              {insight === range ? r.insight : thinking ? "Reading orders, sessions and checkout events..." : "Ask AI to explain what changed in this period."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
