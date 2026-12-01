import type { DocEntry } from "../types";

export const activityBar: DocEntry = {
  slug: "activity-bar",
  name: "ActivityBar",
  title: "活动栏",
  section: "ui",
  group: "导航",
  description: "窗口最左侧的图标导航列。选中项左侧一道强调色竖条; 悬停出提示; 可带计数角标; 上下方向键移动焦点。",
  file: "src/components/ui/activity-bar.tsx",
  importFrom: "@/components/ui/activity-bar",
  demo: () => import("./activity-bar.demo"),
  source: () => import("@/components/ui/activity-bar.tsx?raw").then((m) => m.default),
  defaults: { badge: true },
  componentDefaults: {},
  controls: [
    { type: "toggle", key: "badge", label: "角标" },
  ],
  usage: () => `import { ActivityBar, ActivityBarItem } from "@/components/ui/activity-bar";\n\n<ActivityBar aria-label="视图">\n  <ActivityBarItem label="Changes" icon={<GitCommitIcon />} active />\n  <ActivityBarItem label="Uncommitted" icon={<FileDiffIcon />} badge={3} />\n</ActivityBar>\n`,
  props: [
    { name: "label", type: "string", description: "提示文字和无障碍名。" },
    { name: "icon", type: "ReactNode", description: "图标。" },
    { name: "active", type: "boolean", default: "false", description: "当前视图。" },
    { name: "badge", type: "number | string", description: "计数角标, 0 不显示。" },
    { name: "shortcut", type: "ReactNode", description: "提示里的快捷键。" },
    { name: "asChild", type: "boolean", default: "false", description: "渲染成子元素 (如路由链接)。" },
  ],
};
