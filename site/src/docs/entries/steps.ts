import type { DocEntry } from "../types";

export const steps: DocEntry = {
  slug: "steps",
  name: "Steps",
  title: "步骤条",
  section: "ui",
  group: "导航",
  description: "一件事要分几步做完时用：接入、开通、审批。每步有 完成 / 进行中 / 未开始 / 出错 四种状态，连接线跟着前一步变色。横向在窄容器里自动转纵向；传 onValueChange 后步骤可点。",
  file: "src/components/ui/steps.tsx",
  importFrom: "@/components/ui/steps",
  demo: () => import("./steps.demo"),
  source: () => import("@/components/ui/steps.tsx?raw").then((m) => m.default),
  defaults: { orientation: "horizontal", scenario: "waiting", clickable: false, dismissible: false },
  componentDefaults: {},
  presets: [
    { label: "等待报到", values: { scenario: "waiting", orientation: "horizontal" } },
    { label: "报到出错", values: { scenario: "error" } },
    { label: "纵向可点", values: { orientation: "vertical", clickable: true } },
  ],
  demoOnly: ["scenario", "dismissible"],
  controls: [
    { type: "select", key: "orientation", label: "方向", options: [{ value: "horizontal", label: "横向" }, { value: "vertical", label: "纵向" }] },
    { type: "select", key: "scenario", label: "进度", options: [{ value: "waiting", label: "等待报到" }, { value: "error", label: "报到出错" }, { value: "done", label: "已运行" }] },
    { type: "toggle", key: "clickable", label: "可点击" },
    { type: "toggle", key: "dismissible", label: "弹窗可点遮罩关" },
  ],
  usage: (v) => `import { Steps } from "@/components/ui/steps";\n\nexport function AccessProgress(${v.clickable ? "{ step, onStepChange }: { step: string; onStepChange: (v: string) => void }" : ""}) {\n  return (\n    <Steps${v.orientation === "vertical" ? `\n      orientation="vertical"` : ""}${v.clickable ? `\n      value={step}\n      onValueChange={onStepChange}` : ""}\n      aria-label="接入进度"\n      items={[\n        { value: "key", title: "生成密钥", description: "10 分钟内有效", meta: "14:02", status: "done" },\n        { value: "send", title: "发给 Agent", meta: "14:03", status: "done" },\n        { value: "register", title: "报到", description: "等待 Agent 调用报到接口", status: "current" },\n        { value: "run", title: "开始运行", status: "todo" },\n      ]}\n    />\n  );\n}\n\n// 弹窗只能点按钮关: <DialogContent dismissible={false}>\n`,
  props: [
    { name: "items", type: "{ value?, title, description?, meta?, status?, disabled? }[]", description: "步骤；meta 是尾注，如时间。value 不给时用下标。" },
    { name: "items[].status", type: '"done" | "current" | "todo" | "error"', default: '"todo"', description: "颜色取 success / primary / muted / destructive 令牌；current 带轻微脉冲，减弱动效时不动，并标 aria-current=\"step\"。" },
    { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "横向在容器窄于 36rem 时自动转纵向。" },
    { name: "value / onValueChange", type: "string / (value) => void", description: "受控选中；传了 onValueChange 步骤才可点，不传就是纯展示。" },
    { name: "statusLabels", type: "Partial<Record<status, string>>", default: '"已完成" / "进行中" / "未开始" / "出错"', description: "读屏念的状态文字。" },
    { name: "DialogContent.dismissible", type: "boolean", default: "true", description: "false 时点遮罩、按 Esc 都不关，只能用关闭按钮或受控 open 关闭。" },
  ],
};
