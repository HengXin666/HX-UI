import type * as React from "react";
import type { DocEntry } from "../types";

/** 白纸配色: 文档站默认深色, 原作是白纸, 这里在演示范围内把令牌换成亮色 */
const PAPER = {
  colorScheme: "light",
  "--background": "#ffffff",
  "--foreground": "#0d0d0d",
  "--card": "#fdfdfd",
  "--muted": "#f3f3f3",
  "--muted-foreground": "#8e8e8e",
  "--border": "#e8e8e8",
  "--primary": "#121212",
  "--primary-foreground": "#ffffff",
  "--ring": "#b4b4b4",
} as React.CSSProperties;

/** 演示的配色: 只改 CSS 变量或主题, 组件代码不动 */
export const THEMES: Record<string, { label: string; className?: string; dataTheme?: string; vars?: React.CSSProperties }> = {
  paper: { label: "原作 (白纸)", dataTheme: "ink", vars: PAPER },
  night: { label: "深色", className: "dark", dataTheme: "ink" },
  brand: {
    label: "品牌色",
    vars: { "--hx-sign-attention": "var(--brand)", "--hx-sign-primary": "var(--brand)", "--hx-sign-glint": "var(--brand)" } as React.CSSProperties,
  },
  fountain: {
    label: "蓝墨水",
    dataTheme: "ink",
    vars: { ...PAPER, "--hx-sign-ink": "color-mix(in oklch, var(--info) 70%, black)", "--hx-sign-glint": "var(--info)" } as React.CSSProperties,
  },
};

const D = { speed: 1, inkMin: 1.6, inkMax: 3, pressure: "auto", smoothing: 0.5, mode: "draw", grid: 16, clear: false, theme: "paper" };

