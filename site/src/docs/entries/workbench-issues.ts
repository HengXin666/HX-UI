import type { DocEntry } from "../types";

export const workbenchIssues: DocEntry = {
  slug: "workbench-issues",
  name: "IssueList",
  en: "Workbench issue views",
  title: "Workbench 议题视图",
  section: "ui",
  group: "工作台",
  description: `工作台画布里的内容控件 (@hx/ui/workbench), 与外壳同一套 --wb-* 令牌: 列表 (IssueList / IssueGroup / IssueRow / IssueRowCell), 看板 (Board / BoardColumn / BoardCard), 筛选条 (FilterBar / FilterChip), 详情页 (DetailLayout / PropertySection / PropertyList / PropertyRow / PropertyValue), 以及共用的 IssuePriorityIcon, ActorAvatar, PropertyChip。列表行高 36px, 分组头 40px 贴顶; 看板列宽 280px, 卡片 0.5px 描边加 surface 阴影; 筛选块 24px; 属性行 28px。放进 WorkbenchShell 就是实测外观, 放在别处读站点主题的中性默认值。只给结构和外观, 数据, 拖拽, 选择器弹层由使用方接。`,
  file: "src/workbench/issue-list.tsx",
  importFrom: "@hx/ui/workbench",
  demo: () => import("./workbench-issues.demo"),
  source: () => import("@/workbench/issue-list.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  fullPage: { label: "Workbench 议题视图", load: () => import("./workbench-skin/full") },
  defaults: { view: "list" },
  componentDefaults: {},
  demoOnly: ["view"],
  presets: [
    { label: "列表", values: { view: "list" } },
    { label: "看板", values: { view: "board" } },
    { label: "详情", values: { view: "detail" } },
  ],
  controls: [{ type: "select", key: "view", label: "视图", options: [{ value: "list", label: "列表" }, { value: "board", label: "看板" }, { value: "detail", label: "详情" }] }],
  usage: () => `import { IssueList, IssueGroup, IssueRow, IssueRowCell, IssueStatusIcon, ActorAvatar, Board, BoardColumn, BoardCard, FilterBar, FilterChip } from "@hx/ui/workbench";

<FilterBar onClear={clear}>
  <FilterChip icon={<User />} label="Assignee" value="Atlas" onRemove={drop} />
</FilterBar>

<IssueList>
  <IssueGroup title="In Progress" icon={<IssueStatusIcon status="in_progress" />} count={3} onAdd={create}>
    <IssueRow identifier="NW-33" title="Tabs lose their scroll position" status="in_progress" priority="urgent" href="/issues/NW-33"
      trailing={<IssueRowCell width={26}><ActorAvatar name="Atlas" kind="agent" /></IssueRowCell>} />
  </IssueGroup>
</IssueList>

<Board>
  <BoardColumn title="Todo" icon={<IssueStatusIcon status="todo" />} count={2}>
    <BoardCard identifier="NW-36" title="Record motion capture" priority="medium" assignee={<ActorAvatar name="Mira Chen" />} />
  </BoardColumn>
</Board>`,
  props: [
    { name: "IssueGroup", type: "title, icon, count, onAdd, defaultOpen / open, onOpenChange, empty", description: "40px 分组头贴在列表顶部, 点击折叠; onAdd 给出悬停才出现的 +。" },
    { name: "IssueRow", type: "identifier, title, status, priority, href / onOpen, selected, chips, trailing, marker", description: "整行是链接的点击区, trailing 里的控件浮在它上面仍可点; chips 在 768px 以下隐藏。" },
    { name: "IssueRowCell", type: "width, hideBelow", description: "行尾定宽单元, 让各行对齐: 项目 136, 日期 78, 负责人 26。" },
    { name: "BoardColumn", type: "title, icon, count, actions, width = 280, empty", description: "列头 + 纵向滚动的卡片堆。" },
    { name: "BoardCard", type: "identifier, title, priority, description, chips, assignee, meta, badge, href, selected", description: "标题两行截断, selected 画品牌色外圈。" },
    { name: "FilterBar / FilterChip", type: "onClear / icon, label, operator = 'is', valueIcons, value, onRemove", description: "没有子元素时 FilterBar 不渲染。" },
    { name: "DetailLayout", type: "aside", description: "720px 阅读栏 + 280px 属性栏, 1024px 以下属性栏落到下方。" },
    { name: "PropertySection / PropertyRow / PropertyValue", type: "title, count, actions, defaultOpen / label / icon, empty", description: "PropertyValue 是打开选择器的幽灵按钮, aria-expanded 时保持选中底色。" },
    { name: "IssuePriorityIcon", type: "priority: urgent | high | medium | low | none, size, inheritColor", description: "低中高同一组三根柱按填充数区分, urgent 单独是实心方块。" },
    { name: "ActorAvatar", type: "name, kind: member | agent, src, size = 20", description: "成员圆形, Agent 圆角方块带品牌色底; UnassignedAvatar 是虚线圈。" },
  ],
};
