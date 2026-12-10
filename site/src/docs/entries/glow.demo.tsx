import { useState } from "react";
import { Check, Copy, FileCode2, ListTodo, TerminalSquare } from "lucide-react";
import { Glow, type GlowLook, type GlowTrigger } from "@/effects/glow";
import { Button } from "@/components/ui/button";
import type { DemoProps } from "../types";

const ROWS = [
  { icon: TerminalSquare, label: "运行中", text: "npm test -- src/agent/plan" },
  { icon: FileCode2, label: "正在阅读", text: "src/agent/composer.tsx" },
  { icon: ListTodo, label: "当前步", text: "把订单导出改成按月分页" },
];

export default function GlowDemo({ values }: DemoProps) {
  const look = values.look as GlowLook;
  const trigger = values.trigger as GlowTrigger;
  const [play, setPlay] = useState(0);
  const copy = () => setPlay((n) => n + 1);

  if (look === "ink") {
    return (
      <div className="flex w-full max-w-md flex-col gap-3">
        {ROWS.map(({ icon: Icon, label, text }) => (
          <div key={text} className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Icon aria-hidden className="size-4 shrink-0" />
            <Glow look="ink" trigger={trigger} play={play} className="shrink-0 font-medium text-foreground/85">{label}</Glow>
            <span className="min-w-0 truncate font-mono text-xs">{text}</span>
          </div>
        ))}
        <div className="mt-3 self-start rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">
          <Glow look="ink" trigger={trigger} play={play} className="font-medium">正在整理本周销售周报</Glow>
        </div>
        {trigger === "once" && <Button variant="outline" size="sm" className="self-start" onClick={copy}>再扫一次</Button>}
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Glow as="div" look="blend" trigger={trigger} play={play} className="rounded-xl border bg-card p-4">
        <p className="text-sm font-medium">邀请码</p>
        <p className="mt-1 font-mono text-2xl tracking-widest">HX-7Q2M-9KD4</p>
        <p className="mt-2 text-xs text-muted-foreground">发给同事，注册后自动加入「华东销售」工作区</p>
      </Glow>
      {trigger === "once" && (
        <Button variant="outline" size="sm" className="self-start" onClick={copy}>
          {play > 0 ? <Check /> : <Copy />}
          {play > 0 ? "已复制" : "复制邀请码"}
        </Button>
      )}
    </div>
  );
}
