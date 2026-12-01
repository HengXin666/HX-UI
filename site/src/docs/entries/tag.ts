import type { DocEntry } from "../types";

export const tag: DocEntry = {
  slug: "tag",
  name: "Tag",
  title: "标签",
  section: "ui",
  group: "展示",
  description: "列表行里密集出现的短标签: 提交类型, 分区, 状态。默认淡底同色字, 六种语义色调; mono 用于哈希和版本号。",
  file: "src/components/ui/tag.tsx",
  importFrom: "@/components/ui/tag",
  demo: () => import("./tag.demo"),
  source: () => import("@/components/ui/tag.tsx?raw").then((m) => m.default),
  defaults: { tone: "brand", variant: "soft", dot: false },
  componentDefaults: {},
  controls: [
    { type: "select", key: "tone", label: "色调", options: ["neutral", "brand", "success", "warning", "destructive", "info"].map((v) => ({ value: v, label: v })) },
    { type: "select", key: "variant", label: "样式", options: [{ value: "soft", label: "淡底" }, { value: "outline", label: "描边" }, { value: "solid", label: "实底" }] },
    { type: "toggle", key: "dot", label: "色点" },
  ],
  usage: (v) => `import { Tag } from "@/components/ui/tag";\n\n<Tag tone="${v.tone}"${v.variant !== "soft" ? ` variant="${v.variant}"` : ""}${v.dot ? " dot" : ""}>feat</Tag>\n`,
  props: [
    { name: "tone", type: '"neutral" | "brand" | "success" | "warning" | "destructive" | "info"', default: '"neutral"', description: "语义色调。" },
    { name: "variant", type: '"soft" | "outline" | "solid"', default: '"soft"', description: "淡底, 描边或实底。" },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "高 18 / 20 / 24px。" },
    { name: "dot", type: "boolean", default: "false", description: "前置同色圆点。" },
    { name: "mono", type: "boolean", default: "false", description: "等宽字体, 用于哈希, 版本号。" },
  ],
};
