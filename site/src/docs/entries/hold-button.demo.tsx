import { Trash2 } from "lucide-react";
import type * as React from "react";
import { HoldButton, type HoldTone } from "@/interactions/hold-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { DemoProps } from "../types";

const COPY = {
  en: {
    title: "Delete project",
    body: "This removes atlas-web, its 214 deployments and 3 domains. It can’t be undone.",
    meta: "214 deployments · 3 domains",
    idle: "Hold to delete project",
    holding: (s: string) => <>Deleting in <span className="tabular-nums">{s}</span> s</>,
    done: "Project deleted",
    released: (p: number) => `Released at ${p}%`,
    dialog: "Delete in a dialog",
    cancel: "Cancel",
  },
  zh: {
    title: "删除项目",
    body: "将删除 atlas-web 及其 214 次部署和 3 个域名，无法恢复。",
    meta: "214 次部署 · 3 个域名",
    idle: "长按删除项目",
    holding: (s: string) => <><span className="tabular-nums">{s}</span> 秒后删除</>,
    done: "项目已删除",
    released: (p: number) => `已松手，按到 ${p}%`,
    dialog: "在对话框里删除",
    cancel: "取消",
  },
};

/** 真实场景: 项目设置页底部的危险区卡片, 和同一个动作的确认对话框 */
export default function HoldButtonDemo({ values, onEvent }: DemoProps) {
  const t = COPY[values.lang === "zh" ? "zh" : "en"];
  const tone = values.tone as HoldTone;
  const common = {
    duration: Number(values.duration),
    segments: Number(values.segments),
    cell: Number(values.cell),
    intensity: Number(values.intensity),
    rewind: Number(values.rewind),
    tone,
  };
  // 原作的红比 destructive 令牌偏粉: 从令牌转 10° 色相, 不写死颜色
  const hue = values.hue === "crimson" && tone === "destructive" ? ({ "--hx-hold-color": "oklch(from var(--destructive) calc(l - 0.016) calc(c - 0.011) calc(h - 9.5))" } as React.CSSProperties) : undefined;
  return (
    <div className="flex w-full max-w-[396px] flex-col items-center gap-4" style={hue}>
      <section className="w-full rounded-[20px] border bg-card p-6 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.6)]">
        <div className="flex gap-3.5">
          <span className="grid size-[38px] shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_oklch,var(--hx-hold-color,var(--destructive))_12%,transparent)] ring-1 ring-[color-mix(in_oklch,var(--hx-hold-color,var(--destructive))_25%,transparent)] ring-inset">
            <Trash2 className="size-[18px] text-[color:var(--hx-hold-color,var(--destructive))]" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px] leading-5 font-semibold">{t.title}</h3>
            <p className="mt-1 text-[13px] leading-[19.5px] text-muted-foreground">{t.body}</p>
          </div>
        </div>
        <div className="mt-5 flex h-[46px] items-center gap-3 rounded-xl border border-foreground/[0.07] bg-foreground/[0.03] pr-3.5 pl-[7px]">
          <span className="grid size-[31px] shrink-0 place-items-center rounded-lg bg-foreground/[0.06] font-mono text-[12px] font-semibold">AW</span>
          <span className="shrink-0 font-mono text-[13px] font-medium">atlas-web</span>
          <span className="ml-auto truncate text-[12px] text-muted-foreground">{t.meta}</span>
        </div>
        <HoldButton
          {...common}
          className="mt-5"
          holdingLabel={t.holding}
          doneLabel={t.done}
          resetAfter={values.resetAfter ? 1250 : undefined}
          onComplete={() => onEvent?.(`${t.done}: atlas-web`)}
          onCancel={(p) => onEvent?.(t.released(Math.round(p * 100)))}
        >
          {t.idle}
        </HoldButton>
      </section>
      <ConfirmDialog
        trigger={<Button variant="ghost" size="sm" className="text-muted-foreground">{t.dialog}</Button>}
        title={t.title}
        description={t.body}
        tone="destructive"
        hold={common.duration}
        confirmLabel={t.idle}
        cancelLabel={t.cancel}
        doneLabel={t.done}
        onConfirm={() => new Promise((ok) => setTimeout(ok, 400))}
      />
    </div>
  );
}
