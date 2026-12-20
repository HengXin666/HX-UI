import type { DocEntry } from "../types";

export const statActions: DocEntry = {
  slug: "stat-actions",
  name: "StatActions",
  title: "互动计数栏",
  section: "ui",
  group: "操作",
  description: "一组「图标 + 文字 + 数字」的按钮：赞同（可按下）、评论 / 群里 N 条（链接）、收藏（可切换）、分享（动作）。每项在类型上只能是三种之一：可切换（pressed + onPressedChange，button aria-pressed）、链接（href，渲染成 a）、动作（onClick）。row 横排用在文章流条目和文末；rail 竖排（图标在上、数字在下）用在阅读页右侧，↑ ↓ Home End 在项间移动焦点，整栏只占一个 Tab 位。可访问名含数字（「赞同, 6」），读屏再念「已按下」。按下态只换图标填充和文字颜色，不用彩色；数字变化只淡入，减弱动效时直接换。默认格式化 formatCount：999 / 1 万 / 1.2 万 / 3.4 亿，locale 可配。",
  file: "src/components/ui/stat-actions.tsx",
  importFrom: "@/components/ui/stat-actions",
  demo: () => import("./stat-actions.demo"),
  source: () => import("@/components/ui/stat-actions.tsx?raw").then((m) => m.default),
  defaults: { locale: "zh-CN", hideZero: true },
  componentDefaults: { locale: "zh-CN", hideZero: true },
  controls: [
    { type: "select", key: "locale", label: "数字格式", options: [{ value: "zh-CN", label: "中文 万 / 亿" }, { value: "zh-TW", label: "繁体 萬 / 億" }, { value: "en", label: "英文 K / M" }] },
    { type: "toggle", key: "hideZero", label: "0 不显示数字" },
  ],
  usage: (v) => `import { StatActions } from "@/components/ui/stat-actions";
import { BookmarkIcon, ChevronUpIcon, MessageSquareIcon, Share2Icon } from "lucide-react";

export function ArticleStats({ a, onVote, onSave, onShare }: Props) {
  // 组件只受控显示: 乐观更新在调用方 (先改 state, 请求失败再改回)
  return (
    <StatActions${v.locale !== "zh-CN" ? ` locale="${v.locale}"` : ""}${v.hideZero ? "" : " hideZero={false}"}
      items={[
        { key: "up", icon: <ChevronUpIcon />, label: "赞同", count: a.votes, pressed: a.voted, onPressedChange: onVote },
        { key: "talk", icon: <MessageSquareIcon />, label: "群里", count: a.talk, unit: "条", href: "#talk" },
        { key: "save", icon: <BookmarkIcon />, label: "收藏", count: a.saves, pressed: a.saved, onPressedChange: onSave },
        { key: "share", icon: <Share2Icon />, label: "分享", onClick: onShare },
      ]}
    />
  );
}

// 阅读页右侧: 竖排, ↑ ↓ 移动焦点
<StatActions layout="rail" aria-label="文章互动" items={items} />

// 服务端也能用的格式化 (不带 "use client"):
import { formatCount } from "@/components/ui/stat-actions-model";
formatCount(12345); // "1.2 万"
`,
  props: [
    { name: "items", type: "StatActionItem[]", description: "每项共有 key / icon / label / count? / unit? / disabled? / title?，再加三选一：可切换 { pressed, onPressedChange }（button aria-pressed）、链接 { href, target?, rel? }（a）、动作 { onClick }（button）。类型上互斥，混写会报错。" },
    { name: "layout", type: '"row" | "rail"', default: '"row"', description: "row 横排（图标、名字、数字一行，每项一个 Tab 位）；rail 竖排 toolbar（图标在上、数字在下，没有数字时显示名字；↑ ↓ Home End 移动焦点，roving tabindex）。" },
    { name: "format", type: "(n: number) => string", description: "数字格式化；默认 formatCount(n, locale)。" },
    { name: "locale", type: "string", default: '"zh-CN"', description: "默认格式化的 locale：zh-CN 万 / 亿，zh-TW / zh-HK 萬 / 億，其他 locale 走 Intl compact（12.3K）。" },
    { name: "hideZero", type: "boolean", default: "true", description: "count 为 0 时只显示名字。" },
    { name: "aria-label", type: "string", description: "整栏的可访问名；rail 默认「互动」。" },
    { name: "可访问名", type: "行为", description: "每项 aria-label =「名字, 数字[ 单位]」，如「赞同, 6」「群里, 14 条」，数字用格式化后的写法，与屏幕上一致；可切换项另有 aria-pressed，读屏念「已按下」。" },
    { name: "formatCount(n, locale?)", type: "@/components/ui/stat-actions-model", description: "纯函数，不带 \"use client\"。不到 9995 原样（999、9994），之后 1 万、1.2 万、36 万、3.4 亿；满 0.9995 个单位就进位（9999 → 1 万，99,950,000 → 1 亿）；一个单位下小于 100 留一位小数。statLabel(label, shown, unit?) 拼可访问名。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 信息流 (#853) 的文章流计数行、阅读页文末与右侧竖排互动栏。Button + Toggle 能逐个拼，但横竖两种排法、万 / 亿格式化、按下态、含数字的可访问名每处都要重写；效果图里是一排手拼的 Button。",
    issue: 210,
    promote: "第二个仓库要用就晋升为通用 (API 已不带业务字段, 文案和格式化都可配), 删掉 biz 字段即可",
    themeVars: [
      { name: "--hx-stat-actions-gap", default: "4px", description: "项与项之间的间距 (row 横向, rail 纵向)" },
      { name: "--hx-stat-actions-pressed-fg", default: "var(--foreground)", description: "按下态的文字和图标颜色 (未按下是 muted-foreground)" },
      { name: "--hx-stat-actions-pressed-bg", default: "transparent", description: "按下态的底色; 默认不铺底, 只靠图标填充和文字颜色区分" },
    ],
  },
};
