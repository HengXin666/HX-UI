import * as React from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { DemoProps } from "../types";

/** 一张付款设置卡片, 全是原生组件; skin=quiet 时整块套上 data-skin="quiet", site 时跟随顶栏的皮肤 */
export default function QuietSkinDemo({ values }: DemoProps) {
  const [cycle, setCycle] = React.useState("monthly");
  const [approve, setApprove] = React.useState(true);
  return (
    <div data-skin={values.skin === "quiet" ? "quiet" : undefined} className="grid w-full place-items-center bg-background p-6 text-foreground sm:p-10">
      <Card className="w-full max-w-[440px]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" dot="success">已连接</Badge>
            <Badge variant="secondary">企业版</Badge>
          </div>
          <CardTitle className="mt-2 text-xl">付款设置</CardTitle>
          <CardDescription>团队成员发起的付款, 按这里的规则审批和结算。</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <Tabs defaultValue="rules">
            <TabsList className="w-full">
              <TabsTrigger value="rules">规则</TabsTrigger>
              <TabsTrigger value="members">成员</TabsTrigger>
              <TabsTrigger value="logs">记录</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center justify-between gap-4">
            <div className="grid gap-1">
              <Label htmlFor="qs-approve">大额付款需审批</Label>
              <p className="text-sm text-muted-foreground">超过 $5,000 时先发给财务负责人</p>
            </div>
            <Switch id="qs-approve" checked={approve} onCheckedChange={setApprove} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium">结算周期</span>
            <ToggleGroup type="single" variant="outline" size="sm" value={cycle} onValueChange={(v) => v && setCycle(v)} aria-label="结算周期">
              <ToggleGroupItem value="weekly">每周</ToggleGroupItem>
              <ToggleGroupItem value="monthly">每月</ToggleGroupItem>
              <ToggleGroupItem value="yearly">每年</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="qs-email">通知邮箱</Label>
            <Input id="qs-email" type="email" placeholder="finance@company.com" />
          </div>
          <Accordion type="single" collapsible>
            <AccordionItem value="fee">
              <AccordionTrigger>跨境付款怎么收费?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">按中间价换汇, 每笔另收 0.5%, 到账前就能看到最终金额。</AccordionContent>
            </AccordionItem>
            <AccordionItem value="time">
              <AccordionTrigger>多久到账?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">同币种几秒到账, 跨境一般在一个工作日内。</AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="ghost">了解费率</Button>
          <Button variant="outline">取消</Button>
          <Button>保存</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
