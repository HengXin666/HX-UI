import type { DocEntry } from "../types";

const DATA_USAGE = `import { ContextMenuPopup, useContextMenuTrigger, type ContextMenuEntry, type ContextMenuPoint } from "@/components/ui/context-menu";\n\nexport function FileRow({ file }: { file: File }) {\n  const [at, setAt] = React.useState<ContextMenuPoint | null>(null);\n  // 右键, 触屏长按, ContextMenu 键 / Shift+F10 (在这一行下方弹出); 关闭后焦点回到这一行\n  const trigger = useContextMenuTrigger<HTMLDivElement>((point) => setAt(point));\n  const items: ContextMenuEntry[] = [\n    { id: "rename", label: "重命名", shortcut: "F2", onSelect: () => startRename(file) },\n    { id: "share", label: "共享给", children: [{ id: "team", label: "团队", onSelect: share }] },\n    { id: "delete", label: "删除", destructive: true, separatorBefore: true, onSelect: remove },\n  ];\n  return (\n    <>\n      <div tabIndex={0} {...trigger}>{file.name}</div>\n      <ContextMenuPopup at={at} items={items} onClose={() => setAt(null)} />\n    </>\n  );\n}\n`;

export const contextMenu: DocEntry = {
  slug: "context-menu",
  name: "ContextMenu",
  title: "右键菜单",
  section: "ui",
  group: "操作",
  description: "在一块区域上右键 (触屏长按) 时, 在指针位置弹出这块区域的操作。子组件与 DropdownMenu 一一对应: 分组、快捷键提示、勾选项、单选项和二级菜单; 方向键选择, Esc 关闭。另有数据驱动的 ContextMenuPopup + useContextMenuTrigger: 菜单项是数据 (子菜单、快捷键、危险项、分隔线), 右键 / 长按 / ContextMenu 键 / Shift+F10 都能打开, 关闭后焦点回到触发的那一行; Tree 的 contextMenu 就是用它。",
  file: "src/components/ui/context-menu.tsx",
  importFrom: "@/components/ui/context-menu",
  demo: () => import("./context-menu.demo"),
  source: () => import("@/components/ui/context-menu.tsx?raw").then((m) => m.default),
  defaults: { mode: "parts", label: true, shortcuts: true, sub: true },
  componentDefaults: {},
  presets: [
    { label: "完整", values: { label: true, shortcuts: true, sub: true } },
    { label: "精简", values: { label: false, shortcuts: false, sub: false } },
    { label: "数据驱动", values: { mode: "data", shortcuts: true, sub: true } },
  ],
  controls: [
    { type: "select", key: "mode", label: "写法", options: [{ value: "parts", label: "子组件" }, { value: "data", label: "数据驱动" }] },
    { type: "toggle", key: "label", label: "标题" },
    { type: "toggle", key: "shortcuts", label: "快捷键" },
    { type: "toggle", key: "sub", label: "二级菜单" },
  ],
  usage: (v) => v.mode === "data" ? DATA_USAGE : `import { Pencil, Trash2 } from "lucide-react";\nimport { ContextMenu, ContextMenuContent, ContextMenuItem, ${v.label ? "ContextMenuLabel, " : ""}ContextMenuSeparator, ${v.shortcuts ? "ContextMenuShortcut, " : ""}ContextMenuTrigger } from "@/components/ui/context-menu";\n\nexport function FileRow({ file }: { file: File }) {\n  return (\n    <ContextMenu>\n      <ContextMenuTrigger asChild>\n        <div className="rounded-lg px-2 py-2 data-[state=open]:bg-accent">{file.name}</div>\n      </ContextMenuTrigger>\n      <ContextMenuContent>${v.label ? "\n        <ContextMenuLabel>{file.name}</ContextMenuLabel>" : ""}\n        <ContextMenuItem onSelect={rename}><Pencil />重命名${v.shortcuts ? "<ContextMenuShortcut>F2</ContextMenuShortcut>" : ""}</ContextMenuItem>\n        <ContextMenuSeparator />\n        <ContextMenuItem variant="destructive" onSelect={remove}><Trash2 />删除</ContextMenuItem>\n      </ContextMenuContent>\n    </ContextMenu>\n  );\n}\n`,
  props: [
    { name: "ContextMenuTrigger", type: "{ asChild?, disabled? }", description: "响应右键的区域; 打开时带 data-state=\"open\", 可用来高亮这一行。disabled 时交回浏览器原生菜单。" },
    { name: "ContextMenu.onOpenChange", type: "(open: boolean) => void", description: "打开或关闭时调用, 比如记下是哪一项被右键。" },
    { name: "ContextMenuContent.alignOffset / collisionPadding", type: "number", description: "菜单在指针位置打开, 靠边时自动翻转。" },
    { name: "ContextMenuItem.onSelect", type: "(e: Event) => void", description: "选中时调用; e.preventDefault() 可保持菜单打开。" },
    { name: "ContextMenuItem.variant", type: '"default" | "destructive"', default: '"default"', description: "危险操作标红。" },
    { name: "ContextMenuCheckboxItem / RadioGroup / RadioItem", type: "组件", description: "勾选项与单选项, 用法同 DropdownMenu。" },
    { name: "ContextMenuSub / SubTrigger / SubContent", type: "组件", description: "二级菜单, → 键展开。" },
    { name: "ContextMenuShortcut / Label / Separator / Group", type: "组件", description: "快捷键提示、标题、分隔线、分组。" },
    { name: "useContextMenuTrigger(open, { longPressMs? })", type: "hook", description: "返回 onContextMenu / onKeyDown / onTouch* 处理器, 展开到任意元素上: 右键在指针处, 长按 (默认 500ms, 移动超过 8px 取消) 在手指处, ContextMenu 键 / Shift+F10 在聚焦元素下方; open(point, target) 返回 false 表示这里没有菜单, 右键交还浏览器。" },
    { name: "ContextMenuPopup", type: "{ at, items, onClose, onClosed?, aria-label? }", description: "在 at (视口坐标) 弹出菜单, at 为 null 时关闭; 关闭后焦点回到 at.returnFocus。" },
    { name: "ContextMenuEntry", type: "{ id, label, icon?, shortcut?, disabled?, destructive?, separatorBefore?, children?, onSelect? }", description: "菜单项数据; children 是子菜单; onSelect 返回函数时, 它在菜单关闭并交还焦点之后再跑 (比如让改名输入框拿到焦点)。" },
  ],
};
