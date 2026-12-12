import type { InteractionMeta } from "../types";

export const meta = {
  id: "logo-copy-button",
  title: "染色复制",
  scene:
    "把一段提示词复制给 Claude Code, Cursor 或 Codex。点任意一个圆形标志，一圈彩色光波从它的中心向外扩散，扫过的标志被染色，再收回直到消失。",
  inspiredBy: "inspora shader-logo-coloring-tip",
  /* eager only; Spectrum edge and dots painters are lazy chunks that budgets skip */
  budgetKb: 8.5,
  controls: [
    {
      kind: "select",
      key: "trigger",
      label: "触发",
      options: [
        { value: "click", label: "点哪个标志从哪扩散" },
        { value: "loop", label: "自动重放" },
      ],
      default: "click",
    },
    {
      kind: "number",
      key: "size",
      label: "高度 (px)",
      min: 40,
      max: 96,
      step: 2,
      default: 60,
    },
    {
      kind: "number",
      key: "speed",
      label: "速度",
      min: 0.25,
      max: 2,
      step: 0.05,
      default: 1,
    },
  ],
} as const satisfies InteractionMeta;
