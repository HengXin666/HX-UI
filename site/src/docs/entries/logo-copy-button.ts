import type { DocEntry } from "../types";

export const LOGO_COPY_PALETTES: Record<
  string,
  { label: string; value?: string | string[] }
> = {
  aurora: { label: "原作极光" },
  rainbow: { label: "彩虹", value: "rainbow" },
  brand: {
    label: "品牌",
    value: [
      "color-mix(in oklch, var(--brand) 40%, white)",
      "var(--brand)",
      "var(--chart-2)",
      "var(--chart-4)",
    ],
  },
  ember: {
    label: "余烬",
    value: [
      "color-mix(in oklch, var(--spectrum-2) 35%, white)",
      "var(--spectrum-1)",
      "var(--spectrum-2)",
      "var(--spectrum-3)",
    ],
  },
};

const D = {
  trigger: "click",
  palette: "aurora",
  speed: 1,
  intensity: 1,
  size: 60,
  origin: 0,
  ink: true,
};

export const logoCopyButton: DocEntry = {
  slug: "logo-copy-button",
  name: "LogoCopyButton",
  en: "Logo Copy",
  title: "染色复制",
  section: "ui",
  group: "操作",
  description:
    "一排标志徽章加一个 Copy 的复制按钮：点任意一个圆形标志，一圈极光光晕从这个标志的中心向外扩散，整条色带随半径等比放大，扫过的深色标志被染成色带的颜色、白色徽章保持白，然后被吸回直到完全消失，平时没有任何常驻光。连点时每次都从新点的标志再放一圈，上一圈照常收完，不会被打断。颜色全走令牌与 --hx-logo-copy-* 变量，尺寸只看一个 size，触屏同样可按，系统减弱动效时只复制不放波。",
  file: "src/interactions/logo-copy-button/index.tsx",
  importFrom: "@/interactions/logo-copy-button",
  demo: () => import("./logo-copy-button.demo"),
  source: () =>
    import("@/interactions/logo-copy-button/index.tsx?raw").then(
      (m) => m.default,
    ),
  bleed: true,
  stageHeight: 440,
  remountOnChange: false,
  defaults: { ...D, theme: "light" },
  componentDefaults: D,
  demoOnly: ["theme"],
  presets: [
    { label: "原作", values: { ...D, theme: "light" } },
    { label: "慢速扩散", values: { ...D, theme: "light", speed: 0.6 } },
    { label: "只铺底色", values: { ...D, theme: "light", ink: false } },
    { label: "淡色", values: { ...D, theme: "light", intensity: 0.6, palette: "rainbow" } },
    { label: "大号品牌", values: { ...D, theme: "light", size: 84, palette: "brand" } },
    { label: "暗色余烬", values: { ...D, theme: "dark", palette: "ember" } },
  ],
  controls: [
    {
      type: "select",
      key: "theme",
      label: "主题",
      options: [
        { value: "light", label: "浅色" },
        { value: "dark", label: "深色" },
      ],
    },
    {
      type: "select",
      key: "trigger",
      label: "触发",
      options: [
        { value: "click", label: "点哪个标志从哪扩散" },
        { value: "loop", label: "自动重放" },
        { value: "none", label: "不放波" },
      ],
    },
    {
      type: "select",
      key: "palette",
      label: "配色",
      options: Object.entries(LOGO_COPY_PALETTES).map(([value, p]) => ({
        value,
        label: p.label,
      })),
    },
    {
      type: "number",
      key: "speed",
      label: "速度",
      min: 0.25,
      max: 2.5,
      step: 0.05,
    },
    {
      type: "number",
      key: "intensity",
      label: "浓度",
      min: 0,
      max: 1,
      step: 0.05,
    },
    {
      type: "number",
      key: "size",
      label: "高度",
      min: 40,
      max: 96,
      step: 2,
      unit: "px",
    },
    {
      type: "number",
      key: "origin",
      label: "默认起点",
      min: 0,
      max: 2,
      step: 1,
    },
    { type: "toggle", key: "ink", label: "染色标志" },
  ],
  usage: (v) => {
    const pal = LOGO_COPY_PALETTES[String(v.palette)]?.value;
    const p = [
      v.trigger !== "click" && `trigger="${v.trigger}"`,
      pal &&
        (typeof pal === "string"
          ? `palette="${pal}"`
          : `palette={[${pal.map((c) => `"${c}"`).join(", ")}]}`),
      v.speed !== 1 && `speed={${v.speed}}`,
      v.intensity !== 1 && `intensity={${v.intensity}}`,
      v.size !== 60 && `size={${v.size}}`,
      v.origin !== 0 && `origin={${v.origin}}`,
      v.ink === false && "ink={false}",
    ].filter(Boolean);
    return `import { LogoCopyButton } from "@hx/ui/interactions";
import { AgentClientIcon } from "@hx/ui/agent";

const AGENTS = [
  { label: "Claude Code", icon: <AgentClientIcon client="claude" tone="brand" /> },
  { label: "Cursor", icon: <AgentClientIcon client="cursor" /> },
  { label: "Codex", icon: <AgentClientIcon client="codex" /> },
];

<LogoCopyButton logos={AGENTS} value={prompt}${p.length ? " " + p.join(" ") : ""} onCopy={() => toast.success("Prompt copied")} />

/* CSS: recolor under any ancestor */
.docs { --hx-logo-copy-surface: var(--secondary); --hx-spectrum-wake: var(--brand); }`;
  },
  props: [
    {
      name: "logos",
      type: "{ label: string; icon: ReactNode }[]",
      description:
        "徽章，按顺序叠放，后一个压住前一个。icon 里的 svg 自动定尺寸。",
    },
    {
      name: "value",
      type: "string | () => string | Promise<string>",
      description: "写进剪贴板的文本；给函数时在点击那一刻读取。",
    },
    {
      name: "onCopy",
      type: "(text: string) => void",
      description: "复制成功后调用。",
    },
    {
      name: "children / copiedLabel",
      type: "ReactNode",
      default: '"Copy" / "Copied"',
      description: "待命与复制后的文案；两者占同一格，切换时按钮不跳。",
    },
    {
      name: "copiedDuration",
      type: "number",
      default: "1600",
      description: "复制后的文案停留多久，ms。",
    },
    {
      name: "trigger",
      type: '"click" | "loop" | "none"',
      default: '"click"',
      description:
        "click 每按一次放一圈，从按到的那个徽章的中心出发，扩散、收回直到消失；连点时新一圈从新位置出发，旧的一圈照常收完。loop 每 1.88 s 从 origin 自动放一圈；none 不放波。",
    },
    {
      name: "origin",
      type: "number",
      default: "0",
      description: "按在文案上、用键盘触发或 loop 时，色波从第几个徽章出发。",
    },
    {
      name: "palette",
      type: '"aurora" | "rainbow" | "prism" | string[]',
      default: '"aurora"',
      description:
        "Spectrum 色板或任意 CSS 颜色，第一个是内圈淡色，最后一个是外沿。",
    },
    {
      name: "speed",
      type: "number",
      default: "1",
      description: "时间倍数。1 是原作：扩散 840 ms、停 60 ms、收回 330 ms。",
    },
    {
      name: "intensity",
      type: "number",
      default: "1",
      description: "色带浓度 0–1。",
    },
    {
      name: "ink",
      type: "boolean",
      default: "true",
      description:
        "扫过时把深色标志染成色带颜色（浅色主题 lighten，深色主题 darken）；关掉只铺底色。",
    },
    {
      name: "size",
      type: "number",
      default: "60",
      description: "胶囊高度 px，徽章、间距、字号、色波走多远都按它等比。",
    },
    {
      name: "reach",
      type: "number",
      default: "到文案左缘或第一个徽章，取远的",
      description: "色波最远走多远，px。",
    },
    {
      name: "--hx-logo-copy-surface / -border / -badge / -badge-border / -fg",
      type: "CSS 变量",
      default: "muted 加深 / card / foreground",
      description:
        "胶囊底、描边、徽章底、徽章描边、文字颜色；色带颜色走 --hx-spectrum-*。",
    },
  ],
};
