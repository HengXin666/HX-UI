import type { InteractionMeta } from "../types";

export const meta = {
  id: "effort-slider",
  title: "推理强度滑块",
  scene: "给 AI 回答选思考强度：越往右越慢越聪明，最高一档「星系」炸开成闪烁的像素星河。",
  inspiredBy: "inspora galaxy brain effort slider",
  budgetKb: 14,
  controls: [
    { kind: "number", key: "intensity", label: "星系强度", min: 0, max: 2, step: 0.1, default: 1 },
    { kind: "number", key: "rays", label: "光线条数", min: 0, max: 32, step: 1, default: 16 },
    { kind: "boolean", key: "shake", label: "进入星系时震动", default: true },
  ],
} as const satisfies InteractionMeta;
