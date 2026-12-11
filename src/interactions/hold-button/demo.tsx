"use client";

import type { ControlValues } from "../types";
import { HoldButton } from "./index";

export default function HoldButtonDemo({ values }: { values: ControlValues }) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border bg-card p-5">
      <div className="text-sm font-medium">删除 tally-web</div>
      <p className="text-xs text-muted-foreground">38 个看板与 2 个自定义域名会一起删除，无法恢复。</p>
      <HoldButton
        duration={Number(values.duration)}
        segments={Number(values.segments)}
        holdingLabel={(s) => <>还剩 <span className="tabular-nums">{s}</span> 秒</>}
        doneLabel="已删除"
        resetAfter={1250}
        onComplete={() => {}}
      >
        {String(values.label)}
      </HoldButton>
    </div>
  );
}
