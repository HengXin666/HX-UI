import type { DocEntry } from "../types";

export const treeSelect: DocEntry = {
  slug: "tree-select",
  name: "TreeSelect",
  title: "树选择",
  section: "ui",
  group: "表单",
  description: "下拉里放一棵树，选目录、分类、部门。单选时点行就选中并收起，箭头或左右键只开合，选中值显示成路径；多选时级联勾选。子目录可以展开时再拉，加载失败能重试；禁用的节点悬停会说明原因。放进 Field 自动关联标签和错误。",
  file: "src/components/ui/tree-select.tsx",
  importFrom: "@/components/ui/tree-select",
  demo: () => import("./tree-select.demo"),
  source: () => import("@/components/ui/tree-select.tsx?raw").then((m) => m.default),
  defaults: { multiple: false, clearable: false, lines: false },
  componentDefaults: {},
  stageHeight: 520,
  presets: [
    { label: "移动到", values: { multiple: false } },
    { label: "多选部门", values: { multiple: true, clearable: true } },
  ],
  controls: [
    { type: "toggle", key: "multiple", label: "多选" },
    { type: "toggle", key: "clearable", label: "可清空" },
    { type: "toggle", key: "lines", label: "连接线" },
  ],
  usage: (v) =>
    v.multiple
      ? `import { TreeSelect } from "@/components/ui/tree-select";\n\nexport function Audience({ depts }: { depts: TreeNode[] }) {\n  const [value, setValue] = React.useState<string[]>([]);\n  return <TreeSelect multiple nodes={depts} value={value} onChange={setValue} placeholder="选择部门"${v.clearable ? " clearable" : ""}${v.lines ? " lines" : ""} />;\n}\n`
      : `import { TreeSelect } from "@/components/ui/tree-select";\nimport type { TreeNode } from "@/components/ui/tree";\n\nexport function MoveTo({ initial }: { initial: TreeNode[] }) {\n  const [folders, setFolders] = React.useState(initial);\n  const [target, setTarget] = React.useState<string | null>(null);\n  // 懒加载: 拉到子目录后填回 nodes; 不能移到自己或子目录: 给这些节点 disabled + disabledReason\n  const loadChildren = async (node: TreeNode) => {\n    const children = await fetchChildren(node.id);\n    setFolders((list) => replaceChildren(list, node.id, children));\n  };\n  return (\n    <TreeSelect\n      nodes={folders}\n      value={target}\n      onChange={setTarget}\n      loadChildren={loadChildren}\n      placeholder="选择目标目录"${v.clearable ? "\n      clearable" : ""}${v.lines ? "\n      lines" : ""}\n    />\n  );\n}\n`,
  props: [
    { name: "nodes", type: "TreeNode[]", description: "同 Tree：hasChildren 待懒加载，disabled + disabledReason 禁用并说明原因。" },
    { name: "value / defaultValue / onChange", type: "string | null, (value, node) => void", description: "单选。点行选中并收起下拉。" },
    { name: "multiple", type: "boolean", default: "false", description: "多选：value 为 string[]，onChange(ids)；级联勾选，触发器只列最上层勾选的，多出的显示 +N。" },
    { name: "loadChildren", type: "(node) => Promise<void> | void", description: "展开 hasChildren 的枝时调用，把 children 填回 nodes；失败显示原因和重试。" },
    { name: "placeholder / clearable", type: "string / boolean", default: '"请选择" / false', description: "占位文字；可清空时右侧出现清空按钮。" },
    { name: "maxTags", type: "number", default: "2", description: "多选时触发器上最多显示几个。" },
    { name: "defaultExpanded / lines / size / indent / renderLabel / empty / loading", type: "同 Tree", description: "传给下拉里的 Tree；已选节点的祖先自动展开，关掉下拉再开展开状态保留。" },
    { name: "contentClassName", type: "string", description: "下拉面板的 class，默认与触发器同宽、最高 320px。" },
  ],
};
