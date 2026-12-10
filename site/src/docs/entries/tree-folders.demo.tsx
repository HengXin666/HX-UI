import * as React from "react";
import { CopyIcon, FolderIcon, FolderInputIcon, FolderOpenIcon, FolderPlusIcon, MessageSquareIcon, MessageSquarePlusIcon, PencilIcon, PinIcon, Redo2Icon, Trash2Icon, Undo2Icon } from "lucide-react";
import { toast } from "sonner";
import { Tree, moveNode, type DropPosition, type TreeAnimation, type TreeMenuActions, type TreeNode } from "@/components/ui/tree";
import type { ContextMenuEntry } from "@/components/ui/context-menu";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";

type Props = { lines: boolean; size: "sm" | "default"; animation: TreeAnimation; onEvent?: (msg: string) => void };
type Kind = "folder" | "session";

const FOLDER = <FolderIcon className="text-warning" />;
const FOLDER_OPEN = <FolderOpenIcon className="text-warning" />;
const SESSION = <MessageSquareIcon />;
const ROOT = "\u0000root";

const folder = (id: string, label: string, children: TreeNode<Kind>[]): TreeNode<Kind> => ({ id, label, icon: FOLDER, iconExpanded: FOLDER_OPEN, children, data: "folder" });
const session = (id: string, label: string, ago: string): TreeNode<Kind> => ({ id, label, icon: SESSION, trailing: ago, data: "session" });

/** Agent 工作台左栏: 会话按文件夹组织 */
const INITIAL: TreeNode<Kind>[] = [
  folder("hx-ui", "HX-UI", [
    folder("hx-ui/release", "发版", [session("s-changelog", "整理 2.17 更新日志", "12 分钟"), session("s-pack", "pack:check 失败排查", "1 小时")]),
    session("s-tree", "Tree 拖放与右键菜单", "3 分钟"),
    session("s-glow", "Glow 流光统一", "昨天"),
  ]),
  folder("aioa", "HX-AIOA", [
    folder("aioa/sidebar", "左栏", [session("s-rename", "会话就地改名", "2 小时")]),
    session("s-perm", "审批卡权限分级", "周二"),
  ]),
  folder("inbox", "待整理", []),
  session("s-standup", "周一站会纪要", "11-30"),
];

const find = (nodes: readonly TreeNode<Kind>[], id: string): TreeNode<Kind> | undefined => {
  for (const n of nodes) {
    if (n.id === id) return n;
    const hit = n.children && find(n.children, id);
    if (hit) return hit;
  }
};
const folders = (nodes: readonly TreeNode<Kind>[], depth = 0): { node: TreeNode<Kind>; depth: number }[] =>
  nodes.flatMap((n) => (n.data === "folder" ? [{ node: n, depth }, ...folders(n.children ?? [], depth + 1)] : []));
const update = (nodes: readonly TreeNode<Kind>[], id: string, fn: (n: TreeNode<Kind>) => TreeNode<Kind> | null): TreeNode<Kind>[] =>
  nodes.flatMap((n) => {
    if (n.id === id) {
      const next = fn(n);
      return next ? [next] : [];
    }
    return n.children ? [{ ...n, children: update(n.children, id, fn) }] : [n];
  });
const contains = (node: TreeNode<Kind>, id: string): boolean => node.id === id || Boolean(node.children?.some((c) => contains(c, id)));

/** 撤销 / 重做: 存每一步之前和之后的整棵树 */
type History = { past: TreeNode<Kind>[][]; present: TreeNode<Kind>[]; future: TreeNode<Kind>[][]; last: string };
type Act = { type: "apply"; nodes: TreeNode<Kind>[]; label: string } | { type: "undo" } | { type: "redo" };
function history(h: History, a: Act): History {
  if (a.type === "apply") return { past: [...h.past, h.present], present: a.nodes, future: [], last: a.label };
  if (a.type === "undo") return h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], last: "撤销" } : h;
  return h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), last: "重做" } : h;
}

let seq = 0;
const newId = (prefix: string) => `${prefix}-new-${++seq}`;

