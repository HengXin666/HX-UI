import type { InteractionMeta } from "../types";

export const meta = {
  id: "storage-scan",
  title: "存储扫描",
  scene:
    "系统设置里的存储空间页: 扫描时各类文件按颜色点阵块逐个计入, 白热的前沿冷却成类别色; 悬停或轻点一类把它点亮; 清理缓存, 清倒废纸篓时那一块化成火花散去, 用量数字跟着往下掉。",
  inspiredBy: "inspora storage-scanne (keshav)",
  budgetKb: 9,
  controls: [
    {
      kind: "number",
      key: "scanDuration",
      label: "扫描时长 (毫秒)",
      min: 1500,
      max: 9000,
      step: 100,
      default: 4500,
    },
    {
      kind: "number",
      key: "cleanDuration",
      label: "清理时长 (毫秒)",
      min: 600,
      max: 5000,
      step: 100,
      default: 2200,
    },
    {
      kind: "number",
      key: "density",
      label: "点阵密度",
      min: 0.3,
      max: 2,
      step: 0.05,
      default: 1,
    },
  ],
} as const satisfies InteractionMeta;
