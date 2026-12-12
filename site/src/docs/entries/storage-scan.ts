import type { DocEntry } from "../types";

const D = {
  lang: "en",
  format: "gb",
  autoScan: true,
  scanDuration: 4500,
  overlap: 0.8,
  cleanDuration: 2200,
  cooldown: 1400,
  cell: 3.65,
  gap: 1.25,
  density: 1,
  glow: 1,
  sparks: 1,
  twinkle: 1,
};

export const storageScan: DocEntry = {
  slug: "storage-scan",
  name: "StorageScan",
  en: "Storage Scan",
  title: "存储扫描",
  section: "ui",
  group: "数据",
  description:
    "磁盘用量卡片: 扫描时各类文件按顺序交叠计入, 每块是类别色的点阵, 刚计入的列先白热再冷却成类别色, 顶行常亮, 中间稀疏闪烁; 悬停 (触屏轻点) 一类, 其它块变暗, 这一块点阵加密, 图例的高亮底滑过去, 计数下方换成这一类的说明; 清理缓存, 倒废纸篓时这一块从右缘收缩, 白色溶解边甩出火花, 用量数字和图例一起往下掉。类别, 清理项, 文案, 数字格式都由数据给, 颜色只走令牌和 --hx-storage-*; 减少动态效果时直接跳到每一步的结果。",
  file: "src/interactions/storage-scan/index.tsx",
  importFrom: "@/interactions/storage-scan",
  demo: () => import("./storage-scan.demo"),
  source: () =>
    import("@/interactions/storage-scan/index.tsx?raw").then((m) => m.default),
  defaults: D,
  componentDefaults: {
    autoScan: true,
    scanDuration: 4500,
    overlap: 0.8,
    cleanDuration: 2200,
    cooldown: 1400,
    cell: 3.65,
    gap: 1.25,
    density: 1,
    glow: 1,
    sparks: 1,
    twinkle: 1,
  },
  demoOnly: ["lang", "format"],
  remountOnChange: true,
  stageHeight: 520,
  presets: [
    { label: "原作", values: D },
    { label: "中文", values: { ...D, lang: "zh" } },
    {
      label: "慢扫描",
      values: { ...D, scanDuration: 8000, overlap: 0.3, cooldown: 1600 },
    },
    { label: "粗点阵", values: { ...D, cell: 6, gap: 2, density: 1.1 } },
    { label: "安静", values: { ...D, glow: 0, sparks: 0, twinkle: 0 } },
    { label: "MB 计数", values: { ...D, format: "mb" } },
  ],
  controls: [
    {
      type: "select",
      key: "lang",
      label: "文案",
      options: [
        { value: "en", label: "English" },
        { value: "zh", label: "中文" },
      ],
    },
    {
      type: "select",
      key: "format",
      label: "计数格式",
      options: [
        { value: "gb", label: "357.8 GB" },
        { value: "gb0", label: "358 GB" },
        { value: "mb", label: "366,387 MB" },
      ],
    },
    { type: "toggle", key: "autoScan", label: "挂载即扫描" },
    {
      type: "number",
      key: "scanDuration",
      label: "扫描时长",
      min: 1500,
      max: 9000,
      step: 100,
      unit: "ms",
    },
    {
      type: "number",
      key: "overlap",
      label: "类别交叠",
      min: 0,
      max: 0.9,
      step: 0.05,
    },
    {
      type: "number",
      key: "cleanDuration",
      label: "清理时长",
      min: 600,
      max: 5000,
      step: 100,
      unit: "ms",
    },
    {
      type: "number",
      key: "cooldown",
      label: "白热冷却",
      min: 100,
      max: 3000,
      step: 50,
      unit: "ms",
    },
    {
      type: "number",
      key: "cell",
      label: "格距",
      min: 2.5,
      max: 10,
      step: 0.05,
      unit: "px",
    },
    {
      type: "number",
      key: "gap",
      label: "格缝",
      min: 0.5,
      max: 3,
      step: 0.25,
      unit: "px",
    },
    {
      type: "number",
      key: "density",
      label: "点阵密度",
      min: 0.3,
      max: 2,
      step: 0.05,
    },
    {
      type: "number",
      key: "glow",
      label: "光晕",
      min: 0,
      max: 1.5,
      step: 0.05,
    },
    { type: "number", key: "sparks", label: "火花", min: 0, max: 3, step: 0.1 },
    {
      type: "number",
      key: "twinkle",
      label: "闪烁",
      min: 0,
      max: 3,
      step: 0.1,
    },
  ],
  usage: (v) => {
    const keys = [
      "scanDuration",
      "overlap",
      "cleanDuration",
      "cooldown",
      "cell",
      "gap",
      "density",
      "glow",
      "sparks",
      "twinkle",
    ] as const;
    const attrs =
      keys
        .filter((k) => v[k] !== D[k])
        .map((k) => `      ${k}={${v[k]}}\n`)
        .join("") + (v.autoScan ? "" : "      autoScan={false}\n");
    return `import { StorageScan, type StorageCategory, type StorageCleanup } from "@/interactions/storage-scan";
import { AppWindow, Layers, Trash2 } from "lucide-react";

const categories: StorageCategory[] = [
  { id: "apps", label: "Apps", size: 52.6, color: "var(--info)", icon: <AppWindow />, detail: "Penrose Studio is the largest at 6.2 GB.", paths: ["/Applications/Penrose Studio.app"] },
  { id: "caches", label: "Caches", size: 46.8, color: "var(--warning)", icon: <Layers />, paths: ["~/Library/Caches/pnpm"] },
  { id: "trash", label: "Trash", size: 31.4, color: "var(--destructive)", icon: <Trash2 /> },
];

const cleanups: StorageCleanup[] = [
  { category: "caches", keep: 1.2, action: "Clear caches", progress: "Clearing caches", message: "Caches are using 46.8 GB. Apps rebuild them when they need them." },
  { category: "trash", action: "Empty Trash", progress: "Emptying the Trash", message: "The Trash is holding 31.4 GB of things you've already deleted." },
];

export function StoragePanel() {
  return (
    <StorageScan
      categories={categories}
      cleanups={cleanups}
      capacity={512}
${attrs}      onClean={(id, freed) => console.log(id, freed)}
    />
  );
}

/* CSS: 白热色, 空槽点阵色和文字层次都能按处覆盖 */
.storage { --hx-storage-hot: white; --hx-storage-track: var(--foreground); --hx-storage-dim: color-mix(in oklch, var(--foreground) 50%, transparent); }
`;
  },
  props: [
    {
      name: "categories",
      type: "StorageCategory[]",
      description:
        "按条形顺序的类别: id, label, size, color (任意 CSS 颜色, 可用令牌), icon, detail (悬停时计数下方的说明), paths (扫描到这一类时闪过的路径)。图例按同一顺序逐行排。",
    },
    {
      name: "capacity",
      type: "number",
      description:
        "磁盘容量, 单位和 size 相同; 条形宽度按 size / capacity 分配。",
    },
    {
      name: "cleanups",
      type: "StorageCleanup[]",
      default: "[]",
      description:
        "页脚依次提供的清理项: category, keep (清理后剩多少, 默认 0), action (按钮), message (页脚说明), progress (进行中的标题), paths。做完的不再出现, 全部做完显示 done 文案。",
    },
    {
      name: "formatSize",
      type: "(size: number) => string",
      default: '一位小数 + " GB"',
      description: "计数, 图例, 释放量都用它打印。",
    },
    {
      name: "formatCapacity",
      type: "(capacity: number) => string",
      default: '数字 + " GB"',
      description: "打印容量, 交给 labels.used。",
    },
    {
      name: "labels",
      type: "Partial<StorageScanLabels>",
      description:
        "used, available, calculating, looking, freed, done, rescan, 做多语言用。",
    },
    {
      name: "autoScan",
      type: "boolean",
      default: "true",
      description:
        "挂载即扫描; false 时直接显示扫描结果。重新扫描会重读 categories 并重新提供清理项。",
    },
    {
      name: "scanDuration / overlap",
      type: "number",
      default: "4500 / 0.8",
      description:
        "整次扫描的毫秒数; 相邻类别的计数窗口交叠多少 (0 逐个, 越大越同时)。",
    },
    {
      name: "cleanDuration",
      type: "number",
      default: "2200",
      description: "一次清理的毫秒数, 先快后慢。",
    },
    {
      name: "cooldown",
      type: "number",
      default: "1400",
      description: "刚计入的列保持白热的时间常数 (毫秒)。",
    },
    {
      name: "cell / gap",
      type: "number",
      default: "3.65 / 1.25",
      description: "点阵格距与格缝 (px)。",
    },
    {
      name: "density / twinkle",
      type: "number",
      default: "1 / 1",
      description: "静止时亮点的比例倍数; 亮点重新抽签的速度, 0 不闪。",
    },
    {
      name: "glow / sparks",
      type: "number",
      default: "1 / 1",
      description: "条形的光晕强度; 清理时火花数量倍数, 0 关掉。",
    },
    {
      name: "focus / onFocusChange",
      type: "string | null / (id) => void",
      description: "受控的高亮类别; 不给就由悬停, 轻点, 键盘聚焦决定。",
    },
    {
      name: "onScanComplete / onClean",
      type: "(used) => void / (category, freed) => void",
      description: "扫描结束时的总用量; 一项清理结束时的类别和释放量。",
    },
    {
      name: "--hx-storage-hot / -track / -fg / -dim / -faint / -line",
      type: "CSS 变量",
      default: "foreground / foreground 7% / foreground / 50% / 32% / 7%",
      description: "白热色, 空槽点阵色, 文字三层和分隔线色。",
    },
  ],
};
