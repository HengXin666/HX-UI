import * as React from "react";
import { Trash2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ConfirmHost, confirm } from "@/components/ui/confirm-dialog";
import type { DemoProps } from "../types";

const MEMBERS = ["周屿", "苏青", "顾川"];

/** 真实场景: 项目设置页的成员列表和底部的危险区 */
export default function DialogDemo({ values }: DemoProps) {
  const destructive = values.tone === "destructive";
  const [members, setMembers] = React.useState(MEMBERS);
  const remove = async (name: string) => {
    const ok = await confirm({
      title: `移除 ${name}？`,
      description: `${name} 会失去 tally-web 的访问权限，之后可以重新邀请。`,
      tone: "destructive",
      confirmLabel: "移除",
      onConfirm: () => new Promise((done) => setTimeout(done, 600)),
    });
    if (!ok) return;
    setMembers((list) => list.filter((m) => m !== name));
    toast.success(`已移除 ${name}`);
  };
  return (
    <div className="w-full max-w-md rounded-2xl border bg-background/85 p-5 shadow-float backdrop-blur">
      <ConfirmHost />
      <p className="font-medium">成员</p>
      <ul className="mt-2 mb-5 divide-y text-sm">
        {members.map((m) => (
          <li key={m} className="flex items-center justify-between py-1.5">
            {m}
            <Button size="icon" variant="ghost" className="size-7" aria-label={`移除 ${m}`} onClick={() => remove(m)}><UserMinus /></Button>
          </li>
        ))}
        {members.length === 0 && <li className="py-1.5 text-muted-foreground">只剩你自己</li>}
      </ul>
      <p className="font-medium">{destructive ? "删除项目" : "转移项目"}</p>
      <p className="mt-1 text-sm text-muted-foreground">{destructive ? "38 个看板和全部历史数据会一起删除，无法恢复。" : "把项目转给另一个团队，成员权限会重置。"}</p>
      <div className="mt-4 flex justify-end">
        <ConfirmDialog
          trigger={<Button variant={destructive ? "destructive" : "outline"}>{destructive && <Trash2 />}{destructive ? "删除项目" : "转移项目"}</Button>}
          title={destructive ? "删除 tally-web？" : "转移 tally-web？"}
          description={destructive ? "项目下的 38 个看板会一起删除，无法恢复。" : "转移后，你会失去这个项目的管理员权限。"}
          tone={destructive ? "destructive" : "default"}
          confirmLabel={destructive ? "删除" : "转移"}
          confirmText={values.confirmText ? "tally-web" : undefined}
          onConfirm={() => new Promise((ok, no) => setTimeout(() => {
            if (values.result === "error") no(new Error("网络中断，项目没有删除。请重试。"));
            else { ok(null); toast.success(destructive ? "已删除 tally-web" : "已转移 tally-web"); }
          }, Number(values.latency)))}
        />
      </div>
    </div>
  );
}
