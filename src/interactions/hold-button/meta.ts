import type { InteractionMeta } from "../types";

export const meta = {
  id: "hold-button",
  title: "长按确认",
  scene: "删除项目、注销账号这类不可撤销的操作。按住才算数，松手即取消，倒计时说清还要多久。",
  inspiredBy: "inspora hold-to-delete (aadi)",
  budgetKb: 5,
  controls: [
    { kind: "number", key: "duration", label: "按住时长 (毫秒)", min: 600, max: 4000, step: 100, default: 1500 },
    { kind: "number", key: "segments", label: "分段", min: 4, max: 32, step: 1, default: 18 },
    { kind: "text", key: "label", label: "文案", default: "长按删除项目" },
  ],
} as const satisfies InteractionMeta;
