import type { DocEntry } from "../types";

export const pageHeader: DocEntry = {
  slug: "page-header",
  name: "PageHeader",
  title: "页头",
  section: "ui",
  group: "导航",
  description: "页面顶部的标题栏: 标题 + 副标题 + 右侧操作区, 可选标题前元素 (侧栏开关 / 返回)。sticky 时吸顶并加毛玻璃。390px 窄屏下标题与副标题各自截断成一行, 操作区不压缩; 副标题也可窄屏隐藏。无状态, 不需要 \"use client\"。",
  file: "src/components/ui/page-header.tsx",
  importFrom: "@/components/ui/page-header",
  demo: () => import("./page-header.demo"),
  source: () => import("@/components/ui/page-header.tsx?raw").then((m) => m.default),
  stageHeight: 480,
  defaults: { sticky: true, width: "720", subtitleMobile: "truncate" },
  componentDefaults: { sticky: false, subtitleMobile: "truncate" },
  controls: [
    { type: "toggle", key: "sticky", label: "吸顶 (sticky)" },
    { type: "select", key: "width", label: "宽度", options: [{ value: "720", label: "桌面" }, { value: "390", label: "390px" }] },
    { type: "select", key: "subtitleMobile", label: "窄屏副标题", options: [{ value: "truncate", label: "截断" }, { value: "hide", label: "隐藏" }] },
  ],
  usage: (v) => `import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";

<PageHeader
  title="收件箱"
  subtitle="3 个账号 · 128 封未读"${v.sticky ? "\n  sticky" : ""}${v.subtitleMobile === "hide" ? `\n  subtitleMobile="hide"` : ""}
  actions={<Button>写邮件</Button>}
/>
`,
  props: [
    { name: "title / subtitle", type: "ReactNode", description: "标题 (默认 h1) 与副标题, 各自单行截断。" },
    { name: "actions", type: "ReactNode", description: "右侧操作区, shrink-0, gap-2。" },
    { name: "leading", type: "ReactNode", description: "标题前元素, 如 SidebarTrigger、返回按钮。" },
    { name: "sticky", type: "boolean", default: "false", description: "吸顶 top-0 + 半透明底 + 背景模糊。" },
    { name: "as", type: '"h1" | "h2" | "h3"', default: '"h1"', description: "标题标签。" },
    { name: "subtitleMobile", type: '"truncate" | "hide"', default: '"truncate"', description: "<640px 时副标题截断或隐藏。" },
    { name: "...header", type: "ComponentProps<\"header\">", description: "其余属性透传到 <header>。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-Email"],
    why: "HX-Email 每个页面 (收件箱, 账号, 设置) 顶部都要标题 + 副标题 + 操作区并在滚动时吸顶; HX-UI 只有 SidebarInset (一个 main) 和 CardHeader (卡片内), 没有页面级页头, 消费方在 layout.tsx 手写了 Topbar。",
    issue: "HengXin666/HX-Email#48",
    promote: "第二个仓库要用就晋升为通用 (API 无业务字段), 删掉 biz 字段即可",
    themeVars: [
      { name: "--hx-page-header-bg", default: "var(--background)", description: "底色; sticky 时默认 color-mix(in oklab, var(--background) 72%, transparent)" },
      { name: "--hx-page-header-border", default: "var(--border)", description: "底边线" },
      { name: "--hx-page-header-height", default: "3.5rem", description: "最小高度" },
      { name: "--hx-page-header-blur", default: "var(--blur-glass)", description: "sticky 时背景模糊" },
      { name: "--hx-page-header-z", default: "30", description: "sticky 时层级" },
    ],
  },
};
