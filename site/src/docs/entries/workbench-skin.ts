import type { DocEntry } from "../types";
import { WB_TOKENS } from "./workbench-skin/tokens";

export const workbenchSkin: DocEntry = {
  slug: "workbench-skin",
  name: "WorkbenchSkin",
  en: "Workbench skin",
  title: "Workbench 皮肤",
  section: "ui",
  group: "展示",
  description: `第四套皮肤, 多 Agent 团队工作台的实测令牌: <html data-skin="workbench"> 或任意容器上写 data-skin="workbench"。四层表面 (应用外壳 --wb-shell, 页面画布 --wb-canvas, 卡片 --wb-surface, 浮层 --wb-surface-raised), 暗色描边是白色 6 / 9% 的半透明, 四种高度 (surface, menu, float, tooltip), 10 级按角色命名的字号 (micro 11 到 display 36), 圆角以 .5rem 为基 (xs 3 sm 4 md 6 lg 8 xl 12), 控件高 24 / 28 / 32 / 36, 动效 ease-ui-out / in 与 100 / 150 / 200ms, z 轴 sticky 10 chrome 20 overlay 40 popover 50; 字体 Inter (带 opsz 轴)。下表是唯一的映射表 (${WB_TOKENS.length} 个令牌): workbench.css 由它生成, npm run check:workbench 在无头 Chromium 里逐个比对计算值和实测值, 并证明 default / quiet / dsh 三套皮肤不变。外壳组件在 @hx/ui/workbench, 整页演示在 #/showcase/workbench。`,
  file: "src/styles/workbench.css",
  importFrom: "@hx/ui/theme",
  demo: () => import("./workbench-skin.demo"),
  source: () => import("@/styles/workbench.css?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  fullPage: { label: "Workbench 外壳", load: () => import("./workbench-skin/full") },
  defaults: { view: "shell" },
  componentDefaults: {},
  demoOnly: ["view"],
  presets: [
    { label: "外壳", values: { view: "shell" } },
    { label: "令牌", values: { view: "tokens" } },
  ],
  controls: [{ type: "select", key: "view", label: "视图", options: [{ value: "shell", label: "外壳" }, { value: "tokens", label: "令牌" }] }],
  usage: () => `import { ThemeProvider } from "@hx/ui/theme";
import { WorkbenchShell, AppRail, RailWorkspace, RailNav, RailNavItem, SpacePanel, PanelSection, PanelList, PanelRow, PageHeader, ViewPicker, HeaderActions, ChatDock } from "@hx/ui/workbench";

// Inter: 宿主自己加载, 字体族名 "Inter" (Google Fonts 的 Inter, 或把 @fontsource-variable/inter/files/*-opsz-normal.woff2 用 FontFace 注册成 "Inter")
<ThemeProvider defaultSkin="workbench">
  <WorkbenchShell rail={<AppRail>...</AppRail>} panel={<SpacePanel title="Work">...</SpacePanel>} dock={<ChatDock askIcon={icon} askLabel="Ask" />}>
    <PageHeader>
      <ViewPicker icon={icon} label="All issues" />
      <HeaderActions>...</HeaderActions>
    </PageHeader>
    {page}
  </WorkbenchShell>
</ThemeProvider>

// 组件里读角色令牌: text-wb-body, text-wb-caption, bg-wb-canvas, bg-wb-surface-hover, text-wb-faint, shadow-wb-menu, ease-wb-out
<div className="rounded-[var(--wb-radius-xl)] bg-wb-surface text-wb-body shadow-wb-surface" />`,
  props: [
    { name: "data-skin", type: "\"workbench\"", description: "写在 <html> 上整站生效, 写在容器上只换那一块; WorkbenchShell 把浮层 (抽屉, 提示) 挂在自己根节点上, 写在 shell 上也能带进浮层。" },
    { name: "--wb-shell / -canvas / -surface / -surface-raised", type: "color", description: "四层表面: 外壳, 内嵌的页面画布, 卡片, 浮层; --background 就是画布。" },
    { name: "--wb-surface-hover / -selected / -border, --wb-faint", type: "color", description: "行悬停, 选中行, 卡片描边, 第三级文字 (时间, 计数)。" },
    { name: "--wb-shadow-surface / -menu / -float / -tooltip", type: "shadow", description: "四种高度: 卡片与画布, 菜单, 对话框与抽屉, 提示。" },
    { name: "--wb-text-<role> / --wb-leading-<role>", type: "length", description: "micro 11/15, caption 12/16, label 13/18, body 14/20, body-lg 15/22, title-sm 16/24, title 18/28, title-lg 20/28, display-sm 24/32, display 36/40; 工具类 text-wb-<role>。" },
    { name: "--wb-radius-xs..2xl / -pill", type: "length", description: "3 / 4 / 6 / 8 / 12 / 16px 与胶囊。" },
    { name: "--wb-control-xs / sm / md / lg", type: "length", description: "控件高 24 / 28 / 32 / 36, 另有 -pad- 与 -gap- 两组。" },
    { name: "--wb-ease-out / -in, --wb-dur-micro / fast / standard, --wb-dialog-in / out, --wb-nav-panel", type: "easing / time", description: "cubic-bezier(.23, 1, .32, 1) / (.4, 0, 1, 1); 100 / 150 / 200ms; 对话框进 150 出 100; 侧栏 220ms。" },
    { name: "--wb-z-sticky / chrome / overlay / popover", type: "integer", description: "10 / 20 / 40 / 50。" },
  ],
};
