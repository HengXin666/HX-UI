import * as React from "react";
import { Copy, Download, FolderInput, Pencil, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuRadioGroup,
  ContextMenuRadioItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuSub, ContextMenuSubContent,
  ContextMenuSubTrigger, ContextMenuTrigger, ContextMenuPopup, useContextMenuTrigger, type ContextMenuEntry, type ContextMenuPoint,
} from "@/components/ui/context-menu";
import type { DemoProps } from "../types";

const FILES = [
  { name: "2026Q4 对账单.pdf", meta: "2.4 MB · 17:20" },
  { name: "合同扫描件.png", meta: "860 KB · 昨天" },
  { name: "nas-backup.tar", meta: "2.2 GB · 11-27" },
];

/** 数据驱动: 每一行可聚焦, 右键 / 长按 / Shift+F10 弹出同一份菜单数据, 关闭后焦点回到这一行 */
function DataDriven({ values }: DemoProps) {
  const [menu, setMenu] = React.useState<{ at: ContextMenuPoint; file: string } | null>(null);
  const trigger = useContextMenuTrigger<HTMLDivElement>((at, target) => {
    const row = target.closest<HTMLElement>("[data-file]");
    if (!row) return false;
    setMenu({ at: { ...at, returnFocus: row }, file: row.dataset.file ?? "" });
  });
  const items: ContextMenuEntry[] = [
    { id: "download", label: "下载", icon: <Download />, onSelect: () => toast("开始下载") },
    { id: "rename", label: "重命名", icon: <Pencil />, shortcut: values.shortcuts ? "F2" : undefined, onSelect: () => toast("开始重命名") },
    { id: "copy", label: "复制路径", icon: <Copy />, shortcut: values.shortcuts ? "⌘C" : undefined, onSelect: () => toast.success("已复制路径") },
    ...(values.sub
      ? [{ id: "share", label: "共享给", icon: <Share2 />, children: [
          { id: "team", label: "设计组", onSelect: () => toast.success("已共享给设计组") },
          { id: "finance", label: "财务组", onSelect: () => toast.success("已共享给财务组") },
        ] }]
      : []),
    { id: "delete", label: "删除", icon: <Trash2 />, destructive: true, separatorBefore: true, onSelect: () => toast("已移到回收站") },
  ];
  return (
    <div className="flex w-full max-w-md flex-col gap-1 rounded-2xl border bg-background/85 p-2 shadow-float backdrop-blur" {...trigger}>
      <p className="px-2 pt-1 pb-2 text-[13px] text-muted-foreground">右键、长按, 或用 Tab 选中一行后按 Shift+F10</p>
      {FILES.map((f) => (
        <div
          key={f.name}
          data-file={f.name}
          tabIndex={0}
          data-open={menu?.file === f.name ? "" : undefined}
          className="flex cursor-default items-center gap-3 rounded-lg px-2 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-open:bg-accent"
        >
          <span className="grid size-9 place-items-center rounded-md border font-mono text-[11px]">{f.name.split(".").pop()?.toUpperCase()}</span>
          <span className="flex-1">
            <span className="block text-sm font-medium">{f.name}</span>
            <span className="block text-[13px] text-muted-foreground">{f.meta}</span>
          </span>
        </div>
      ))}
      <ContextMenuPopup at={menu?.at ?? null} items={items} onClose={() => setMenu(null)} className="w-52" />
    </div>
  );
}

/** 真实场景: 文件列表, 在某一行上右键 (触屏长按) 弹出这一行的操作 */
export default function ContextMenuDemo(props: DemoProps) {
  return props.values.mode === "data" ? <DataDriven {...props} /> : <Parts {...props} />;
}

function Parts({ values }: DemoProps) {
  const [pinned, setPinned] = React.useState(false);
  const [perm, setPerm] = React.useState("view");
  return (
    <div className="flex w-full max-w-md flex-col gap-1 rounded-2xl border bg-background/85 p-2 shadow-float backdrop-blur">
      <p className="px-2 pt-1 pb-2 text-[13px] text-muted-foreground">在任意一行上右键</p>
      {FILES.map((f) => (
        <ContextMenu key={f.name}>
          <ContextMenuTrigger asChild>
            <div className="flex cursor-default items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent data-[state=open]:bg-accent">
              <span className="grid size-9 place-items-center rounded-md border font-mono text-[11px]">{f.name.split(".").pop()?.toUpperCase()}</span>
              <span className="flex-1">
                <span className="block text-sm font-medium">{f.name}</span>
                <span className="block text-[13px] text-muted-foreground">{f.meta}</span>
              </span>
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent className="w-52">
            {values.label ? <ContextMenuLabel className="truncate text-xs text-muted-foreground">{f.name}</ContextMenuLabel> : null}
            <ContextMenuItem onSelect={() => toast("开始下载")}><Download />下载</ContextMenuItem>
            <ContextMenuItem onSelect={() => toast("开始重命名")}><Pencil />重命名{values.shortcuts ? <ContextMenuShortcut>F2</ContextMenuShortcut> : null}</ContextMenuItem>
            <ContextMenuItem onSelect={() => toast.success("已复制路径")}><Copy />复制路径{values.shortcuts ? <ContextMenuShortcut>⌘C</ContextMenuShortcut> : null}</ContextMenuItem>
            <ContextMenuItem onSelect={() => toast("选择目标目录")}><FolderInput />移动到</ContextMenuItem>
            {values.sub ? (
              <ContextMenuSub>
                <ContextMenuSubTrigger><Share2 />共享权限</ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  <ContextMenuRadioGroup value={perm} onValueChange={setPerm}>
                    <ContextMenuRadioItem value="view">可查看</ContextMenuRadioItem>
                    <ContextMenuRadioItem value="edit">可编辑</ContextMenuRadioItem>
                  </ContextMenuRadioGroup>
                </ContextMenuSubContent>
              </ContextMenuSub>
            ) : null}
            <ContextMenuCheckboxItem checked={pinned} onCheckedChange={setPinned}>置顶</ContextMenuCheckboxItem>
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onSelect={() => toast("已移到回收站")}><Trash2 />删除</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      ))}
    </div>
  );
}
