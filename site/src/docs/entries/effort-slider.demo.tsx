import { useState } from "react";
import { EffortSlider, type EffortLevel } from "@/interactions/effort-slider";
import type { DemoProps } from "../types";

const COPY = {
  en: {
    levels: [
      { value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" },
      { value: "extra", label: "Extra" }, { value: "max", label: "Max" }, { value: "galaxy", label: "Galaxy" },
    ] as EffortLevel[],
    label: "Effort", min: "Faster", max: "Smarter", rec: "Recommended", help: "About effort",
    budget: ["2k", "8k", "16k", "32k", "64k", "128k"], time: ["~3 s", "~10 s", "~25 s", "~50 s", "~2 min", "~5 min"],
    meta: (b: string, t: string) => `${b} thinking tokens · answers in ${t}`,
    picked: (l: string) => `Effort set to ${l}`,
  },
  zh: {
    levels: [
      { value: "low", label: "低" }, { value: "medium", label: "中" }, { value: "high", label: "高" },
      { value: "extra", label: "超高" }, { value: "max", label: "最高" }, { value: "galaxy", label: "星系" },
    ] as EffortLevel[],
    label: "推理强度", min: "更快", max: "更聪明", rec: "推荐", help: "关于推理强度",
    budget: ["2k", "8k", "16k", "32k", "64k", "128k"], time: ["约 3 秒", "约 10 秒", "约 25 秒", "约 50 秒", "约 2 分钟", "约 5 分钟"],
    meta: (b: string, t: string) => `思考预算 ${b} tokens · ${t}出结果`,
    picked: (l: string) => `推理强度：${l}`,
  },
};

const PALETTES: Record<string, string[] | undefined> = {
  galaxy: undefined,
  aurora: ["var(--chart-2)", "var(--chart-5)", "color-mix(in oklch, var(--chart-2) 50%, white)", "var(--info)", "color-mix(in oklch, var(--chart-5) 40%, var(--info))"],
  ember: ["var(--warning)", "var(--destructive)", "var(--chart-3)", "color-mix(in oklch, var(--warning) 50%, white)", "color-mix(in oklch, var(--destructive) 50%, var(--chart-4))"],
};

/** 原作场景: 深色底上的推理强度卡片, 下方一行显示这一档的思考预算 */
export default function EffortSliderDemo({ values, onEvent }: DemoProps) {
  const t = COPY[values.lang === "zh" ? "zh" : "en"];
  const [effort, setEffort] = useState("low");
  const i = Math.max(0, t.levels.findIndex((l) => l.value === effort));
  return (
    <div className="dark flex w-full flex-col items-center gap-5 bg-[color-mix(in_oklab,var(--foreground)_4.2%,var(--background))] px-4 py-14 text-foreground" style={{ minHeight: 420 }}>
      <EffortSlider
        levels={t.levels}
        value={effort}
        onValueChange={(v) => {
          setEffort(v);
          onEvent?.(t.picked(t.levels.find((l) => l.value === v)?.label ?? v));
        }}
        label={t.label}
        minLabel={t.min}
        maxLabel={t.max}
        recommendedLabel={t.rec}
        helpLabel={t.help}
        onHelp={() => onEvent?.(t.help)}
        galaxy={String(values.galaxy)}
        intensity={Number(values.intensity)}
        speed={Number(values.speed)}
        pixelSize={Number(values.pixelSize)}
        rays={Number(values.rays)}
        shake={Number(values.shake)}
        flash={Number(values.flash)}
        palette={PALETTES[String(values.palette)]}
        className={values.fluid ? "w-full max-w-[560px]" : undefined}
        style={{ fontSize: Number(values.size) }}
      />
      <p className="text-[12px] tabular-nums text-muted-foreground">{t.meta(t.budget[i], t.time[i])}</p>
    </div>
  );
}