export function FolderTreeExample({ lines, size, animation, onEvent }: Props) {
  const [h, dispatch] = React.useReducer(history, { past: [], present: INITIAL, future: [], last: "" });
  const nodes = h.present;
  const [expanded, setExpanded] = React.useState<string[]>(["hx-ui", "hx-ui/release", "aioa"]);
  const [selected, setSelected] = React.useState<string[]>(["s-tree"]);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [pinned, setPinned] = React.useState<string[]>([]);
  const nameOf = (id: string) => String(find(nodes, id)?.label ?? "根目录");
  const apply = (next: TreeNode<Kind>[], label: string) => {
    dispatch({ type: "apply", nodes: next, label });
    onEvent?.(label);
  };

  const move = (id: string, targetId: string, position: DropPosition) => {
    const where = position === "inside" ? `移到「${nameOf(targetId)}」` : `移到「${nameOf(targetId)}」${position === "before" ? "前" : "后"}`;
    apply(moveNode(nodes, id, targetId, position), `「${nameOf(id)}」${where}`);
  };
  const moveTo = (id: string, folderId: string) => {
    if (folderId !== ROOT) return move(id, folderId, "inside");
    const node = find(nodes, id);
    if (!node) return;
    const rest = update(nodes, id, () => null);
    apply([...rest, node], `「${node.label}」移到根目录`);
  };
  const create = (parent: string, kind: Kind) => {
    const id = newId(kind);
    const node = kind === "folder" ? folder(id, "新建文件夹", []) : session(id, "新会话", "刚刚");
    apply(update(nodes, parent, (n) => ({ ...n, children: [...(n.children ?? []), node] })), kind === "folder" ? "新建文件夹" : "新建会话");
    setExpanded((list) => (list.includes(parent) ? list : [...list, parent]));
    setSelected([id]);
    setEditing(id);
  };

  const menu = (node: TreeNode<Kind>, tree: TreeMenuActions): ContextMenuEntry[] => {
    const targets: ContextMenuEntry[] = [
      { id: ROOT, label: "根目录", disabled: nodes.some((n) => n.id === node.id), onSelect: () => moveTo(node.id, ROOT) },
      ...folders(nodes)
        .filter((f) => !contains(node, f.node.id))
        .map((f) => ({
          id: f.node.id,
          label: <span style={{ paddingLeft: f.depth * 12 }}>{f.node.label}</span>,
          icon: FOLDER,
          onSelect: () => moveTo(node.id, f.node.id),
        })),
    ];
    const common: ContextMenuEntry[] = [
      { id: "rename", label: "重命名", icon: <PencilIcon />, shortcut: "F2", onSelect: tree.rename },
      { id: "move", label: "移动到", icon: <FolderInputIcon />, children: targets },
    ];
    if (node.data === "folder") {
      return [
        { id: "new-session", label: "新建会话", icon: <MessageSquarePlusIcon />, onSelect: () => () => create(node.id, "session") },
        { id: "new-folder", label: "新建文件夹", icon: <FolderPlusIcon />, onSelect: () => () => create(node.id, "folder") },
        { ...common[0], separatorBefore: true },
        common[1],
        { id: "delete", label: "删除文件夹", icon: <Trash2Icon />, destructive: true, separatorBefore: true, onSelect: () => apply(update(nodes, node.id, () => null), `删除文件夹「${node.label}」`) },
      ];
    }
    const isPinned = pinned.includes(node.id);
    return [
      ...common,
      { id: "pin", label: isPinned ? "取消置顶" : "置顶", icon: <PinIcon />, onSelect: () => setPinned((list) => (isPinned ? list.filter((x) => x !== node.id) : [...list, node.id])) },
      { id: "copy-id", label: "复制会话 ID", icon: <CopyIcon />, onSelect: () => toast.success(`已复制 ${node.id}`) },
      { id: "delete", label: "删除会话", icon: <Trash2Icon />, destructive: true, separatorBefore: true, onSelect: () => apply(update(nodes, node.id, () => null), `删除会话「${node.label}」`) },
    ];
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (mod && key === "z") {
      e.preventDefault();
      dispatch({ type: e.shiftKey ? "redo" : "undo" });
    } else if (mod && key === "y") {
      e.preventDefault();
      dispatch({ type: "redo" });
    }
  };

  return (
    <div className="w-full max-w-md rounded-xl border bg-popover p-3 text-popover-foreground shadow-float" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-1.5 pb-2">
        <span className="px-1 text-sm font-medium">会话</span>
        <span className="ml-auto truncate text-xs text-muted-foreground" aria-live="polite">{h.last}</span>
        <Button type="button" size="icon-xs" variant="ghost" aria-label="撤销" disabled={!h.past.length} onClick={() => dispatch({ type: "undo" })}><Undo2Icon /></Button>
        <Button type="button" size="icon-xs" variant="ghost" aria-label="重做" disabled={!h.future.length} onClick={() => dispatch({ type: "redo" })}><Redo2Icon /></Button>
      </div>
      <div className="h-[23rem] overflow-y-auto overscroll-contain rounded-lg border bg-background/50 p-1.5">
        <Tree<Kind>
          aria-label="会话"
          nodes={nodes}
          expanded={expanded}
          onExpandedChange={setExpanded}
          selected={selected}
          onSelectedChange={setSelected}
          onAction={(n) => onEvent?.(`打开「${n.label}」`)}
          draggable
          onMove={move}
          contextMenu={menu}
          editing={editing}
          onEditingChange={setEditing}
          onRename={(id, name) => name && apply(update(nodes, id, (n) => ({ ...n, label: name })), `改名为「${name}」`)}
          rowProps={(n) => ({ "data-pinned": pinned.includes(n.id) ? "" : undefined, className: "data-pinned:font-medium" })}
          lines={lines}
          size={size}
          animation={animation}
        />
      </div>
      <p className="px-1 pt-2.5 text-xs leading-6 text-muted-foreground">
        拖动排序或放进文件夹 · 右键 / 长按 / <Kbd>Shift+F10</Kbd> 打开菜单 · <Kbd>F2</Kbd> 改名 · <Kbd>Alt+↑↓←→</Kbd> 移动 · <Kbd>Ctrl+Z</Kbd> 撤销
      </p>
    </div>
  );
}
