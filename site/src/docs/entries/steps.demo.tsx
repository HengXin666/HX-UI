import * as React from "react";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Steps, type StepItem } from "@/components/ui/steps";
import type { DemoProps } from "../types";

type Scenario = "waiting" | "error" | "done";

function accessSteps(scenario: Scenario): StepItem[] {
  return [
    { value: "key", title: "生成密钥", description: "已生成 hx_ak_••••7f3c，10 分钟内有效", meta: "14:02", status: "done" },
    { value: "send", title: "发给 Agent", description: "接入指令已复制，粘贴到 Agent 的对话里", meta: "14:03", status: "done" },
    scenario === "error"
      ? { value: "register", title: "报到", description: "密钥已过期，Agent 没能报到。重新生成密钥后再发一次", meta: "14:13", status: "error" }
      : scenario === "done"
        ? { value: "register", title: "报到", description: "研发助手已报到，来自 10.2.8.14", meta: "14:05", status: "done" }
        : { value: "register", title: "报到", description: "等待 Agent 调用报到接口", status: "current" },
    scenario === "done"
      ? { value: "run", title: "开始运行", description: "已加入 #产品讨论，开始接收消息", meta: "14:05", status: "done" }
      : { value: "run", title: "开始运行", description: "报到后自动加入 #产品讨论", status: "todo" },
  ];
}

const DETAIL: Record<string, string> = {
  key: "密钥只显示一次。关掉弹窗前请先发给 Agent；泄露后在群设置里吊销。",
  send: "指令里带着群地址和密钥，Agent 按指令自己完成报到，不需要你再操作。",
  register: "Agent 报到时会带上主机名和 IP，你可以在成员列表里核对。",
  run: "运行中的 Agent 只回复 @ 它的消息，群主随时可以暂停。",
};

/** 真实场景: 群里接入一个 Agent, 分步看进度; 弹窗只能点按钮关 */
export default function StepsDemo({ values }: DemoProps) {
  const scenario = values.scenario as Scenario;
  const orientation = values.orientation as "horizontal" | "vertical";
  const items = accessSteps(scenario);
  const [selected, setSelected] = React.useState("register");
  return (
    <div className="grid w-full max-w-2xl gap-4 rounded-2xl border bg-background/85 p-5 shadow-float backdrop-blur">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">接入研发助手</p>
          <p className="text-sm text-muted-foreground">#产品讨论 · 由林晓发起</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm"><Bot />在弹窗中查看</Button>
          </DialogTrigger>
          <DialogContent dismissible={Boolean(values.dismissible)}>
            <DialogHeader>
              <DialogTitle>接入研发助手</DialogTitle>
              <DialogDescription>{values.dismissible ? "点遮罩或按 Esc 可以关闭。" : "接入完成前请不要离开，点「稍后继续」或右上角关闭。"}</DialogDescription>
            </DialogHeader>
            <Steps items={items} orientation={orientation} aria-label="接入进度" />
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">稍后继续</Button></DialogClose>
              <DialogClose asChild><Button disabled={scenario !== "done"}>完成</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Steps
        items={items}
        orientation={orientation}
        value={values.clickable ? selected : undefined}
        onValueChange={values.clickable ? setSelected : undefined}
        aria-label="接入进度"
      />
      {values.clickable ? <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">{DETAIL[selected]}</p> : null}
    </div>
  );
}