export const signaturePad: DocEntry = {
  slug: "signature-pad",
  name: "SignatureSheet",
  en: "Signature",
  title: "签署流程",
  section: "visual",
  group: "交互",
  description:
    "发票签署的完整一刻：底部“等你签名”的提示条本身就是面板，点开后文档退到暗处，先看摘要再翻到签名板。墨迹随运笔快慢粗细变化（触控笔用真实压感），抬笔后撤销与主按钮才醒来；签下后按钮上手写出 Signed，面板落下，你的笔迹从签名板飞进文档的签名位，落地闪一下暖光。签名板与预览位可以单独用，导出 SVG path 与 PNG。",
  file: "src/components/ui/signature-sheet.tsx",
  importFrom: "@hx/ui/ui/signature-sheet",
  demo: () => import("./signature-pad.demo"),
  source: () => import("@/components/ui/signature-sheet.tsx?raw").then((m) => m.default),
  fullPage: { label: "签署页", load: () => import("./signature-pad.full") },
  bleed: true,
  stageHeight: 860,
  remountOnChange: true,
  defaults: D,
  componentDefaults: D,
  demoOnly: ["theme"],
  presets: [
    { label: "原作", values: { ...D } },
    { label: "钢笔", values: { ...D, inkMin: 0.9, inkMax: 5, smoothing: 0.7, theme: "fountain" } },
    { label: "键入", values: { ...D, mode: "type" } },
    { label: "深色", values: { ...D, theme: "night" } },
    { label: "品牌色 + 清空", values: { ...D, theme: "brand", clear: true, grid: 0 } },
    { label: "慢放", values: { ...D, speed: 0.35 } },
  ],
  controls: [
    { type: "number", key: "speed", label: "动效倍速", min: 0.25, max: 2, step: 0.05, unit: "x" },
    { type: "number", key: "inkMin", label: "最细线宽", min: 0.5, max: 4, step: 0.1, unit: "px" },
    { type: "number", key: "inkMax", label: "最粗线宽", min: 1, max: 9, step: 0.1, unit: "px" },
    { type: "select", key: "pressure", label: "线宽来源", options: [{ value: "auto", label: "自动 (有压感用压感)" }, { value: "velocity", label: "运笔速度" }, { value: "pen", label: "触控笔压感" }, { value: "none", label: "等宽" }] },
    { type: "number", key: "smoothing", label: "平滑", min: 0, max: 1, step: 0.05 },
    { type: "select", key: "mode", label: "默认方式", options: [{ value: "draw", label: "手写" }, { value: "type", label: "键入" }] },
    { type: "number", key: "grid", label: "点阵间距", min: 0, max: 32, step: 2, unit: "px" },
    { type: "toggle", key: "clear", label: "显示清空" },
    { type: "select", key: "theme", label: "配色", options: Object.entries(THEMES).map(([value, t]) => ({ value, label: t.label })) },
  ],
  usage: (v) => `import { useRef, useState } from "react";
import { SignatureSheet } from "@hx/ui/ui/signature-sheet";
import { SignaturePreview } from "@hx/ui/ui/signature-preview";
import type { SignatureExport } from "@hx/ui/ui/signature-pad";

export function SignInvoice() {
  const slot = useRef<HTMLDivElement>(null);
  const [sig, setSig] = useState<SignatureExport | null>(null);
  return (
    <>
      <SignaturePreview ref={slot} value={sig} className="h-11 w-28" />
      <SignatureSheet
        title="Design services"
        description="Zip Zap has signed the invoice. Add your signature to confirm the work is complete."
        details={[[{ label: "Issued", value: "17 Nov 2026" }, { label: "Due", value: "24 Nov 2026" }], [{ label: "Invoice total", value: "$ 2,750" }]]}
        target={slot}${Number(v.speed) !== 1 ? `\n        speed={${v.speed}}` : ""}
        padProps={{ defaultMode: "${v.mode}", grid: ${v.grid}, actions: ${v.clear ? '["clear", "undo"]' : '["undo"]'}, ink: { minWidth: ${v.inkMin}, maxWidth: ${v.inkMax}, pressure: "${v.pressure}", smoothing: ${v.smoothing} } }}
        onSign={(s) => api.sign(invoiceId, { svg: s.svg, png: s.png })}
        onSigned={setSig}
      />
    </>
  );
}

// 只要签名板
import { SignaturePad, type SignaturePadHandle } from "@hx/ui/ui/signature-pad";
const pad = useRef<SignaturePadHandle>(null);
<SignaturePad ref={pad} actions={["clear", "undo"]} onInkChange={setReady} />
const { svg, path, png } = pad.current!.export()!;

/* CSS: 颜色全是变量, 默认取主题令牌 */
.invoice { --hx-sign-ink: var(--info); --hx-sign-attention: var(--brand); --hx-sign-glint: var(--chart-3); }
`,
  props: [
    { name: "title / description", type: "ReactNode", description: "摘要页的标题与说明。" },
    { name: "details", type: "{ label, value }[][]", description: "摘要卡片的行，每组之间一条分隔线。" },
    { name: "target", type: "RefObject<HTMLElement>", description: "签名飞去的位置，通常是 SignaturePreview；不给就不飞。" },
    { name: "onSign", type: "(sig: SignatureExport) => void | Promise<void>", description: "提交签名。返回 Promise 时按钮一直写字直到完成；抛错退回签名板，笔迹保留。" },
    { name: "onSigned", type: "(sig) => void", description: "签名落到 target 上之后。" },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "false", description: "展开与收起（收起时是提示条）。" },
    { name: "labels", type: "Partial<SignatureSheetLabels>", description: "status, close, next, submit, preview, signTitle, signDescription 文案。" },
    { name: "speed", type: "number", default: "1", description: "动效倍速，1 是原作节奏（展开 450ms，翻页 380ms，写字 800ms，飞行 560ms）。" },
    { name: "contained", type: "boolean", default: "false", description: "铺在最近的定位父元素里；否则固定在视口底部，宽屏居中不超过 480px。" },
    { name: "onPreview", type: "(() => void) | null", description: "Preview 胶囊的动作，默认收起面板看文档；null 不显示。" },
    { name: "padProps", type: "SignaturePadProps", description: "转给签名板。" },
    { name: "SignaturePad ink", type: "{ minWidth, maxWidth, pressure, smoothing, taper }", default: "1.6, 3, auto, 0.5, 10", description: "墨迹：慢粗快细；pressure auto 有真实压感时按压感。" },
    { name: "SignaturePad mode / tabs / actions / grid / height", type: "draw | type; boolean; (undo | clear)[]; number; number", default: "draw, true, [undo], 16, 184", description: "手写或键入（手写体字体栈兜底），右上角操作，点阵间距（0 关），画布高度。" },
    { name: "SignaturePadHandle", type: "undo() clear() isEmpty() export(opts) inkRect()", description: "export 返回 { kind, svg, path, png, width, height, text }：手写的 path 是填充轮廓，PNG 透明底。" },
    { name: "SignaturePreview", type: "{ value, align, glint, glintDuration }", default: "start, true, 700", description: "文档上的签名位，新签名落下时闪暖光。" },
    { name: "--hx-sign-ink / -surface / -dot / -sheet / -primary / -attention / -glint / -scrim / -script", type: "CSS 变量", default: "foreground, muted, ..., card, primary, destructive+warning, chart-3, 黑 26%, 手写体栈", description: "所有颜色与键入字体。" },
  ],
  thumb: "签名飞进文档",
};
