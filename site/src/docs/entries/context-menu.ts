import type { DocEntry } from "../types";

export const contextMenu: DocEntry = {
  slug: "context-menu",
  name: "ContextMenu",
  title: "右键菜单",
  section: "ui",
  group: "操作",
  description: "在一块区域上右键 (触屏长按) 时, 在指针位置弹出这块区域的操作。子组件与 DropdownMenu 一一对应: 分组、快捷键提示、勾选项、单选项和二级菜单; 方向键选择, Esc 关闭。",
  file: "src/components/ui/context-menu.tsx",
  importFrom: "@/components/ui/context-menu",
  demo: () => import("./context-menu.demo"),
  source: () => import("@/components/ui/context-menu.tsx?raw").then((m) => m.default),
  defaults: { label: true, shortcuts: true, sub: true },
  componentDefaults: {},
  presets: [
    { label: "完整", values: { label: true, shortcuts: true, sub: true } },
    { label: "精简", values: { label: false, shortcuts: false, sub: false } },
  ],
  controls: [
    { type: "toggle", key: "label", label: "标题" },
    { type: "toggle", key: "shortcuts", label: "快捷键" },
    { type: "toggle", key: "sub", label: "二级菜单" },
  ],
  usage: (v) => `import { Pencil, Trash2 } from "lucide-react";\nimport { ContextMenu, ContextMenuContent, ContextMenuItem, ${v.label ? "ContextMenuLabel, " : ""}ContextMenuSeparator, ${v.shortcuts ? "ContextMenuShortcut, " : ""}ContextMenuTrigger } from "@/components/ui/context-menu";\n\nexport function FileRow({ file }: { file: File }) {\n  return (\n    <ContextMenu>\n      <ContextMenuTrigger asChild>\n        <div className="rounded-lg px-2 py-2 data-[state=open]:bg-accent">{file.name}</div>\n      </ContextMenuTrigger>\n      <ContextMenuContent>${v.label ? "\n        <ContextMenuLabel>{file.name}</ContextMenuLabel>" : ""}\n        <ContextMenuItem onSelect={rename}><Pencil />重命名${v.shortcuts ? "<ContextMenuShortcut>F2</ContextMenuShortcut>" : ""}</ContextMenuItem>\n        <ContextMenuSeparator />\n        <ContextMenuItem variant="destructive" onSelect={remove}><Trash2 />删除</ContextMenuItem>\n      </ContextMenuContent>\n    </ContextMenu>\n  );\n}\n`,
  props: [
    { name: "ContextMenuTrigger", type: "{ asChild?, disabled? }", description: "响应右键的区域; 打开时带 data-state=\"open\", 可用来高亮这一行。disabled 时交回浏览器原生菜单。" },
    { name: "ContextMenu.onOpenChange", type: "(open: boolean) => void", description: "打开或关闭时调用, 比如记下是哪一项被右键。" },
    { name: "ContextMenuContent.alignOffset / collisionPadding", type: "number", description: "菜单在指针位置打开, 靠边时自动翻转。" },
    { name: "ContextMenuItem.onSelect", type: "(e: Event) => void", description: "选中时调用; e.preventDefault() 可保持菜单打开。" },
    { name: "ContextMenuItem.variant", type: '"default" | "destructive"', default: '"default"', description: "危险操作标红。" },
    { name: "ContextMenuCheckboxItem / RadioGroup / RadioItem", type: "组件", description: "勾选项与单选项, 用法同 DropdownMenu。" },
    { name: "ContextMenuSub / SubTrigger / SubContent", type: "组件", description: "二级菜单, → 键展开。" },
    { name: "ContextMenuShortcut / Label / Separator / Group", type: "组件", description: "快捷键提示、标题、分隔线、分组。" },
  ],
};
