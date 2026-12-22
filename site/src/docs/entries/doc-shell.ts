import type { DocEntry } from "../types";

export const docShell: DocEntry = {
  slug: "doc-shell",
  name: "DocShell",
  title: "文档页框架",
  section: "ui",
  group: "导航",
  description: "长文档、排查报告这类一页读完的内容用：左栏列章节，右栏列当前章节的小节，中间是正文。滚动时两栏都高亮读到的位置（最后一个顶边越过 offset 的锚点，滚到底取最后一项），点击平滑跳到锚点，减弱动效时直接跳。窄屏收起两栏，正文上方换成可横滑的章节条。正文跟随窗口滚动，也可以放进自己的滚动容器。",
  file: "src/components/ui/doc-shell.tsx",
  importFrom: "@/components/ui/doc-shell",
  demo: () => import("./doc-shell.demo"),
  source: () => import("@/components/ui/doc-shell.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: false,
  defaults: { navTitle: "章节", tocTitle: "本页目录", offset: 24 },
  componentDefaults: { navTitle: "章节", tocTitle: "本页目录", offset: 80 },
  controls: [
    { type: "text", key: "navTitle", label: "左栏标题" },
    { type: "text", key: "tocTitle", label: "右栏标题" },
    { type: "number", key: "offset", label: "读到线", min: 0, max: 160, step: 4, unit: "px" },
  ],
  usage: (v) => `import { DocShell } from "@/components/ui/doc-shell";

const sections = [
  { id: "summary", label: "结论" },
  { id: "chain", label: "源码逐跳", items: [{ id: "hop-1", label: "请求入口" }, { id: "hop-2", label: "写日志头" }] },
  { id: "fix", label: "怎么修" },
];

export function Report() {
  return (
    <DocShell
      sections={sections}
      header={<Hero />}${v.navTitle !== "章节" ? `\n      navTitle="${v.navTitle}"` : ""}${v.tocTitle !== "本页目录" ? `\n      tocTitle="${v.tocTitle}"` : ""}${Number(v.offset) !== 80 ? `\n      offset={${Number(v.offset)}}` : ""}
    >
      <section id="summary">...</section>
      <section id="chain">
        <h3 id="hop-1">请求入口</h3>
        <h3 id="hop-2">写日志头</h3>
      </section>
      <section id="fix">...</section>
    </DocShell>
  );
}
`,
  props: [
    { name: "sections", type: "{ id, label, items?: { id, label }[] }[]", description: "章节和它的小节；id 是正文里元素的 id。左栏列章节，右栏列当前章节和它的 items。" },
    { name: "header", type: "ReactNode", description: "正文上方的通栏，如标题区。" },
    { name: "navTitle / tocTitle", type: "ReactNode", default: '"章节" / "本页目录"', description: "两栏的小标题。" },
    { name: "navFooter", type: "ReactNode", description: "左栏底部的小字，如数据核对时间。" },
    { name: "offset", type: "number", default: "80", description: "锚点顶边越过视口（或滚动容器）顶部多少 px 算读到，也是点击跳转后留出的距离；有吸顶头时设成头的高度。" },
    { name: "scrollContainer", type: "RefObject<HTMLElement>", description: "正文在自己的滚动容器里时传它；不给就跟随窗口。" },
    { name: "updateHash", type: "boolean", default: "true", description: "点击后把地址栏 hash 换成锚点 id；用 hash 路由的页面关掉。" },
    { name: "navLabel / tocLabel", type: "string", default: '"章节导航" / "本页目录"', description: "两个 nav 的 aria-label；当前项带 aria-current=\"location\"。" },
  ],
  biz: {
    consumers: ["woa-lo/HX-Home 排查页"],
    why: "排查页要按 HXLoLi 博客的版式交给业务方: 左章节导航, 右本页目录, 滚动高亮。现有 Sidebar 是应用侧栏 (折叠, 菜单项, 移动端抽屉), 没有锚点滚动高亮和右栏目录, 拼不出文档页。",
    issue: 215,
    promote: "第二个仓库的长文档页用到时晋升为通用, 删掉 biz 字段即可",
    themeVars: [
      { name: "--hx-doc-shell-max", default: "90rem", description: "三栏整体的最大宽度" },
      { name: "--hx-doc-shell-nav", default: "15rem", description: "左栏宽度 (lg 起显示)" },
      { name: "--hx-doc-shell-toc", default: "14rem", description: "右栏宽度 (xl 起显示)" },
      { name: "--hx-doc-shell-top", default: "0px", description: "两栏吸顶的位置; 页面有吸顶头时设成头的高度" },
      { name: "--hx-doc-shell-active", default: "var(--brand)", description: "当前项的指示条和右栏当前项文字" },
      { name: "--hx-doc-shell-active-bg", default: "var(--muted)", description: "左栏当前章节和窄屏章节条当前项的底色" },
      { name: "--hx-doc-shell-rail", default: "var(--border)", description: "右栏目录左侧的竖线" },
    ],
  },
};
