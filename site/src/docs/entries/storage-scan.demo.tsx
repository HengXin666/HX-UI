import { StorageScan } from "@/interactions/storage-scan";
import {
  DEMO_CAPACITY,
  demoCategories,
  demoCleanups,
} from "@/interactions/storage-scan/data";
import type { DemoProps } from "../types";

const FORMATS: Record<string, (n: number) => string> = {
  gb: (n) => `${n.toFixed(1)} GB`,
  gb0: (n) => `${Math.round(n)} GB`,
  mb: (n) => `${Math.round(n * 1024).toLocaleString("en-US")} MB`,
};

const ZH = {
  used: (c: string) => `已用, 共 ${c}`,
  available: (f: string) => `可用 ${f}`,
  calculating: "正在计算",
  looking: "正在寻找可以清理的内容",
  freed: (f: string, free: string) => (
    <>
      已释放 {f}, <span className="opacity-60">可用 {free}</span>
    </>
  ),
  done: "暂时没有值得清理的了",
  rescan: "重新扫描",
};

/** 系统设置的存储空间卡片: 扫描, 悬停查看一类, 清理缓存, 倒废纸篓 */
export default function StorageScanDemo({ values, onEvent }: DemoProps) {
  const zh = values.lang === "zh";
  const fmt = FORMATS[String(values.format)] ?? FORMATS.gb;
  return (
    <div className="dark w-full max-w-[584px] text-foreground">
      <StorageScan
        categories={demoCategories(zh)}
        cleanups={demoCleanups(zh)}
        capacity={DEMO_CAPACITY}
        labels={zh ? ZH : undefined}
        formatSize={fmt}
        autoScan={Boolean(values.autoScan)}
        scanDuration={Number(values.scanDuration)}
        overlap={Number(values.overlap)}
        cleanDuration={Number(values.cleanDuration)}
        cooldown={Number(values.cooldown)}
        cell={Number(values.cell)}
        gap={Number(values.gap)}
        density={Number(values.density)}
        glow={Number(values.glow)}
        sparks={Number(values.sparks)}
        twinkle={Number(values.twinkle)}
        onScanComplete={(n) =>
          onEvent?.(zh ? `扫描完成: ${fmt(n)}` : `Scan finished: ${fmt(n)}`)
        }
        onClean={(id, n) =>
          onEvent?.(zh ? `${id} 释放 ${fmt(n)}` : `${id} freed ${fmt(n)}`)
        }
      />
    </div>
  );
}
