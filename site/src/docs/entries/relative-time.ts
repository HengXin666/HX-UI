import type { DocEntry } from "../types";

export const relativeTime: DocEntry = {
  slug: "relative-time",
  name: "RelativeTime",
  title: "相对时间",
  section: "ui",
  group: "展示",
  description: "「3 分钟前」这样的相对时间, 悬停显示带时区偏移的 ISO 8601 绝对时间。同页所有实例共用一个计时器定时刷新。",
  file: "src/components/ui/relative-time.tsx",
  importFrom: "@/components/ui/relative-time",
  demo: () => import("./relative-time.demo"),
  source: () => import("@/components/ui/relative-time.tsx?raw").then((m) => m.default),
  defaults: { short: false },
  componentDefaults: {},
  controls: [
    { type: "toggle", key: "short", label: "短格式" },
  ],
  usage: (v) => `import { RelativeTime } from "@/components/ui/relative-time";\n\n<RelativeTime date={commit.time * 1000}${v.short ? " short" : ""} />\n`,
  props: [
    { name: "date", type: "number | string | Date", description: "毫秒时间戳或可解析的时间。" },
    { name: "locale", type: "string", description: "Intl 语言, 默认跟随浏览器。" },
    { name: "short", type: "boolean", default: "false", description: "3m / 2h / 5d。" },
    { name: "tooltip", type: "boolean", default: "true", description: "悬停显示 ISO 时间。" },
    { name: "title", type: "string", description: "自定义提示内容。" },
  ],
};
