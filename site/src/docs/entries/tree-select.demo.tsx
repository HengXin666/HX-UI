import * as React from "react";
import { FolderIcon, FolderOpenIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { TreeSelect } from "@/components/ui/tree-select";
import type { TreeNode } from "@/components/ui/tree";
import type { DemoProps } from "../types";

const FOLDER = <FolderIcon className="text-warning" />;
const OPEN = <FolderOpenIcon className="text-warning" />;
const dir = (id: string, label: string, extra: Partial<TreeNode> = {}): TreeNode => ({ id, label, icon: FOLDER, iconExpanded: OPEN, ...extra });

const DRIVE: TreeNode[] = [
  dir("docs", "文档", { children: [
    dir("docs/finance", "财务", { children: [dir("docs/finance/2025", "2025"), dir("docs/finance/2026", "2026")] }),
    dir("docs/contracts", "合同"),
  ] }),
  dir("reports", "报表", { disabled: true, disabledReason: "文件当前就在这里" }),
  dir("archive", "归档", { hasChildren: true }),
  dir("shared", "共享给我的", { disabled: true, disabledReason: "只读目录，不能移入" }),
];

const DEPTS: TreeNode[] = [
  { id: "rd", label: "研发中心", children: [{ id: "rd.web", label: "前端组" }, { id: "rd.server", label: "后端组" }, { id: "rd.qa", label: "测试组" }] },
  { id: "ops", label: "运营部", children: [{ id: "ops.growth", label: "增长" }, { id: "ops.cs", label: "客服" }] },
  { id: "fin", label: "财务部" },
];

/** 真实场景: 网盘 "移动到" 选目标目录; 多选时是公告的可见部门 */
export default function TreeSelectDemo({ values }: DemoProps) {
  const [nodes, setNodes] = React.useState(DRIVE);
  const [target, setTarget] = React.useState<string | null>(null);
  const [depts, setDepts] = React.useState<string[]>(["rd.web", "rd.server"]);
  const loadArchive = (node: TreeNode) =>
    new Promise<void>((done) =>
      window.setTimeout(() => {
        const kids = ["2023", "2024"].map((y) => dir(`${node.id}/${y}`, y));
        setNodes((list) => list.map((n) => (n.id === node.id ? { ...n, children: kids } : n)));
        done();
      }, 800),
    );
  const common = { lines: Boolean(values.lines), clearable: Boolean(values.clearable) };
  return (
    <div className="w-full max-w-sm rounded-xl border bg-popover p-4 text-popover-foreground shadow-float">
      {values.multiple ? (
        <>
          <p className="mb-3 font-medium">发布公告：Q4 绩效安排</p>
          <Field label="可见部门" description="勾选部门会带上它下面的全部小组">
            <TreeSelect multiple nodes={DEPTS} value={depts} onChange={setDepts} defaultExpanded={["rd"]} placeholder="选择部门" {...common} />
          </Field>
        </>
      ) : (
        <>
          <p className="mb-3 font-medium">移动「Q4 预算.xlsx」</p>
          <Field label="目标目录">
            <TreeSelect nodes={nodes} value={target} onChange={setTarget} loadChildren={loadArchive} placeholder="选择目标目录" {...common} />
          </Field>
          <div className="mt-4 flex justify-end">
            <Button size="sm" disabled={!target} onClick={() => toast.success("已移动到目标目录")}>移动</Button>
          </div>
        </>
      )}
    </div>
  );
}
